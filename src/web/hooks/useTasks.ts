import { useCallback, useEffect, useRef, useState } from "react";

import { fetchTasks, patch, type TaskView, TURN_MS } from "../api";

/** 閉じた、または開き直したことの知らせ。before は変える前の task で、Undo はこれに戻す。空なら書き込めなかった知らせで、戻すものはない */
export type Notice = { key: number; text: string; detail: string; before: TaskView[] };

const words = (before: TaskView[]) => {
  const did = before[0].status === "todo" ? "completed" : "reopened";
  return before.length === 1 ? `Task ${did}` : `${before.length} tasks ${did}`;
};

/**
 * API の task 全部。書き込んだあとは reload で読み直し、API を見せるものの唯一の出どころにする。
 * check は先に画面を変え（optimistic）、それから押した順に 1 件ずつ書き込む。断られた task は、API が最後に受け入れた状態に戻す。
 * check した行はすぐには別の一覧へ移さず（closed を変えず）、畳み終わる TURN_MS 後に移す。
 * notice は直前の check の知らせで、続けて同じ向きに check した分は 1 つにまとめ、undo でまとめて戻す
 */
export function useTasks() {
  const [tasks, setTasks] = useState<TaskView[] | null>(null);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<Notice | null>(null);
  // API が最後に受け入れた task。断られたときに戻す先
  const saved = useRef(new Map<number, TaskView>());
  // task ごとの、いちばん新しい書き込みの番号。古い書き込みの失敗で、新しい変更を消さないため
  const latest = useRef(new Map<number, number>());
  const turning = useRef(new Map<number, number>());
  const queue = useRef(Promise.resolve());
  const pending = useRef(0);
  const seq = useRef(0);

  const reload = useCallback(() => {
    const at = seq.current;
    fetchTasks()
      .then((next) => {
        // 読んでいる間に check していたら、その前の状態かもしれないので捨てる。書き込みが済めば読み直す
        if (pending.current || at !== seq.current) return;
        saved.current = new Map(next.map((t) => [t.id, t]));
        setTasks((xs) =>
          next.map((t) => {
            const old = turning.current.has(t.id) && xs?.find((x) => x.id === t.id);
            return old ? { ...t, closed: old.closed } : t;
          }),
        );
        setError(undefined);
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(reload, [reload]);

  /** 行を畳み終わったら、status に合う一覧へ移す */
  const turn = (id: number) => {
    clearTimeout(turning.current.get(id));
    turning.current.set(
      id,
      window.setTimeout(() => {
        turning.current.delete(id);
        setTasks(
          (xs) =>
            xs &&
            xs.map((x) => {
              const closed = x.status !== "todo";
              return x.id === id && x.closed !== closed ? { ...x, closed, arrived: true } : x;
            }),
        );
      }, TURN_MS),
    );
  };
  const show = (next: TaskView) => {
    setTasks((xs) => xs && xs.map((x) => (x.id === next.id ? { ...next, closed: x.closed } : x)));
    turn(next.id);
  };

  const write = (next: TaskView) => {
    const at = ++seq.current;
    latest.current.set(next.id, at);
    pending.current++;
    show(next);
    queue.current = queue.current.then(async () => {
      const problem = await patch(next.id, {
        status: next.status,
        why_canceled: next.why_canceled,
      });
      pending.current--;
      if (!problem) saved.current.set(next.id, next);
      else if (latest.current.get(next.id) === at) {
        const back = saved.current.get(next.id);
        if (back) show(back);
        setNotice({ key: at, text: problem, detail: next.title, before: [] });
      }
      if (!problem && !pending.current) reload();
    });
  };

  /** task を done にする、または todo に戻す。どちらも canceled の理由は消す */
  const check = (t: TaskView, done: boolean) => {
    write({
      ...t,
      status: done ? "done" : "todo",
      why_canceled: [],
      whyCanceled: null,
      updated: new Date().toISOString(),
    });
    const same = notice?.before.length && (notice.before[0].status === "todo") === done;
    const before = same ? [...notice.before, t] : [t];
    setNotice({ key: seq.current, text: words(before), detail: t.title, before });
  };
  const undo = () => {
    notice?.before.forEach(write);
    setNotice(null);
  };
  const dismiss = useCallback(() => setNotice(null), []);

  return { tasks, error, reload, check, notice, undo, dismiss };
}
