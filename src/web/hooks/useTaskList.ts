import { useCallback, useEffect, useRef, useState } from "react";

import { fetchList } from "../api";

/**
 * task の checklist の item か memo の entry の一覧。path はその一覧の場所。
 * write は先に画面を変え（optimistic）、それから書き込む。断られたら error にその理由を入れる。
 * 返事を待つ書き込みが無くなったところで読み直し、API の状態に揃える（断られた変更はこれで元に戻る）。
 * 続けて何件も変えても、途中の読み直しで画面が前の状態に戻らないよう、待っている書き込みがあるうちに返ってきた読み直しは捨てる
 */
export function useTaskList<T>(path: string) {
  const [rows, setRows] = useState<T[] | null>(null);
  const [error, setError] = useState<string>();
  const pending = useRef(0);
  const reload = useCallback(() => {
    fetchList<T>(path)
      .then((next) => {
        if (!pending.current) setRows(next);
      })
      .catch((e: Error) => setError(e.message));
  }, [path]);
  useEffect(reload, [reload]);

  const write = async (change: (rows: T[]) => T[], send: () => Promise<string | undefined>) => {
    setRows((xs) => xs && change(xs));
    pending.current++;
    const problem = await send();
    pending.current--;
    setError(problem);
    if (!pending.current) reload();
    return !problem;
  };
  return { rows, error, write };
}
