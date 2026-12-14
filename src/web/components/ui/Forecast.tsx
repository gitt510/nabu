import { useState } from "react";
import { Box, Group, Paper, Stack, Text } from "@mantine/core";
import { useElementSize } from "@mantine/hooks";

import type { IconComponent } from "./icons";

/** 空のようす。icon と、それを言葉にした label */
export type Sky = { icon: IconComponent; label: string };
/**
 * 1 時間分。hour は HH:00。rank は空の悪さで、大きいほど悪い（時間をまとめるとき、いちばん悪い空を残す）。
 * day は日の変わり目（最初の 1 時間も）にだけ付け、その日の名前を帯の上に出す
 */
export type ForecastHour = {
  hour: string;
  sky: Sky;
  rank: number;
  temp: number;
  pop: number;
  day?: string;
};
/** 帯の 1 列。1 時間か、時計の 0・3・6…時で区切った 3 時間 */
type Slot = {
  tick: string;
  span: string;
  hours: number;
  sky: Sky;
  temp: number;
  pop: number;
  day?: string;
};
export type ForecastDay = { name: string; sky: Sky; max: number; min: number };

// 降水確率の帯の高さ。100% の線を上端から少し下げ、目盛りの文字が枠に収まるようにする
const PLOT = 120;
const y = (pop: number) => PLOT - 1 - (pop / 100) * (PLOT - 10);
// 1 時間の列がこれより狭くなる枠では、3 時間ずつにまとめる
const MIN_HOUR_WIDTH = 36;
const BLOCK = 3;
const startOf = (hour: string) => Number(hour.slice(0, 2));
const pad = (h: number) => `${String(h % 24).padStart(2, "0")}:00`;

// 時計の 0・3・6…時で区切って 3 時間ずつにまとめる。降水確率はその間の最大、空はいちばん悪いもの、気温は区切りの最初の値
const toBlocks = (hours: ForecastHour[]): Slot[] => {
  const groups: ForecastHour[][] = [];
  for (const h of hours) {
    const last = groups.at(-1);
    if (last && Math.floor(startOf(last[0].hour) / BLOCK) === Math.floor(startOf(h.hour) / BLOCK)) {
      last.push(h);
    } else groups.push([h]);
  }
  return groups.map((g) => {
    const worst = g.reduce((a, b) => (b.rank > a.rank ? b : a));
    return {
      tick: g[0].hour,
      span: `${g[0].hour}–${pad(startOf(g.at(-1)!.hour) + 1)}`,
      hours: g.length,
      sky: worst.sky,
      temp: g[0].temp,
      pop: Math.max(...g.map((h) => h.pop)),
      day: g.find((h) => h.day)?.day,
    };
  });
};
const toSlots = (hours: ForecastHour[]): Slot[] =>
  hours.map((h) => ({
    tick: h.hour,
    span: h.hour,
    hours: 1,
    sky: h.sky,
    temp: h.temp,
    pop: h.pop,
    day: h.day,
  }));
