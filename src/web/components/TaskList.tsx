import { TURN_MS, type TaskView } from "../api";
import { fmt, ticket } from "../time";
import { linkIcon } from "./linkIcon";
import { TaskDetail } from "./TaskDetail";
import { TaskMenu } from "./TaskMenu";
import { CalendarIcon, Caption, CheckMark, FoldList, type IconComponent, Tag } from "./ui";

/** 題の右端に添える札。予定日と link。持っていないものは出さない */
const tags = (t: TaskView): { key: string; icon: IconComponent; label: string }[] => [
  ...(t.scheduled ? [{ key: "scheduled", icon: CalendarIcon, label: fmt(t.scheduled) }] : []),
  ...t.links.map((u) => ({ key: u, icon: linkIcon(u), label: ticket(u) })),
];

/**
 * task を並べる一覧。Tasks と Home で使う。行は丸い印・題・右端の札が 1 行に並び、題の下に desc を 2 行まで添える。
 * 印を押すと完了にし、閉じた task では開き直す（やめた task は横棒で示す）。どちらも行を畳んでから、もう一方の一覧へ移す。
 * 行を押すとその場で開き、もう一度押すと閉じる。並べる順と、どの行を開くかは使う側が決める
 */
export function TaskList({
  tasks,
  selected,
  onToggle,
  onCheck,
  onChanged,
  anchor = "task",
}: {
  tasks: TaskView[];
  selected: string;
  onToggle: (id: string) => void;
  onCheck: (t: TaskView, done: boolean) => void;
  onChanged: () => void;
  /** 行の要素の id の頭。開いた行まで scroll するときの目印 */
  anchor?: string;
}) {
  return (
    <FoldList
      leaveMs={TURN_MS}
      rows={tasks.map((t) => {
        const id = String(t.id);
        return {
          id,
          anchor: `${anchor}-${id}`,
          open: id === selected,
          leaving: t.closed !== (t.status !== "todo"),
          arrived: t.arrived,
          onToggle: () => onToggle(id),
          mark: (
            <CheckMark
              round
              label={t.status === "todo" ? `Mark ${t.title} done` : `Reopen ${t.title}`}
              checked={t.status !== "todo"}
              indeterminate={t.status === "canceled"}
              onChange={(v) => onCheck(t, v)}
            />
          ),
          title: t.title,
          end: tags(t).length
            ? tags(t).map(({ key, icon, label }) => (
                <Tag key={key} icon={icon}>
                  {label}
                </Tag>
              ))
            : null,
          sub: t.desc && id !== selected ? <Caption lines={2}>{t.desc}</Caption> : null,
          actions: <TaskMenu task={t} onCheck={(v) => onCheck(t, v)} onChanged={onChanged} />,
          detail: <TaskDetail task={t} onChanged={onChanged} />,
        };
      })}
    />
  );
}
