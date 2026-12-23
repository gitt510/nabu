import { useEffect, useState } from "react";

import { addTask, type TaskView } from "../api";
import { TaskList } from "../components/TaskList";
import {
  AddLine,
  EmptyState,
  ErrorText,
  Fold,
  Frame,
  Page,
  Stack,
  useHotkeys,
} from "../components/ui";
import { instant } from "../time";

const newest = (key: "created" | "updated") => (a: TaskView, b: TaskView) =>
  instant(b[key]).getTime() - instant(a[key]).getTime();

/**
 * task を並べる page。上の欄に題を書いて Enter で足し、その下に開いている task を作った日の新しい順に並べる。
 * 閉じた task（done と canceled）は下の Completed に畳み、閉じた日（直した日）の新しい順に並べる。
 * 行を押すとその場で開き、もう一度押すと閉じる。開くのは 1 つだけで、URL に残す。↓↑ で見えている行を順に開く
 */
export function Tasks({
  tasks,
  selected,
  onSelect,
  onCheck,
  onChanged,
}: {
  tasks: TaskView[];
  selected: string;
  onSelect: (id: string) => void;
  onCheck: (t: TaskView, done: boolean) => void;
  onChanged: () => void;
}) {
  const open = tasks.filter((t) => !t.closed).sort(newest("created"));
  const closed = tasks.filter((t) => t.closed).sort(newest("updated"));
  // URL が閉じた task を指していれば、Completed を開いておく
  const [showClosed, setShowClosed] = useState(() => closed.some((t) => String(t.id) === selected));
  const shown = showClosed ? [...open, ...closed] : open;

  const [title, setTitle] = useState("");
  const [error, setError] = useState<string>();
  // 欄はすぐ空け、断られたら書いたものを戻す
  const add = async () => {
    const line = title.trim();
    if (!line) return;
    setTitle("");
    const made = await addTask({ title: line });
    if (typeof made === "string") {
      setTitle(line);
      return setError(made);
    }
    setError(undefined);
    onChanged();
  };

  function toggle(id: string) {
    const next = id === selected ? "" : id;
    onSelect(next);
    // 開いた行が見えるように。閉じる行の高さが縮みきってから
    if (next) setTimeout(() => scrollTo(next), 50);
  }
  const step = (delta: number) => {
    const at = shown.findIndex((t) => String(t.id) === selected);
    const next = shown[Math.min(shown.length - 1, Math.max(0, at + delta))];
    if (next && String(next.id) !== selected) toggle(String(next.id));
  };

  useHotkeys([
    ["ArrowDown", () => step(1)],
    ["ArrowUp", () => step(-1)],
  ]);
  // URL から開いたときは、最初にその行まで送る
  const [first] = useState(selected);
  useEffect(() => {
    if (first) scrollTo(first);
  }, [first]);

  const list = (xs: TaskView[]) => (
    <TaskList
      tasks={xs}
      selected={selected}
      onToggle={toggle}
      onCheck={onCheck}
      onChanged={onChanged}
    />
  );

  return (
    <Frame crumbs={["Tasks"]}>
      <Page>
        <Stack gap="md">
          <Stack gap={4}>
            <AddLine
              label="Add a task"
              placeholder="Add a task"
              value={title}
              onChange={setTitle}
              onSubmit={() => void add()}
            />
            <ErrorText>{error}</ErrorText>
          </Stack>
          {open.length ? list(open) : <EmptyState title="Nothing to do" />}
          {closed.length ? (
            <Fold
              title="Completed"
              hint={String(closed.length)}
              opened={showClosed}
              onToggle={() => setShowClosed((s) => !s)}
            >
              {list(closed)}
            </Fold>
          ) : null}
        </Stack>
      </Page>
    </Frame>
  );
}

const scrollTo = (id: string) =>
  document.getElementById(`task-${id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
