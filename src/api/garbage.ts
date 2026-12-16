// /api/garbage: the days the ward collects garbage, from and to a day, both included. The rows are written
// straight into D1 a year at a time (see the garbage_days migration), so this only reads.
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { day, GarbageDay } from "./schema";
import { failure, hook, json } from "./validate";

export const garbage = new OpenAPIHono<{ Bindings: Env }>({ defaultHook: hook }).openapi(
  createRoute({
    method: "get",
    path: "/",
    request: { query: z.object({ from: day, to: day }) },
    responses: {
      200: json(z.array(GarbageDay), "every collection from from to to, by date"),
      422: failure("from or to is missing or not a day"),
    },
  }),
  async (c) => {
    const { from, to } = c.req.valid("query");
    const { results } = await c.env.DB.prepare(
      "SELECT date, kind FROM garbage_days WHERE date BETWEEN ? AND ? ORDER BY date, kind",
    )
      .bind(from, to)
      .all<GarbageDay>();
    return c.json(results, 200);
  },
);
