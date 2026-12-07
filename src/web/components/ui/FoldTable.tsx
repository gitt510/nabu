import type { ReactNode } from "react";
import { Box, Group, Table, Text, UnstyledButton } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";

import { ChevronDownIcon, ChevronUpIcon } from "./icons";

export type FoldColumn = {
  id: string;
  header: string;
  /** 並べ替えの向き。onSort があれば見出しを押して切り替えられる */
  sorted?: false | "asc" | "desc";
  onSort?: (event: unknown) => void;
  /** 右に寄せる列（日付など） */
  end?: boolean;
  /** 狭い画面でも残す列。ほかの列は狭い画面では出さない */
  keep?: boolean;
};

export type FoldTableRow = {
  id: string;
  /** 行の要素の id。URL から開いた行まで scroll するときの目印 */
  anchor: string;
  cells: Record<string, ReactNode>;
  open: boolean;
  onToggle: () => void;
  /** 開いた中身の右上に置く操作。ここの click は外へ伝えない */
  actions?: ReactNode;
  /** 開いたときに行の下に、全部の列にまたがって出す中身 */
  detail: ReactNode;
};

const SortMark = ({ sorted }: { sorted: FoldColumn["sorted"] }) =>
  sorted === "asc" ? (
    <ChevronUpIcon size={14} />
  ) : sorted === "desc" ? (
    <ChevronDownIcon size={14} />
  ) : null;

/**
 * 行をその場で開く表。見出しを押すと並べ替え、行を押すと行の下に中身を開く（もう一度押すと閉じる）。
 * 表は枠と列の罫線を引き、見出しの行は背景を変える。開いた行は背景を変えず、最初の列を太字にする。中身は下げずに、表の罫線の中に置く。
 * 幅が狭いと keep の列だけを残す。閉じた中身は描かない（開いていない行の中身は読み込まない）
 */
export function FoldTable({ columns, rows }: { columns: FoldColumn[]; rows: FoldTableRow[] }) {
  const narrow = useMediaQuery("(max-width: 48em)") ?? false;
  const shown = narrow ? columns.filter((c) => c.keep) : columns;
  return (
    <Table verticalSpacing="xs" withTableBorder withColumnBorders>
      <Table.Thead bg="var(--mantine-color-default-hover)">
        <Table.Tr>
          {shown.map((c) => (
            <Table.Th key={c.id} ta={c.end ? "right" : undefined}>
              {c.onSort ? (
                <UnstyledButton onClick={c.onSort}>
                  <Group gap={4} wrap="nowrap" justify={c.end ? "flex-end" : undefined}>
                    <Text span fw={700}>
                      {c.header}
                    </Text>
                    <SortMark sorted={c.sorted} />
                  </Group>
                </UnstyledButton>
              ) : (
                <Text span fw={700}>
                  {c.header}
                </Text>
              )}
            </Table.Th>
          ))}
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {rows.flatMap((r) => [
          <Table.Tr
            key={r.id}
            id={r.anchor}
            onClick={r.onToggle}
            aria-expanded={r.open}
            style={{ cursor: "pointer" }}
          >
            {shown.map((c, i) => (
              <Table.Td key={c.id} ta={c.end ? "right" : undefined}>
                {i === 0 ? (
                  <Text span inherit fw={r.open ? 700 : 400}>
                    {r.cells[c.id]}
                  </Text>
                ) : (
                  r.cells[c.id]
                )}
              </Table.Td>
            ))}
          </Table.Tr>,
          r.open ? (
            <Table.Tr key={`${r.id}-detail`}>
              <Table.Td colSpan={shown.length}>
                <Group px="xs" py="sm" align="flex-start" wrap="nowrap">
                  <Box flex={1} miw={0}>
                    {r.detail}
                  </Box>
                  {/* menu は portal に開くが、React の event は DOM でなく React の木を伝うので、ここで止める */}
                  <Box onClick={(e) => e.stopPropagation()}>{r.actions}</Box>
                </Group>
              </Table.Td>
            </Table.Tr>
          ) : null,
        ])}
      </Table.Tbody>
    </Table>
  );
}