const NUM = { fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" } as const;

/**
 * 天気予報。上の段にいまの天気と数日分、下に 1 時間ごとの空・気温・降水確率を並べる。
 * 色は文字の色 1 つだけで描き、空の違いは icon の形で、降水確率は線の高さで見せる。
 * 枠が狭く 1 時間の列が MIN_HOUR_WIDTH に届かないときは、3 時間ずつにまとめて描く。
 * 列に pointer を載せると、その時間の値を吹き出しに出す
 */
export const Forecast = ({
  now,
  days,
  hours,
}: {
  now: { sky: Sky; temp: number; details: string };
  days: ForecastDay[];
  hours: ForecastHour[];
}) => {
  const [hover, setHover] = useState(-1);
  const { ref, width } = useElementSize();
  const blocks = width > 0 && width / hours.length < MIN_HOUR_WIDTH;
  const slots = blocks ? toBlocks(hours) : toSlots(hours);
  // 気温と時刻の目盛りは、1 時間ずつなら 3 列おき、3 時間ずつなら毎列
  const every = blocks ? 1 : BLOCK;
  // 列の幅はその列の時間数に比べる。区切りの途中から始まる最初の列は、3 時間の列より狭い
  const n = hours.length;
  const starts = slots.map((_, i) => slots.slice(0, i).reduce((sum, x) => sum + x.hours, 0));
  const mid = (i: number) => starts[i] + slots[i].hours / 2;
  const cols = {
    display: "grid",
    gridTemplateColumns: slots.map((x) => `minmax(0, ${x.hours}fr)`).join(" "),
  } as const;
  const at = (hour: number) => `${(hour / n) * 100}%`;
  const line = "M" + slots.map((x, i) => `${mid(i)} ${y(x.pop)}`).join(" L");
  const area = `${line} L${mid(slots.length - 1)} ${PLOT} L${mid(0)} ${PLOT} Z`;
  const breaks = slots.flatMap((x, i) => (x.day ? [{ i, at: at(starts[i]), day: x.day }] : []));
  const h = slots[hover];

  return (
    <Stack gap="md">
      <Group justify="space-between" gap="md">
        <Group gap="sm" wrap="nowrap">
          <now.sky.icon size={36} stroke={1.5} />
          <Text fz={32} fw={600} lh={1} style={NUM}>
            {now.temp.toFixed(1)}°
          </Text>
          <Text size="sm" c="dimmed">
            {now.sky.label} · {now.details}
          </Text>
        </Group>
        <Group gap="lg">
          {days.map((d) => (
            <Group key={d.name} gap={6} wrap="nowrap">
              <Text size="sm" fw={500}>
                {d.name}
              </Text>
              <Box component="span" display="inline-flex" role="img" aria-label={d.sky.label}>
                <d.sky.icon size={20} stroke={1.5} />
              </Box>
              <Text size="sm" style={NUM}>
                {Math.round(d.max)}°{" "}
                <Text span c="dimmed">
                  / {Math.round(d.min)}°
                </Text>
              </Text>
            </Group>
          ))}
        </Group>
      </Group>

      <Box ref={ref} pos="relative" onMouseLeave={() => setHover(-1)}>
        <Box pos="relative" h={20}>
          {breaks.map((b) => (
            <Text
              key={b.i}
              size="xs"
              c="dimmed"
              pos="absolute"
              top={0}
              left={b.at}
              pl={b.i ? 6 : 0}
              style={NUM}
            >
              {b.day}
            </Text>
          ))}
        </Box>
        <Box mt={6} style={cols}>
          {slots.map((x, i) => (
            <Box key={i} display="flex" style={{ justifyContent: "center" }}>
              <x.sky.icon size={18} stroke={1.75} />
            </Box>
          ))}
        </Box>
        <Box h={22} style={{ ...cols, alignItems: "center" }}>
          {slots.map((x, i) => (
            <Text key={i} size="xs" ta="center" style={NUM}>
              {i % every === 0 ? `${Math.round(x.temp)}°` : ""}
            </Text>
          ))}
        </Box>
        <Box pos="relative" h={PLOT}>
          <svg
            width="100%"
            height={PLOT}
            viewBox={`0 0 ${n} ${PLOT}`}
            preserveAspectRatio="none"
            style={{ display: "block" }}
            aria-hidden="true"
          >
            {[y(100), y(50), PLOT - 0.5].map((g) => (
              <line
                key={g}
                x1={0}
                x2={n}
                y1={g}
                y2={g}
                stroke="var(--mantine-color-default-border)"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            <path d={area} fill="var(--mantine-color-text)" fillOpacity={0.08} />
            <path
              d={line}
              fill="none"
              stroke="var(--mantine-color-text)"
              strokeWidth={2}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {[100, 50].map((p) => (
            <Text
              key={p}
              size="xs"
              c="dimmed"
              pos="absolute"
              right={0}
              top={y(p) - 11}
              pl={4}
              bg="var(--mantine-color-body)"
            >
              {p}%
            </Text>
          ))}
          {h ? (
            <Box
              pos="absolute"
              left={at(mid(hover))}
              top={y(h.pop)}
              w={10}
              h={10}
              style={{
                borderRadius: "50%",
                background: "var(--mantine-color-text)",
                boxShadow: "0 0 0 2px var(--mantine-color-body)",
                transform: "translate(-50%, -50%)",
              }}
            />
          ) : null}
        </Box>
        <Box h={24} style={{ ...cols, alignItems: "end" }}>
          {slots.map((x, i) => (
            <Text key={i} size="xs" c="dimmed" style={NUM}>
              {/* 区切りの途中から始まる狭い列は、隣の時刻と重なるので時刻を出さない */}
              {i % every === 0 && (!blocks || x.hours === BLOCK) ? x.tick : ""}
            </Text>
          ))}
        </Box>
        {breaks
          .filter((b) => b.i > 0)
          .map((b) => (
            <Box
              key={b.i}
              pos="absolute"
              left={b.at}
              top={0}
              bottom={24}
              style={{ borderLeft: "1px dashed var(--mantine-color-default-border)" }}
            />
          ))}
        <Box pos="absolute" left={0} right={0} top={26} bottom={24} style={cols}>
          {slots.map((_, i) => (
            <Box
              key={i}
              onMouseEnter={() => setHover(i)}
              style={{
                borderRadius: 4,
                background:
                  i === hover
                    ? "color-mix(in srgb, var(--mantine-color-text) 8%, transparent)"
                    : undefined,
              }}
            />
          ))}
        </Box>
        {h ? (
          <Paper
            withBorder
            shadow="sm"
            p="xs"
            pos="absolute"
            top={-48}
            w={240}
            style={{
              left: `clamp(0px, calc(${at(mid(hover))} - 120px), calc(100% - 240px))`,
              pointerEvents: "none",
            }}
          >
            <Text size="sm" fw={600}>
              {h.span} · {h.sky.label}
            </Text>
            <Text size="sm" c="dimmed" style={NUM}>
              {h.pop}% chance of rain · {h.temp.toFixed(1)}°
            </Text>
          </Paper>
        ) : null}
      </Box>
    </Stack>
  );
};
