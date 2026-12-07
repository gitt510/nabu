import { env, exports } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import type { ChecklistItem } from "../schema";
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
  (await (
    await call("POST", `/api/tasks/${task}/checklist/items`, { text })
  ).json()) as ChecklistItem;
const list = async (task: number) =>
  (await (await call("GET", `/api/tasks/${task}/checklist/items`)).json()) as ChecklistItem[];
const newTask = async (title: string) =>
  (
    (await (await call("POST", "/api/tasks", { title, area: "personal" })).json()) as {
      id: number;
    }
  ).id;

beforeEach(async () => {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM checklist_items"),
    env.DB.prepare("DELETE FROM tasks"),
    env.DB.prepare("DELETE FROM events"),
  ]);
});

describe("a task's checklist", () => {
  it("adds items last in their task's checklist, not done, and lists one task's only", async () => {
    const tokium = await newTask("tokium-ipo");
    const other = await newTask("other");
    const a = await add(tokium, "SBI証券");
    const b = await add(tokium, "楽天証券");
    await add(other, "elsewhere");
    expect(a).toMatchObject({ task_id: tokium, position: 1, done: false });
    expect(b.position).toBe(2);
    expect((await list(tokium)).map((i) => i.text)).toEqual(["SBI証券", "楽天証券"]);
  });

  it("refuses an item out of shape with 422, and a task that does not exist with 404", async () => {
    const id = await newTask("t");
    expect((await call("POST", `/api/tasks/${id}/checklist/items`, { text: " " })).status).toBe(
      422,
    );
    expect((await call("POST", "/api/tasks/999/checklist/items", { text: "a" })).status).toBe(404);
    expect((await call("GET", "/api/tasks/999/checklist/items")).status).toBe(404);
  });

  it("checks, renames, and moves an item within the checklist", async () => {
    const id = await newTask("t");
    const a = await add(id, "SBI証券");
    await add(id, "楽天証券");
    const res = await call("PATCH", `/api/checklist-items/${a.id}`, {
      done: true,
      text: "SBI",
      position: 3,
    });
    expect(res.status).toBe(200);
    expect((await list(id)).map((i) => [i.text, i.done])).toEqual([
      ["楽天証券", false],
      ["SBI", true],
    ]);
    expect((await call("PATCH", `/api/checklist-items/${a.id}`, { task_id: 2 })).status).toBe(422);
    expect((await call("PATCH", "/api/checklist-items/999", { done: true })).status).toBe(404);
  });

  it("deletes an item, and a task with its checklist", async () => {
    const id = await newTask("t");
    const a = await add(id, "SBI証券");
    await add(id, "楽天証券");
    expect((await call("DELETE", `/api/checklist-items/${a.id}`)).status).toBe(204);
    expect(await list(id)).toHaveLength(1);
    expect((await call("DELETE", `/api/tasks/${id}`)).status).toBe(204);
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM checklist_items").first("n")).toBe(0);
  });
});
