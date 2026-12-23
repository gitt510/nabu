import { marked } from "marked";

import type {
  ChecklistItem,
  Feed,
  FeedItem,
  GarbageDay,
  Habit,
  Task,
  Weather,
} from "../api/schema";

/**
 * page が見せる形の task：やめた理由があれば、箇条書きにした HTML を添える。
 * closed は閉じた task の一覧に置くかどうか。check した直後だけ status と食い違い、その間に行を元の一覧で畳む。
 * arrived は check で移ってきた行で、移った先で開きながら現れる
 */
export type TaskView = Task & { whyCanceled: string | null; closed: boolean; arrived?: boolean };

/** check した行を畳むのにかける時間（ms） */
export const TURN_MS = 450;

const toTaskView = (t: Task): TaskView => ({
  ...t,
  whyCanceled: t.why_canceled.length
    ? marked.parse(t.why_canceled.map((l) => `- ${l}`).join("\n"), { async: false })
    : null,
  closed: t.status !== "todo",
});

/** 全部の task を 1 回で読む。no-store なので、reload すると最新の書き込みが見える */
export async function fetchTasks(): Promise<TaskView[]> {
  const res = await fetch("/api/tasks", { cache: "no-store" });
  if (!res.ok) throw new Error(`Couldn't load tasks (${res.status})`);
  return ((await res.json()) as Task[]).map(toTaskView);
}

/** task を作る。新しい task は todo から始まる。作れたら番号を、断られたら理由を返す */
export async function addTask(fields: {
  title: string;
  desc?: string;
  scheduled?: string;
}): Promise<{ id: number } | string> {
  const res = await request("POST", "/api/tasks", fields);
  if (typeof res === "string") return res;
  return { id: ((await res.json()) as Task).id };
}

/** task を書き換える。断られたら理由を返す */
export const patch = (id: number, fields: Partial<Task>) =>
  send("PATCH", `/api/tasks/${id}`, fields);

/** いまの天気予報を読む。場所は Worker が決める */
export async function fetchWeather(): Promise<Weather> {
  const res = await fetch("/api/weather");
  if (!res.ok) throw new Error(`Couldn't load the weather (${res.status})`);
  return (await res.json()) as Weather;
}

/** from から to まで（両端を含む、YYYY-MM-DD）のごみの収集日を、日付の順に読む */
export async function fetchGarbage(from: string, to: string): Promise<GarbageDay[]> {
  const res = await fetch(`/api/garbage?from=${from}&to=${to}`);
  if (!res.ok) throw new Error(`Couldn't load the garbage days (${res.status})`);
  return (await res.json()) as GarbageDay[];
}

/** 読む feed の一覧。どの feed を読むかは Worker が決める */
export async function fetchFeeds(): Promise<Feed[]> {
  const res = await fetch("/api/feeds");
  if (!res.ok) throw new Error(`Couldn't load the feeds (${res.status})`);
  return (await res.json()) as Feed[];
}

/** feed がいま載せている item を、feed の並びのまま読む */
export async function fetchFeedItems(id: string): Promise<FeedItem[]> {
  const res = await fetch(`/api/feeds/${encodeURIComponent(id)}/items`);
  if (!res.ok) throw new Error(`Couldn't load the feed (${res.status})`);
  return (await res.json()) as FeedItem[];
}

/** 全部の habit を、day（YYYY-MM-DD）にやったかどうか付きで読む */
export async function fetchHabits(day: string): Promise<Habit[]> {
  const res = await fetch(`/api/habits?date=${day}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Couldn't load habits (${res.status})`);
  return (await res.json()) as Habit[];
}

export const addHabit = (title: string) => send("POST", "/api/habits", { title });
export const renameHabit = (id: number, title: string) =>
  send("PATCH", `/api/habits/${id}`, { title });
export const deleteHabit = (id: number) => send("DELETE", `/api/habits/${id}`);
/** day にやった印を付ける、または外す */
export const checkHabit = (id: number, day: string, done: boolean) =>
  send(done ? "PUT" : "DELETE", `/api/habits/${id}/checks/${day}`);

/** task の checklist の item を、並びの順に全部読む。path はその一覧の場所 */
export async function fetchList<T>(path: string): Promise<T[]> {
  const res = await fetch(path, { cache: "no-store" });
  if (!res.ok) throw new Error(`Couldn't load the list (${res.status})`);
  return (await res.json()) as T[];
}

export const checklistPath = (taskId: number) => `/api/tasks/${taskId}/checklist/items`;
/** checklist の最後に item を足す */
export const addChecklistItem = (taskId: number, text: string) =>
  send("POST", checklistPath(taskId), { text });
export const patchChecklistItem = (id: number, fields: Partial<ChecklistItem>) =>
  send("PATCH", `/api/checklist-items/${id}`, fields);
export const deleteChecklistItem = (id: number) => send("DELETE", `/api/checklist-items/${id}`);

/** API に書き込む。断られたら理由を返す */
async function send(method: string, path: string, body?: unknown): Promise<string | undefined> {
  const res = await request(method, path, body);
  if (typeof res === "string") return res;
}

/** API に書き込み、受け入れられたら答えを、断られたら理由を返す */
async function request(method: string, path: string, body?: unknown): Promise<Response | string> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: "manual",
    });
  } catch {
    return "Couldn't save. Check your connection and try again.";
  }
  // Access は切れた session に sign-in page への redirect で答える
  if (res.type === "opaqueredirect" || res.status === 401)
    return "Your session expired. Reload the page and sign in again.";
  if (!res.ok)
    return (
      ((await res.json().catch(() => ({}))) as { error?: string }).error ??
      `Couldn't save (${res.status})`
    );
  return res;
}
