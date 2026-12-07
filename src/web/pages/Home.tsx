import { useState } from "react";

import { checkHabit, type TaskView } from "../api";
import { TaskTable } from "../components/TaskTable";
import {
  Caption,
  Checkbox,
  EmptyState,
  ErrorText,
  IconButton,
  Page,
  Pager,
  PlusIcon,
  Section,
  Stack,
  useHotkeys,
} from "../components/ui";
import { useHabits } from "../hooks/useHabits";
import { addDays, dayLabel, instant, todayKey } from "../time";

/** Home に出す task の数 */
const LATEST = 5;

/**
 * 最初に開く page。Tasks の枠に、開いている task を作った日の新しい順に LATEST 件まで並べる（見ている日によらない）。
 * Tasks の下には毎日やる habit を（まだ無くても枠ごと）並べ、その日にやった印をここで付け外しする。
 * task は Tasks と同じ表で見せ、行を押すとその場で開く（開くのは 1 つだけで、URL には残さない）
 */
export function Home({
  tasks,
  onChanged,
  onNew,
}: {
  tasks: TaskView[];
  onChanged: () => void;
  onNew: () => void;
}) {
  const [day, setDay] = useState(todayKey);
  const [selected, setSelected] = useState("");
  const isToday = day === todayKey();
  const { habits, error, write } = useHabits(day);
  const latest = tasks
    .filter((t) => t.status === "todo")
    .sort((a, b) => instant(b.created).getTime() - instant(a.created).getTime())
    .slice(0, LATEST);

  const prev = () => setDay((d) => addDays(d, -1));
  const next = () => setDay((d) => addDays(d, 1));
  useHotkeys([
    ["ArrowLeft", prev],
    ["ArrowRight", next],
  ]);

  return (
    <Page>
      <Stack gap="lg">
        <Pager
          label={dayLabel(day)}
          prev={{ label: "Previous day (←)", onClick: prev }}
          next={{ label: "Next day (→)", onClick: next }}
          reset={isToday ? undefined : { label: "Today", onClick: () => setDay(todayKey()) }}
        />
        <Section
          title="Tasks"
          aside={<IconButton label="New task (n)" icon={PlusIcon} onClick={onNew} />}
        >
          {latest.length ? (
            <TaskTable
              tasks={latest}
              selected={selected}
              onToggle={(id) => setSelected(id === selected ? "" : id)}
              onChanged={onChanged}
              anchor="day"
            />
          ) : (
            <EmptyState title="Nothing to do" />
          )}
        </Section>
        <Section
          title="Habits"
          aside={
            habits?.length ? (
              <Caption mono>
                {habits.filter((h) => h.done).length} / {habits.length}
              </Caption>
            ) : null
          }
        >
          <Stack gap="xs">
            {habits && !habits.length ? (
              <EmptyState title="No habits" description="Add one on the Habits page." />
            ) : null}
            {habits?.map((h) => (
              <Checkbox
                key={h.id}
                label={h.title}
                checked={h.done}
                onChange={(v) => void write(checkHabit(h.id, day, v))}
              />
            ))}
            <ErrorText>{error}</ErrorText>
          </Stack>
        </Section>
      </Stack>
    </Page>
  );
}
