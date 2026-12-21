import type { ReactNode } from "react";
import { Box, Text } from "@mantine/core";

import type { IconComponent } from "./icons";

// icon の下端を文字の baseline からこれだけ下げ、icon の中央を大文字と数字の高さの中央に合わせる。
// 行の箱で中央に揃えると、上下の余白が非対称な Noto Sans JP ではブラウザごとにずれるので、baseline を基準にする
const ICON_DROP = "-0.2em";

/**
 * 補足。日付、件数、空の説明、一覧の題の下の desc。icon を渡すと、何の補足かを文字の前に示す。
 * lines を渡すと、改行を残したままその行数で切り、続きを … にする
 */
export const Caption = ({
  children,
  mono,
  icon: Icon,
  lines,
}: {
  children: ReactNode;
  mono?: boolean;
  icon?: IconComponent;
  lines?: number;
}) => (
  <Text
    span
    size="xs"
    c="dimmed"
    ff={mono ? "monospace" : undefined}
    lineClamp={lines}
    style={Icon ? { whiteSpace: "nowrap" } : lines ? { whiteSpace: "pre-line" } : undefined}
  >
    {Icon ? (
      <Box component="span" display="inline-flex" mr={4} style={{ verticalAlign: ICON_DROP }}>
        <Icon size={14} />
      </Box>
    ) : null}
    {children}
  </Text>
);
