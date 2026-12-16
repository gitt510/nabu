import type { GarbageDay } from "../../api/schema";
import { useGarbage } from "../hooks/useGarbage";
import { addDays } from "../time";
import { Caption, DayList, EmptyState, ErrorText, Section } from "./ui";

/** 今日から何日先までの収集日を見せるか */
const DAYS = 7;

const KINDS: Record<GarbageDay["kind"], string> = {
  burnable: "Burnable",
  non_burnable: "Non-burnable",
  recyclable: "Recyclables",
  pet_bottle: "PET bottles",
};

/** 20261218 · Fri。今日と明日は曜日の代わりに Today と Tomorrow */
const name = (date: string, today: string) =>
  `${date.replaceAll("-", "")} · ${
    date === today
      ? "Today"
      : date === addDays(today, 1)
        ? "Tomorrow"
        : new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
            timeZone: "UTC",
            weekday: "short",
          })
  }`;

/** Home のごみ出し。today から DAYS 日分の収集日を、収集のある日だけ 1 日 1 行で並べる。出すのは朝 8 時まで */
export function Garbage({ today }: { today: string }) {
  const { days, error } = useGarbage(today, addDays(today, DAYS - 1));
  const rows = Object.entries(Object.groupBy(days ?? [], (d) => d.date)).map(([date, ds]) => ({
    key: date,
    name: name(date, today),
    items: (ds ?? []).map((d) => KINDS[d.kind]),
  }));
  return (
    <Section title="Garbage" aside={<Caption>Out by 8:00</Caption>}>
      {days && !rows.length ? (
        <EmptyState title="No collections" description={`Nothing in the next ${DAYS} days.`} />
      ) : (
        <DayList rows={rows} />
      )}
      <ErrorText>{error}</ErrorText>
    </Section>
  );
}
