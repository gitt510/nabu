import { useEffect, useState } from "react";
import {
  type ColumnFiltersState,
  columnFacetingFeature,
  columnFilteringFeature,
  createColumnHelper,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_arrHas,
  rowExpandingFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";

import { AREAS } from "../../api/schema";
import type { TaskView } from "../api";
import { TaskTable } from "../components/TaskTable";
import {
  Button,
  CheckFacet,
  EmptyState,
  Frame,
  Group,
  Page,
  PlusIcon,
  SideColumn,
  Stack,
  useHotkeys,
} from "../components/ui";
import { instant } from "../time";

// 絞り込み・数え上げ・並べ替え・開閉は TanStack Table に任せ、描くのは FoldTable
const features = tableFeatures({
  columnFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: { arrHas: filterFn_arrHas },
  columnFacetingFeature,
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
  rowExpandingFeature,
});

/** open は todo、closed は done と canceled */
const stateOf = (t: TaskView) => (t.status === "todo" ? "open" : "closed");
const time = (iso: string | null) => (iso ? instant(iso).getTime() : undefined);

const helper = createColumnHelper<typeof features, TaskView>();
const columns = helper.columns([
  helper.accessor("title", { id: "title", sortFn: "alphanumeric" }),
  // area は選んだもののどれかに当たれば残し、何も選んでいなければ絞らない
  helper.accessor("area", { id: "area", filterFn: "arrHas", sortFn: "alphanumeric" }),
  helper.accessor((t) => time(t.scheduled), {
    id: "scheduled",
    sortFn: "basic",
    sortUndefined: "last",
  }),
  helper.accessor((t) => time(t.created), { id: "created", sortFn: "basic", sortDescFirst: true }),
  // 閉じた task では閉じた日の代わりになる（閉じた日は持たない）
  helper.accessor((t) => time(t.updated), { id: "updated", sortFn: "basic", sortDescFirst: true }),
  helper.accessor(stateOf, { id: "state", filterFn: "arrHas" }),
  // 絞り込みだけに使う列。予定があるか
  helper.accessor((t) => (t.scheduled ? "scheduled" : "unscheduled"), {
    id: "hasSchedule",
    filterFn: "arrHas",
  }),
]);

/**
 * task を並べる page。表の行を押すとその場で開き、もう一度押すと閉じる。開くのは 1 つだけで、URL に残す。
 * 見出しを押すと並べ替え、最初は新しいものから。
 * 左の列の CheckFacet で、開いている task と閉じた task、予定の有無・area を絞る（それぞれに、ほかの軸の絞り込みを効かせた数を添える）。最初は開いている task だけ
 */
export function Tasks({
  tasks,
  selected,
  onSelect,
  onChanged,
  onNew,
}: {
  tasks: TaskView[];
  selected: string;
  onSelect: (id: string) => void;
  onChanged: () => void;
  onNew: () => void;
}) {
  // URL が閉じた task を指していれば、閉じた側から見せる
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>(() => {
    const t = tasks.find((t) => String(t.id) === selected);
    return [{ id: "state", value: [t ? stateOf(t) : "open"] }];
  });
  const table = useTable({
    features,
    columns,
    data: tasks,
    getRowId: (t) => String(t.id),
    getRowCanExpand: () => true,
    // 開いている行は URL が持つ。開けるのは 1 つだけ。
    // 書き込んで読み直すと data が変わるが、そのたびに table が開いた行を閉じる（URL を消す）のを止める
    autoResetExpanded: false,
    state: { columnFilters, expanded: selected ? { [selected]: true } : {} },
    onColumnFiltersChange: setColumnFilters,
    onExpandedChange: (updater) => {
      const prev = selected ? { [selected]: true } : {};
      const next = typeof updater === "function" ? updater(prev) : updater;
      const ids = next === true ? [] : Object.keys(next).filter((id) => next[id]);
      open(ids.find((id) => id !== selected) ?? "");
    },
    initialState: { sorting: [{ id: "created", desc: true }] },
  });
  const rows = table.getRowModel().rows;

  // いくつも選べる軸。何も選んでいなければ絞らない
  const multi = (id: string, title: string, options: { value: string; label: string }[]) => {
    const column = table.getColumn(id)!;
    return (
      <CheckFacet
        title={title}
        data={options.map((o) => ({
          ...o,
          count: column.getFacetedUniqueValues().get(o.value) ?? 0,
        }))}
        value={(column.getFilterValue() as string[] | undefined) ?? []}
        onChange={(value) => column.setFilterValue(value)}
      />
    );
  };
  // 狭い画面で畳んだときに見せる、今の絞り込み
  const summary = [
    ...columnFilters.map((f) => (f.value as string[]).map((v) => LABEL[v] ?? v).join(", ")),
    String(rows.length),
  ].join(" · ");

  function open(id: string) {
    onSelect(id);
    // 開いた行が見えるように。閉じる行の高さが縮みきってから
    if (id) setTimeout(() => scrollTo(id), 50);
  }
  const step = (delta: number) => {
    const at = rows.findIndex((r) => r.id === selected);
    const next = rows[Math.min(rows.length - 1, Math.max(0, at + delta))];
    if (next) open(next.id);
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

  const facets = (
    <>
      {multi("state", "State", options(["open", "closed"]))}
      {multi("hasSchedule", "Schedule", options(["scheduled", "unscheduled"]))}
      {multi(
        "area",
        "Area",
        AREAS.map((a) => ({ value: a, label: a })),
      )}
    </>
  );

  const sortable = (id: string) => {
    const column = table.getColumn(id)!;
    return { sorted: column.getIsSorted(), onSort: column.getToggleSortingHandler() };
  };

  return (
    <Frame crumbs={["Tasks"]}>
      <SideColumn side={facets} summary={summary}>
        <Page>
          <Stack gap="md">
            <Group justify="flex-end">
              <Button icon={PlusIcon} onClick={onNew}>
                New task
              </Button>
            </Group>
            {rows.length ? (
              <TaskTable
                tasks={rows.map((r) => r.original)}
                selected={selected}
                onToggle={(id) => table.getRow(id).toggleExpanded()}
                onChanged={onChanged}
                sort={sortable}
              />
            ) : (
              <EmptyState title="No tasks" description="Try other filters." />
            )}
          </Stack>
        </Page>
      </SideColumn>
    </Frame>
  );
}

// facet の値の見出し。area は値のまま見せる
const LABEL: Record<string, string> = {
  open: "Open",
  closed: "Closed",
  scheduled: "Scheduled",
  unscheduled: "Unscheduled",
};
const options = (values: string[]) => values.map((value) => ({ value, label: LABEL[value] }));

const scrollTo = (id: string) =>
  document.getElementById(`task-${id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
