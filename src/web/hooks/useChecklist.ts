import { useCallback, useEffect, useRef, useState } from "react";

import type { Item } from "../../api/schema";
import { fetchItems } from "../api";

/**
 * task の checklist。write は先に画面を変え（optimistic）、それから書き込む。
 * 断られたら error にその理由を入れる。返事を待つ書き込みが無くなったところで読み直し、API の状態に揃える
 * （断られた変更はこれで元に戻る）。続けて何行も付けても、途中の読み直しで画面が前の状態に戻らないよう、
 * 待っている書き込みがあるうちに返ってきた読み直しは捨てる
 */
export function useChecklist(taskId: number) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string>();
  const pending = useRef(0);
  const reload = useCallback(() => {
    fetchItems(taskId)
      .then((next) => {
        if (!pending.current) setItems(next);
      })
      .catch((e: Error) => setError(e.message));
  }, [taskId]);
  useEffect(reload, [reload]);

  const write = async (
    change: (items: Item[]) => Item[],
    send: () => Promise<string | undefined>,
  ) => {
    setItems((xs) => xs && change(xs));
    pending.current++;
    const problem = await send();
    pending.current--;
    setError(problem);
    if (!pending.current) reload();
    return !problem;
  };
  return { items, error, write };
}
