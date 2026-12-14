import type { ReactNode } from "react";
import { Box } from "@mantine/core";

/**
 * 区画を大小の格子に並べる。どこに何を置くかは page が areas で 1 か所に書き、区画は自分の位置を知らない。
 * areas は grid-template-areas の行で、1 行の名前の数が列の数になる。同じ名前を並べた分だけ、その区画は広がる
 */
export const Bento = ({ areas, children }: { areas: string[]; children: ReactNode }) => (
  <Box
    style={{
      display: "grid",
      gridTemplateAreas: areas.map((row) => `"${row}"`).join(" "),
      gridTemplateColumns: `repeat(${areas[0].trim().split(/\s+/).length}, minmax(0, 1fr))`,
      gap: "var(--mantine-spacing-lg)",
    }}
  >
    {children}
  </Box>
);

/** Bento の中の 1 区画。area は Bento の areas に書いた名前 */
export const Tile = ({ area, children }: { area: string; children: ReactNode }) => (
  <Box style={{ gridArea: area, minWidth: 0 }}>{children}</Box>
);
