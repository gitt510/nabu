import { useState } from "react";

import { checkHabit, type TaskView } from "../api";
import { Garbage } from "../components/Garbage";
import { TaskTable } from "../components/TaskTable";
import { Weather } from "../components/Weather";
import {
  Bento,
  Caption,
  Checkbox,
  EmptyState,
  Frame,
  ErrorText,
  IconButton,
  Page,
  PlusIcon,
  Section,
  Stack,
  Tile,
} from "../components/ui";
import { useHabits } from "../hooks/useHabits";
import { dayLabel, instant, todayKey } from "../time";

/** Home に出す task の数 */
const LATEST = 5;

/** Home の表に出す列。日付と範囲は Tasks で見る */
const TASK_COLUMNS = ["title", "created", "updated"];

/** Home の区画の置き方。1 行の名前の数が列の数で、同じ名前を並べた分だけその区画は広がる */
const LAYOUT = [
  "weather weather weather garbage", //
  "tasks   tasks   tasks   habits",
];

/**
 * 最初に開く page で、今日のことだけを見せる。区画は LAYOUT のとおり格子に並べる。
 * Weather はいまの予報で、その横に Garbage でこの先のごみの収集日を並べる。Tasks の枠に、開いている task を作った日の新しい順に LATEST 件まで並べる。
 * Tasks の横には毎日やる habit を（まだ無くても枠ごと）並べ、今日やった印をここで付け外しする。
 * task は Tasks と同じ表の TASK_COLUMNS の列で見せ、行を押すとその場で開く（開くのは 1 つだけで、URL には残さない）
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
  const day = todayKey();
  const [selected, setSelected] = useState("");
  const { habits, error, write } = useHabits(day);
  const latest = tasks
    .filter((t) => t.status === "todo")
    .sort((a, b) => instant(b.created).getTime() - instant(a.created).getTime())
    .slice(0, LATEST);

  return (
    <Frame crumbs={["Home", dayLabel(day)]}>
      <Page width="wide">
        <Stack gap="lg">
          <Bento areas={LAYOUT}>
            <Tile area="weather">
              <Weather />
            </Tile>
            <Tile area="garbage">
              <Garbage today={day} />
            </Tile>
            <Tile area="tasks">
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
                    columns={TASK_COLUMNS}
                  />
                ) : (
                  <EmptyState title="Nothing to do" />
                )}
              </Section>
            </Tile>
            <Tile area="habits">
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
            </Tile>
          </Bento>
        </Stack>
      </Page>
    </Frame>
  );
}
