// The task contract: what /api/tasks accepts and returns. Every rule a write must meet lives here, so a task
// out of shape cannot reach the database, and the page reads its fields from here as the Worker does.
import { z } from "zod";

export const STATUSES = ["todo", "done", "canceled"] as const;
export const AREAS = ["work", "personal"] as const;

// LINE_LIMIT is the most characters a section line may carry: one fact a reader takes in at a glance.
export const LINE_LIMIT = 45;

// SECTIONS are the lists of lines a task carries in its row: the reason a canceled task was closed.
export const SECTIONS = ["why_canceled"] as const;
export const LISTS = ["tickets", "prs", "links"] as const;

// The ids name the schemas the OpenAPI document shares as components, so a generated client names its types.
export const Status = z.enum(STATUSES).meta({ id: "Status" });
export type Status = z.output<typeof Status>;
export const Area = z.enum(AREAS).meta({ id: "Area" });

const kebab = z.string().regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/, "must be lowercase kebab-case");

// scheduled is the planned work time: RFC3339 with an offset, or a date for the whole day. The pattern
// carries the shape into the JSON Schema; the refine still rejects a date that does not exist.
const scheduled = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?$/,
    "must be RFC3339 with an offset (2026-09-15T18:00:00+09:00) or a date (2026-09-15)",
  )
  .refine((s) => !Number.isNaN(Date.parse(s)), "must be a date that exists");

