import { env, exports } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import type { MemoEntry } from "../schema";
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

const add = async (task: number, text: string) =>
  (await (await call("POST", `/api/tasks/${task}/memo/entries`, { text })).json()) as MemoEntry;
const list = async (task: number) =>
  (await (await call("GET", `/api/tasks/${task}/memo/entries`)).json()) as MemoEntry[];
const newTask = async (title: string) =>
  (
    (await (await call("POST", "/api/tasks", { title, area: "personal" })).json()) as {
      id: number;
    }
  ).id;

beforeEach(async () => {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM memo_entries"),
    env.DB.prepare("DELETE FROM tasks"),
    env.DB.prepare("DELETE FROM events"),
  ]);
});

describe("a task's memo", () => {
  it("adds entries last in their task's memo, and lists one task's or every task's", async () => {
    const a = await newTask("a");
    const b = await newTask("b");
    await add(a, "schema を見直した");
    await add(b, "elsewhere");
    await add(a, "45 文字は少し短いかも");
    expect((await list(a)).map((e) => e.text)).toEqual([
      "schema を見直した",
      "45 文字は少し短いかも",
    ]);
    const all = (await (await call("GET", "/api/memo-entries")).json()) as MemoEntry[];
    expect(all.map((e) => [e.task_id, e.text])).toEqual([
      [a, "schema を見直した"],
      [a, "45 文字は少し短いかも"],
      [b, "elsewhere"],
    ]);
  });

  it("refuses an entry out of shape with 422, and accepts one of exactly the limit", async () => {
    const id = await newTask("t");
    for (const text of ["あ".repeat(46), "- 箇条書きの記号", "## AI memo", " "])
      expect((await call("POST", `/api/tasks/${id}/memo/entries`, { text })).status, text).toBe(
        422,
      );
    expect(
      (await call("POST", `/api/tasks/${id}/memo/entries`, { text: "あ".repeat(45) })).status,
    ).toBe(201);
    expect((await call("POST", "/api/tasks/999/memo/entries", { text: "a" })).status).toBe(404);
  });

  it("rewrites and deletes an entry alone, and a task with its memo", async () => {
    const id = await newTask("t");
    const a = await add(id, "first");
    await add(id, "second");
    const res = await call("PATCH", `/api/memo-entries/${a.id}`, { text: "first, again" });
    expect(res.status).toBe(200);
    expect((await call("PATCH", "/api/memo-entries/999", { text: "a" })).status).toBe(404);
    expect((await call("DELETE", `/api/memo-entries/${a.id}`)).status).toBe(204);
    expect((await list(id)).map((e) => e.text)).toEqual(["second"]);
    expect((await call("DELETE", `/api/tasks/${id}`)).status).toBe(204);
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM memo_entries").first("n")).toBe(0);
  });
});
