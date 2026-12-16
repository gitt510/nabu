import { env, exports } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { token } from "./access";

const get = async (query: string) =>
  exports.default.fetch(
    new Request(`https://nabu.test/api/garbage${query}`, {
      headers: { "cf-access-jwt-assertion": await token() },
    }),
  );

beforeEach(async () => {
  await env.DB.prepare("DELETE FROM garbage_days").run();
  await env.DB.prepare(
    `INSERT INTO garbage_days (date, kind) VALUES
       ('2026-12-14', 'burnable'), ('2026-12-16', 'recyclable'), ('2026-12-17', 'burnable'),
       ('2026-12-18', 'pet_bottle'), ('2026-12-18', 'burnable'), ('2026-12-21', 'burnable')`,
  ).run();
});

describe("/api/garbage", () => {
  it("lists the days from from to to, both included, by date then kind", async () => {
    const res = await get("?from=2026-12-16&to=2026-12-18");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([
      { date: "2026-12-16", kind: "recyclable" },
      { date: "2026-12-17", kind: "burnable" },
      { date: "2026-12-18", kind: "burnable" },
      { date: "2026-12-18", kind: "pet_bottle" },
    ]);
  });

  it("refuses a range without both days, or with a day that does not exist, with 422", async () => {
    expect((await get("")).status).toBe(422);
    expect((await get("?from=2026-12-16")).status).toBe(422);
    expect((await get("?from=2026-12-16&to=tomorrow")).status).toBe(422);
  });

  it("keeps one row a day for each kind and only the kinds it knows", async () => {
    const insert = (date: string, kind: string) =>
      env.DB.prepare("INSERT INTO garbage_days (date, kind) VALUES (?, ?)").bind(date, kind).run();
    await expect(insert("2026-12-16", "recyclable")).rejects.toThrow();
    await expect(insert("2026-12-22", "glass")).rejects.toThrow();
  });
});