// httpsURL is a full https URL: the pattern for the JSON Schema, the refine for a URL that parses.
const httpsURL = z
  .string()
  .regex(/^https:\/\/[^\s/?#]+/, "must be a full https URL")
  .refine((s) => URL.canParse(s), "must be a full https URL");

const urls = z
  .array(httpsURL)
  .refine((a) => new Set(a).size === a.length, "must not repeat a URL")
  .meta({ uniqueItems: true });

// A section is its lines, one per item: no blank line, no heading, no "- " (a line is an item already), none
// over LINE_LIMIT. The limit
// counts characters, not UTF-16 units as maxLength in zod would, so it stays a refine and meta carries it
// into the JSON Schema.
const line = z
  .string()
  .regex(/\S/, "must not be blank")
  .regex(/^(?!#)/, "must not be a heading")
  .regex(/^(?!- )/, 'must not start with "- ": a line is one item already')
  .refine((s) => [...s].length <= LINE_LIMIT, `must be at most ${LINE_LIMIT} characters`)
  .meta({ maxLength: LINE_LIMIT });
const section = z.array(line);
const whyCanceled = section.meta({
  description:
    "why the task was decided against; a canceled task needs one line at least, and no other task has one",
});

const nonBlank = z.string().regex(/^[^\n]*\S[^\n]*$/, "must be one non-blank line");

// Task is a task as the API returns it.
export const Task = z
  .strictObject({
    id: z.number().int().meta({ description: "the number the task keeps for life" }),
    title: nonBlank,
    status: Status,
    area: Area,
    project: kebab.nullable(),
    scheduled: scheduled.nullable(),
    waiting: nonBlank.nullable(),
    tickets: urls,
    prs: urls,
    links: urls,
    why_canceled: whyCanceled,
    created: z.string(),
    updated: z.string(),
  })
  .meta({ id: "Task" });
export type Task = z.output<typeof Task>;

// TaskCreate is POST /api/tasks: a new task always starts as todo.
export const TaskCreate = z.strictObject({
  title: nonBlank,
  area: Area,
  project: kebab.optional(),
  scheduled: scheduled.optional(),
  waiting: nonBlank.optional(),
  tickets: urls.default([]),
  prs: urls.default([]),
  links: urls.default([]),
});

// TaskPatch is PATCH /api/tasks/:id: any field, where null drops an optional value and a list replaces
// the one stored.
export const TaskPatch = Task.omit({ id: true, created: true, updated: true }).partial();

// Habit is a habit as GET /api/habits returns it: done on the day asked.
export const Habit = z
  .strictObject({ id: z.number().int(), title: nonBlank, done: z.boolean() })
  .meta({ id: "Habit" });
export type Habit = z.output<typeof Habit>;

// HabitCreate is POST /api/habits.
export const HabitCreate = Habit.pick({ title: true });

// HabitPatch is PATCH /api/habits/:id: a new title; its checks stay.
export const HabitPatch = Habit.pick({ title: true });

// day is a calendar day in Asia/Tokyo, the day a habit is checked on.
export const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "must be a date (2026-10-26)")
  .refine((s) => !Number.isNaN(Date.parse(s)), "must be a date that exists");

// ChecklistItem is one item of a task's checklist.
export const ChecklistItem = z
  .strictObject({
    id: z.number().int(),
    task_id: z.number().int(),
    position: z.number().meta({ description: "the order in the checklist, smallest first" }),
    text: nonBlank,
    done: z.boolean(),
    created: z.string(),
    updated: z.string(),
  })
  .meta({ id: "ChecklistItem" });
export type ChecklistItem = z.output<typeof ChecklistItem>;

// ChecklistItemCreate is a new item, not done, last in its task's checklist.
export const ChecklistItemCreate = ChecklistItem.pick({ text: true });

// ChecklistItemPatch changes any field of an item but the task it belongs to.
export const ChecklistItemPatch = ChecklistItem.pick({
  text: true,
  position: true,
  done: true,
}).partial();

// MemoEntry is one entry of a task's memo: what its owner did or thought while working on it. Entries keep
// the order they were added in.
export const MemoEntry = z
  .strictObject({
    id: z.number().int(),
    task_id: z.number().int(),
    text: line,
    created: z.string(),
    updated: z.string(),
  })
  .meta({ id: "MemoEntry" });
export type MemoEntry = z.output<typeof MemoEntry>;

// MemoEntryCreate is a new entry, last in its task's memo; MemoEntryPatch rewrites one.
export const MemoEntryCreate = MemoEntry.pick({ text: true });
export const MemoEntryPatch = MemoEntry.pick({ text: true });

// whole checks what no single field can: a canceled task says why, and only a canceled task does. It has no
// JSON Schema form, so whyCanceled says it in words.
export function whole(t: Pick<Task, "status" | "why_canceled">): string | undefined {
  if (t.status === "canceled" && t.why_canceled.length === 0)
    return "a canceled task needs why_canceled";
  if (t.status !== "canceled" && t.why_canceled.length > 0)
    return `a ${t.status} task has no why_canceled`;
}

// GarbageDay is one day the ward collects one kind of garbage, as GET /api/garbage returns it.
export const GARBAGE_KINDS = ["burnable", "non_burnable", "recyclable", "pet_bottle"] as const;
export const GarbageDay = z
  .strictObject({ date: day, kind: z.enum(GARBAGE_KINDS) })
  .meta({ id: "GarbageDay" });
export type GarbageDay = z.output<typeof GarbageDay>;

// Weather is GET /api/weather: the forecast for the place the Worker is told, in Asia/Tokyo local time.
// code is the WMO weather code; pop is the chance of precipitation in percent.
const WeatherHour = z.strictObject({
  time: z.string(),
  code: z.number().int(),
  temp: z.number(),
  pop: z.number().int(),
});
const WeatherDay = z.strictObject({
  date: z.string(),
  code: z.number().int(),
  max: z.number(),
  min: z.number(),
  pop: z.number().int(),
});
export const Weather = z
  .strictObject({
    place: z.string(),
    now: z.strictObject({
      time: z.string(),
      code: z.number().int(),
      temp: z.number(),
      feels: z.number(),
      humidity: z.number().int(),
    }),
    // From the current hour to the end of tomorrow.
    hours: z.array(WeatherHour),
    // Today and the next two days.
    days: z.array(WeatherDay),
  })
  .meta({ id: "Weather" });
export type Weather = z.output<typeof Weather>;

// Feed is one feed the Worker reads, as GET /api/feeds lists it: id names it in /api/feeds/{id}/items,
// and link is the page the feed comes from.
export const Feed = z
  .strictObject({ id: z.string(), title: z.string(), link: z.string() })
  .meta({ id: "Feed" });
export type Feed = z.output<typeof Feed>;

// FeedItem is one item of a feed, as GET /api/feeds/{id}/items returns it, in the feed's own order.
// id is the item's guid (its link when it has none), published is ISO 8601 when the feed gives a date,
// html is the item's content cut down to a few tags that carry no script or style, and summary is that content
// as one line of plain text without its headings, cut at 300 characters.
export const FeedItem = z
  .strictObject({
    id: z.string(),
    title: z.string(),
    link: z.string(),
    published: z.string().nullable(),
    html: z.string(),
    summary: z.string(),
  })
  .meta({ id: "FeedItem" });
export type FeedItem = z.output<typeof FeedItem>;
