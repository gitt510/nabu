import { Checkbox, NavLink, Stack, Text } from "@mantine/core";

type Option = { value: string; label: string; count: number };

/**
 * 一覧を絞る軸。値ごとに checkbox を付け、右にそれぞれに当てはまる数を添える。
 * 何も選んでいなければ絞らない（All の行は置かない）
 */
export const CheckFacet = ({
  title,
  data,
  value,
  onChange,
}: {
  title: string;
  data: Option[];
  value: string[];
  onChange: (v: string[]) => void;
}) => {
  return (
    <Stack gap={2} role="group" aria-label={title}>
      <Text size="xs" fw={700} c="dimmed" px="sm" pb={4}>
        {title}
      </Text>
      {data.map((d) => {
        const on = value.includes(d.value);
        return (
          <NavLink
            key={d.value}
            label={d.label}
            // 行ごと押して付け外しするので、checkbox は印として見せるだけ
            leftSection={
              <Checkbox
                size="xs"
                checked={on}
                readOnly
                tabIndex={-1}
                aria-hidden
                style={{ pointerEvents: "none" }}
              />
            }
            rightSection={
              <Text span size="xs" c="dimmed" ff="monospace">
                {d.count}
              </Text>
            }
            role="checkbox"
            aria-checked={on}
            onClick={() => onChange(on ? value.filter((v) => v !== d.value) : [...value, d.value])}
            py={4}
          />
        );
      })}
    </Stack>
  );
};
