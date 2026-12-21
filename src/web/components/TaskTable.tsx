import type { TaskView } from "../api";
import { fmt, fmtDay, ticket } from "../time";
import { linkIcon } from "./linkIcon";
import { STATUS_LABEL } from "./states";
import { TaskDetail } from "./TaskDetail";
import { TaskMenu } from "./TaskMenu";
import {
  CalendarIcon,
  Caption,
  type FoldColumn,
  FoldTable,
  Group,
  type IconComponent,
  Stack,
  Tag,
} from "./ui";

/** 列の並び。sort を渡すと、見出しを押して並べ替えられる */
const COLUMNS: FoldColumn[] = [
  { id: "title", header: "Title", keep: true },
  { id: "created", header: "Created", end: true, keep: true },
  { id: "updated", header: "Updated", end: true },
];

/** 題の横に添える札。予定日と link。持っていないものは出さない */
const tags = (t: TaskView): { key: string; icon: IconComponent; label: string }[] => [
  ...(t.scheduled ? [{ key: "scheduled", icon: CalendarIcon, label: fmt(t.scheduled) }] : []),
  ...t.links.map((u) => ({ key: u, icon: linkIcon(u), label: ticket(u) })),
];

/**
 * task を並べる表。Tasks と Home で使う。columns を渡すとその列だけを見せる（Home は列を絞る）。
 * 行を押すとその場で開き、もう一度押すと閉じる。
 * 並べる順と、どの行を開くかは使う側が決める。閉じた task は Updated に Done / Canceled を添える（閉じた日の代わり）
 */
export function TaskTable({
  tasks,
  selected,
  onToggle,
  onChanged,
  sort,
  anchor = "task",
  columns,
}: {
  tasks: TaskView[];
  selected: string;
  onToggle: (id: string) => void;
  onChanged: () => void;
  sort?: (id: string) => Pick<FoldColumn, "sorted" | "onSort">;
  /** 行の要素の id の頭。開いた行まで scroll するときの目印 */
  anchor?: string;
  /** 見せる列の id。渡さなければ全部 */
  columns?: string[];
}) {
  return (
    <FoldTable
      columns={COLUMNS.filter((c) => !columns || columns.includes(c.id)).map((c) => ({
        ...c,
        ...sort?.(c.id),
      }))}
      rows={tasks.map((t) => {
        const id = String(t.id);
        return {
          id,
          anchor: `${anchor}-${id}`,
          open: id === selected,
          onToggle: () => onToggle(id),
          cells: {
            title: (
              <Stack gap={2}>
                <Group gap={6}>
                  <span>{t.title}</span>
                  {tags(t).map(({ key, icon, label }) => (
                    <Tag key={key} icon={icon}>
                      {label}
                    </Tag>
                  ))}
                </Group>
                {t.desc && id !== selected ? <Caption lines={2}>{t.desc}</Caption> : null}
              </Stack>
            ),
            created: <Caption mono>{fmtDay(t.created)}</Caption>,
            updated:
              t.status !== "todo" ? (
                <Caption>
                  {STATUS_LABEL[t.status]} <Caption mono>{fmtDay(t.updated)}</Caption>
                </Caption>
              ) : (
                <Caption mono>{fmtDay(t.updated)}</Caption>
              ),
          },
          actions: <TaskMenu task={t} onChanged={onChanged} />,
          detail: <TaskDetail task={t} onChanged={onChanged} />,
        };
      })}
    />
  );
}
