import { env, exports } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { token } from "./access";

const call = async (method: string, path: string, body?: unknown) =>
  exports.default.fetch(
    new Request(`https://nabu.test${path}`, {
      method,
      headers: {
        "cf-access-jwt-assertion": await token(),
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );

const json = async (res: Response) => ({ status: res.status, body: (await res.json()) as any });

const task = {
  title: "runtime を新しい version へ移行",
};

const events = async () =>
  (
    await env.DB.prepare("SELECT task_id, action FROM events ORDER BY id").all<{
      task_id: number;
      action: string;
    }>()
  ).results;

// Storage outlives a test within the file; start each one empty, ids from 1.
beforeEach(async () => {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM tasks"),
    env.DB.prepare("DELETE FROM events"),
    env.DB.prepare("DELETE FROM sqlite_sequence WHERE name = 'tasks'"),
  ]);
});

describe("/api/tasks", () => {
  it("creates a todo task and reads it back", async () => {
    const created = await json(await call("POST", "/api/tasks", task));
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      ...task,
      id: 1,
      status: "todo",
      desc: "",
      scheduled: null,
      links: [],
      why_canceled: [],
    });
    for (const gone of ["memo", "area", "waiting", "tickets", "prs"])
      expect(created.body).not.toHaveProperty(gone);
    expect(created.body.created).toBe(created.body.updated);

    expect(await json(await call("GET", "/api/tasks/1"))).toEqual({
      status: 200,
      body: created.body,
    });
    expect((await json(await call("GET", "/api/tasks"))).body).toEqual([created.body]);
    expect(await events()).toEqual([{ task_id: 1, action: "create" }]);
  });

  it("refuses a task out of shape with 422", async () => {
    for (const bad of [
      { ...task, project: "nabu" },
      { ...task, area: "work" },
      { ...task, desc: null },
      { ...task, desc: "あ".repeat(8193) },
      { ...task, scheduled: "tomorrow" },
      { ...task, waiting: "review" },
      { ...task, tickets: [] },
      { ...task, prs: [] },
      { ...task, links: ["http://example.com/1"] },
      { ...task, links: ["https://example.com/1", "https://example.com/1"] },
      { ...task, status: "done" },
      { ...task, why_canceled: ["今は使い道がない"] },
      { ...task, memo: ["the memo has entries of its own"] },
    ]) {
      const res = await json(await call("POST", "/api/tasks", bad));
      expect(res.status, JSON.stringify(bad)).toBe(422);
      expect(res.body.error).toBeTypeOf("string");
    }
    expect((await json(await call("GET", "/api/tasks"))).body).toEqual([]);
  });

  it("names every problem of a task, one per line", async () => {
    const res = await json(await call("POST", "/api/tasks", { ...task, title: " ", desc: 1 }));
    expect(res.status).toBe(422);
    expect(res.body.error.split("\n")).toEqual([
      expect.stringMatching(/^title: /),
      expect.stringMatching(/^desc: /),
    ]);
  });

  it("keeps a desc of many lines as written, and empties it with an empty string", async () => {
    const desc = "行をその場で開く形にした\n\n狭い画面は https://example.com/a で見る";
    expect((await json(await call("POST", "/api/tasks", { ...task, desc }))).body.desc).toBe(desc);
    expect((await json(await call("GET", "/api/tasks/1"))).body.desc).toBe(desc);
    const res = await json(await call("PATCH", "/api/tasks/1", { desc: "" }));
    expect(res.status).toBe(200);
    expect(res.body.desc).toBe("");
  });

  it("files two tasks of the same title as two tasks", async () => {
    await call("POST", "/api/tasks", task);
    expect((await json(await call("POST", "/api/tasks", task))).body.id).toBe(2);
    expect(await events()).toEqual([
      { task_id: 1, action: "create" },
      { task_id: 2, action: "create" },
    ]);
  });

  it("changes fields, drops optional ones with null, and records the row before and after", async () => {
    await call("POST", "/api/tasks", { ...task, scheduled: "2026-11-20" });
    const res = await json(
      await call("PATCH", "/api/tasks/1", {
        status: "done",
        scheduled: null,
      }),
    );
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: "done",
      scheduled: null,
    });

    const row = await env.DB.prepare(
      "SELECT before, after FROM events WHERE action = 'update'",
    ).first<{ before: string; after: string }>();
    expect(JSON.parse(row!.before)).toMatchObject({ status: "todo", scheduled: "2026-11-20" });
    expect(JSON.parse(row!.after)).toMatchObject({ status: "done", scheduled: null });
  });

  it("refuses to cancel a task that does not say why", async () => {
    await call("POST", "/api/tasks", task);
    const res = await json(await call("PATCH", "/api/tasks/1", { status: "canceled" }));
    expect(res).toEqual({ status: 422, body: { error: "a canceled task needs why_canceled" } });

    const ok = await call("PATCH", "/api/tasks/1", {
      status: "canceled",
      why_canceled: ["今は使い道がない"],
    });
    expect(ok.status).toBe(200);

    // leaving canceled takes the reason with it
    const kept = await json(await call("PATCH", "/api/tasks/1", { status: "todo" }));
    expect(kept).toEqual({ status: 422, body: { error: "a todo task has no why_canceled" } });
    expect((await call("PATCH", "/api/tasks/1", { status: "todo", why_canceled: [] })).status).toBe(
      200,
    );
  });

  it("lists every task in workflow order, then by id", async () => {
    for (const title of ["a", "b", "c", "d"]) await call("POST", "/api/tasks", { ...task, title });
    await call("PATCH", "/api/tasks/1", { status: "canceled", why_canceled: ["不要"] });
    await call("PATCH", "/api/tasks/2", { status: "done" });
    const { body } = await json(await call("GET", "/api/tasks"));
    expect(body.map((t: any) => [t.id, t.status])).toEqual([
      [3, "todo"],
      [4, "todo"],
      [2, "done"],
      [1, "canceled"],
    ]);
  });

  it("deletes a task and keeps its events", async () => {
    await call("POST", "/api/tasks", task);
    expect((await call("DELETE", "/api/tasks/1")).status).toBe(204);
    expect((await call("DELETE", "/api/tasks/1")).status).toBe(404);
    expect((await call("PATCH", "/api/tasks/1", { title: "x" })).status).toBe(404);
    expect(await events()).toEqual([
      { task_id: 1, action: "create" },
      { task_id: 1, action: "delete" },
    ]);
  });

  it("never gives the id of a deleted task to a new one", async () => {
    await call("POST", "/api/tasks", task);
    await call("DELETE", "/api/tasks/1");
    expect((await json(await call("POST", "/api/tasks", task))).body.id).toBe(2);
  });
});

describe("/api/schema", () => {
  it("returns the task contract as JSON Schema, the line limit and the desc limit in it", async () => {
    const res = await json(await call("GET", "/api/schema"));
    expect(res.status).toBe(200);
    expect(res.body.patch.properties.why_canceled.items.maxLength).toBe(45);
    for (const schema of [res.body.create, res.body.patch]) {
      expect(schema.properties.desc.maxLength).toBe(8192);
      expect(schema.properties).not.toHaveProperty("area");
    }
  });
});
