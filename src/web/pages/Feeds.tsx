import { useState } from "react";

import type { FeedItem } from "../../api/schema";
import {
  EmptyState,
  EntryCard,
  ErrorText,
  ExternalLink,
  Frame,
  Page,
  Passage,
  Prose,
  Stack,
} from "../components/ui";
import { useFeeds } from "../hooks/useFeeds";
import { addDays, dayLabel, dayOf, timeOf, todayKey } from "../time";

/** card 1 枚分：item と、それを載せた feed の題 */
type Entry = FeedItem & { key: string; feed: string };

/** 日付の新しい順。日付の無い item は最後に回し、同じ日時のものは feed の並びのまま */
const newest = (a: Entry, b: Entry) => (b.published ?? "").localeCompare(a.published ?? "");

const heading = (day: string, today: string) => {
  if (!day) return "Undated";
  if (day === today) return "Today";
  if (day === addDays(today, -1)) return "Yesterday";
  return dayLabel(day);
};

/**
 * 外の feed をいまの中身のまま読む page。全部の feed の item を 1 本の流れにして、日ごとに区切って新しい順に並べる。
 * card を押すとその場で中身を開き（開くのは 1 枚だけ）、元の page への link を出す。既読は持たず、feed が載せている分だけを見せる
 */
export function Feeds() {
  const { feeds, error } = useFeeds();
  const [opened, setOpened] = useState("");
  const today = todayKey();
  const entries = (feeds ?? [])
    .flatMap((v) =>
      (v.items ?? []).map((i) => ({ ...i, key: `${v.feed.id}/${i.id}`, feed: v.feed.title })),
    )
    .sort(newest);
  const days = Object.entries(
    Object.groupBy(entries, (e) => (e.published ? dayOf(e.published) : "")),
  );
  const loading = !feeds || feeds.some((v) => !v.items && !v.error);

  return (
    <Frame crumbs={["Feeds"]}>
      <Page>
        <Stack gap="lg">
          <ErrorText>{error}</ErrorText>
          {feeds?.map((v) => (
            <ErrorText key={v.feed.id}>{v.error ? `${v.feed.title}: ${v.error}` : null}</ErrorText>
          ))}
          {days.map(([day, es]) => (
            <Passage key={day} title={heading(day, today)}>
              <Stack gap="sm">
                {(es ?? []).map((e) => (
                  <EntryCard
                    key={e.key}
                    meta={[
                      e.feed,
                      e.published ? `${dayOf(e.published)} ${timeOf(e.published)}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    title={e.title}
                    summary={e.summary}
                    opened={opened === e.key}
                    onToggle={() => setOpened(opened === e.key ? "" : e.key)}
                  >
                    <Stack gap="xs">
                      <Prose html={e.html} />
                      <ExternalLink href={e.link}>Open</ExternalLink>
                    </Stack>
                  </EntryCard>
                ))}
              </Stack>
            </Passage>
          ))}
          {loading && !entries.length ? <EmptyState title="Loading…" /> : null}
          {!loading && !entries.length && !error ? <EmptyState title="No items" /> : null}
        </Stack>
      </Page>
    </Frame>
  );
}
