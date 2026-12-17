import { useEffect, useState } from "react";

import type { Feed, FeedItem } from "../../api/schema";
import { fetchFeedItems, fetchFeeds } from "../api";

/** 1 つの feed と、読めた item（読んでいる間は null）、読めなかった理由 */
export type FeedView = { feed: Feed; items: FeedItem[] | null; error?: string };

/**
 * 全部の feed と、その item。開いたときに 1 回だけ読む。feed の一覧を読んでから、item を feed ごとに並べて読むので、
 * 1 つの feed が読めなくても他の feed は見せられる。一覧が読めなければ error にその理由を入れる
 */
export function useFeeds() {
  const [feeds, setFeeds] = useState<FeedView[] | null>(null);
  const [error, setError] = useState<string>();
  useEffect(() => {
    const update = (id: string, next: Partial<FeedView>) =>
      setFeeds((vs) => vs?.map((v) => (v.feed.id === id ? { ...v, ...next } : v)) ?? null);
    fetchFeeds()
      .then((fs) => {
        setFeeds(fs.map((feed) => ({ feed, items: null })));
        for (const f of fs) {
          fetchFeedItems(f.id)
            .then((items) => update(f.id, { items }))
            .catch((e: Error) => update(f.id, { error: e.message }));
        }
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  return { feeds, error };
}
