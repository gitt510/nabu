// A task's checklist: its items are listed and added under the task, then checked, renamed, moved within the
// checklist, and deleted on their own; deleting the task deletes its checklist.
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { ChecklistItem, ChecklistItemCreate, ChecklistItemPatch } from "./schema";
import { body, failure, hook, json } from "./validate";

type Row = Omit<ChecklistItem, "done"> & { done: number };
const toItem = (r: Row): ChecklistItem => ({ ...r, done: !!r.done });

const SELECT = "SELECT id, task_id, position, text, done, created, updated FROM checklist_items";
const find = (db: D1Database, id: number) =>
  db.prepare(`${SELECT} WHERE id = ?`).bind(id).first<Row>();
const hasTask = (db: D1Database, id: number) =>
  db.prepare("SELECT 1 FROM tasks WHERE id = ?").bind(id).first();

const params = z.strictObject({ id: z.coerce.number().int() });
const noSuchTask = failure("no such task");
const noSuchItem = failure("no such item");
const now = () => new Date().toISOString();

export const checklist = new OpenAPIHono<{ Bindings: Env }>({ defaultHook: hook })
  .openapi(
    createRoute({
      method: "get",
      path: "/tasks/{id}/checklist/items",
      request: { params },
      responses: {
        200: json(z.array(ChecklistItem), "the checklist of the task, in position order"),
        404: noSuchTask,
      },
    }),
    async (c) => {
      const { id } = c.req.valid("param");
      if (!(await hasTask(c.env.DB, id))) return c.json({ error: "no such task" }, 404);
      const { results } = await c.env.DB.prepare(`${SELECT} WHERE task_id = ? ORDER BY position`)
        .bind(id)
        .all<Row>();
      return c.json(results.map(toItem), 200);
    },
  )

  .openapi(
    createRoute({
      method: "post",
      path: "/tasks/{id}/checklist/items",
      request: { params, body: body(ChecklistItemCreate, "the new item") },
      responses: {
        201: json(ChecklistItem, "the item, not done, last in the checklist"),
        404: noSuchTask,
        422: failure("the item is out of shape"),
      },
    }),
    async (c) => {
      const { id } = c.req.valid("param");
      if (!(await hasTask(c.env.DB, id))) return c.json({ error: "no such task" }, 404);
      const at = now();
      const row = await c.env.DB.prepare(
        `INSERT INTO checklist_items (task_id, position, text, done, created, updated)
         VALUES (?, (SELECT COALESCE(MAX(position), 0) + 1 FROM checklist_items WHERE task_id = ?), ?, 0, ?, ?)
         RETURNING *`,
      )
        .bind(id, id, c.req.valid("json").text, at, at)
        .first<Row>();
      return c.json(toItem(row!), 201);
    },
  )

  .openapi(
    createRoute({
      method: "patch",
      path: "/checklist-items/{id}",
      request: { params, body: body(ChecklistItemPatch, "the fields to change") },
      responses: {
        200: json(ChecklistItem, "the item as it is now"),
        404: noSuchItem,
        422: failure("a field is out of shape"),
      },
    }),
    async (c) => {
      const { id } = c.req.valid("param");
      const before = await find(c.env.DB, id);
      if (!before) return c.json({ error: "no such item" }, 404);
      const next = { ...toItem(before), ...c.req.valid("json") };
      const row = await c.env.DB.prepare(
        "UPDATE checklist_items SET position = ?, text = ?, done = ?, updated = ? WHERE id = ? RETURNING *",
      )
        .bind(next.position, next.text, next.done ? 1 : 0, now(), id)
        .first<Row>();
      return c.json(toItem(row!), 200);
    },
  )

  .openapi(
    createRoute({
      method: "delete",
      path: "/checklist-items/{id}",
      request: { params },
      responses: { 204: { description: "deleted" }, 404: noSuchItem },
    }),
    async (c) => {
      const { id } = c.req.valid("param");
      if (!(await find(c.env.DB, id))) return c.json({ error: "no such item" }, 404);
      await c.env.DB.prepare("DELETE FROM checklist_items WHERE id = ?").bind(id).run();
      return c.body(null, 204);
    },
  );
