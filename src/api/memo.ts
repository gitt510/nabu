// A task's memo: its entries are listed and added under the task, then rewritten and deleted on their own;
// deleting the task deletes its memo. Every entry of every task is listed too, for a reader of all tasks.
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { MemoEntry, MemoEntryCreate, MemoEntryPatch } from "./schema";
import { body, failure, hook, json } from "./validate";

const SELECT = "SELECT id, task_id, text, created, updated FROM memo_entries";
const find = (db: D1Database, id: number) =>
  db.prepare(`${SELECT} WHERE id = ?`).bind(id).first<MemoEntry>();
const hasTask = (db: D1Database, id: number) =>
  db.prepare("SELECT 1 FROM tasks WHERE id = ?").bind(id).first();

const params = z.strictObject({ id: z.coerce.number().int() });
const noSuchTask = failure("no such task");
const noSuchEntry = failure("no such entry");
const now = () => new Date().toISOString();

export const memo = new OpenAPIHono<{ Bindings: Env }>({ defaultHook: hook })
  .openapi(
    createRoute({
      method: "get",
      path: "/tasks/{id}/memo/entries",
      request: { params },
      responses: {
        200: json(z.array(MemoEntry), "the memo of the task, in the order its entries were added"),
        404: noSuchTask,
      },
    }),
    async (c) => {
      const { id } = c.req.valid("param");
      if (!(await hasTask(c.env.DB, id))) return c.json({ error: "no such task" }, 404);
      const { results } = await c.env.DB.prepare(`${SELECT} WHERE task_id = ? ORDER BY id`)
        .bind(id)
        .all<MemoEntry>();
      return c.json(results, 200);
    },
  )

  .openapi(
    createRoute({
      method: "post",
      path: "/tasks/{id}/memo/entries",
      request: { params, body: body(MemoEntryCreate, "the new entry") },
      responses: {
        201: json(MemoEntry, "the entry, last in the memo"),
        404: noSuchTask,
        422: failure("the entry is out of shape"),
      },
    }),
    async (c) => {
      const { id } = c.req.valid("param");
      if (!(await hasTask(c.env.DB, id))) return c.json({ error: "no such task" }, 404);
      const at = now();
      const row = await c.env.DB.prepare(
        "INSERT INTO memo_entries (task_id, text, created, updated) VALUES (?, ?, ?, ?) RETURNING *",
      )
        .bind(id, c.req.valid("json").text, at, at)
        .first<MemoEntry>();
      return c.json(row!, 201);
    },
  )

  .openapi(
    createRoute({
      method: "get",
      path: "/memo-entries",
      responses: {
        200: json(
          z.array(MemoEntry),
          "every entry of every task, by task, then in the order added",
        ),
      },
    }),
    async (c) => {
      const { results } = await c.env.DB.prepare(`${SELECT} ORDER BY task_id, id`).all<MemoEntry>();
      return c.json(results, 200);
    },
  )

  .openapi(
    createRoute({
      method: "patch",
      path: "/memo-entries/{id}",
      request: { params, body: body(MemoEntryPatch, "the new text") },
      responses: {
        200: json(MemoEntry, "the entry as it is now"),
        404: noSuchEntry,
        422: failure("the text is out of shape"),
      },
    }),
    async (c) => {
      const { id } = c.req.valid("param");
      if (!(await find(c.env.DB, id))) return c.json({ error: "no such entry" }, 404);
      const row = await c.env.DB.prepare(
        "UPDATE memo_entries SET text = ?, updated = ? WHERE id = ? RETURNING *",
      )
        .bind(c.req.valid("json").text, now(), id)
        .first<MemoEntry>();
      return c.json(row!, 200);
    },
  )

  .openapi(
    createRoute({
      method: "delete",
      path: "/memo-entries/{id}",
      request: { params },
      responses: { 204: { description: "deleted" }, 404: noSuchEntry },
    }),
    async (c) => {
      const { id } = c.req.valid("param");
      if (!(await find(c.env.DB, id))) return c.json({ error: "no such entry" }, 404);
      await c.env.DB.prepare("DELETE FROM memo_entries WHERE id = ?").bind(id).run();
      return c.body(null, 204);
    },
  );
