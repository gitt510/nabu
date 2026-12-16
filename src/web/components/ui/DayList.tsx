import { Table, Text } from "@mantine/core";

/** 日ごとの予定の一覧。1 行が 1 日で、左に日の名前、右にその日のことを並べる */
export const DayList = ({ rows }: { rows: { key: string; name: string; items: string[] }[] }) => (
  <Table>
    <Table.Tbody>
      {rows.map((r) => (
        <Table.Tr key={r.key}>
          <Table.Td w="40%">
            <Text size="sm" fw={500} style={{ whiteSpace: "nowrap" }}>
              {r.name}
            </Text>
          </Table.Td>
          <Table.Td>
            <Text size="sm">{r.items.join(" · ")}</Text>
          </Table.Td>
        </Table.Tr>
      ))}
    </Table.Tbody>
  </Table>
);
