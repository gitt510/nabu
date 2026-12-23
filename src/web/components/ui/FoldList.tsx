import { type ReactNode, useEffect, useState } from "react";
import { Box, type BoxProps, Collapse, Group, Stack, Text } from "@mantine/core";

export type FoldListRow = {
  id: string;
  /** 行の要素の id。URL から開いた行まで scroll するときの目印 */
  anchor: string;
  open: boolean;
  onToggle: () => void;
  /** この一覧から去る行。畳みながら消える（外すのは使う側） */
  leaving?: boolean;
  /** この一覧に移ってきた行。開きながら現れる */
  arrived?: boolean;
  /** 題の左に置く印（完了の checkbox など）。ここの click は行を開閉しない */
  mark: ReactNode;
  title: ReactNode;
  /** 題と同じ行の右端に寄せる札。狭くて題と並ばなければ、次の行の右端に落とす */
  end?: ReactNode;
  /** 題の下に添える補足 */
  sub?: ReactNode;
  /** 開いた行の右端に置く操作 */
  actions?: ReactNode;
  /** 開いたときに行の下に出す中身 */
  detail: ReactNode;
};

/** 押しても行を開閉しない箱。React の event は DOM でなく React の木を伝うので、portal に開く menu の click もここで止まる */
const Still = ({
  children,
  ...rest
}: { children: ReactNode } & Pick<BoxProps, "w" | "pt" | "ml">) => (
  <Box {...rest} onClick={(e) => e.stopPropagation()}>
    {children}
  </Box>
);

/** 去る行を畳み、移ってきた行を開く。ease-in 寄りの動きにして、畳み始める前に印の変化が目に入るようにする */
const Fade = ({
  leaving = false,
  arrived = false,
  duration,
  children,
}: Pick<FoldListRow, "leaving" | "arrived"> & { duration?: number; children: ReactNode }) => {
  const [here, setHere] = useState(!arrived);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setHere(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <Collapse
      expanded={here && !leaving}
      transitionDuration={duration}
      transitionTimingFunction={leaving ? "cubic-bezier(0.8, 0, 0.2, 1)" : "ease"}
    >
      {children}
    </Collapse>
  );
};

/**
 * 行をその場で開く一覧。見出しも罫線もなく、行は印・題・右端の札が 1 行に並び、題の下に補足を添える。
 * 行を押すと行の下に中身を開き、もう一度押すと閉じる。開いた行は背景を変えず、題を太字にする。
 * 右端は操作の幅をいつも空けておくので、開いても札は動かない。閉じた中身は描かない（開いていない行の中身は読み込まない）。
 * leaving の行は leaveMs かけて畳む
 */
export function FoldList({ rows, leaveMs }: { rows: FoldListRow[]; leaveMs?: number }) {
  return (
    <Stack gap={2}>
      {rows.map((r) => (
        <Fade key={r.id} leaving={r.leaving} arrived={r.arrived} duration={leaveMs}>
          <Box id={r.anchor}>
            <Group
              gap="sm"
              wrap="nowrap"
              align="flex-start"
              px="sm"
              py={8}
              onClick={r.onToggle}
              aria-expanded={r.open}
              style={{ cursor: "pointer" }}
            >
              <Still pt={2}>{r.mark}</Still>
              <Stack gap={2} flex={1} miw={0}>
                <Group gap="xs" align="flex-start" wrap="wrap">
                  <Text span flex="1 1 12rem" miw={0} fw={r.open ? 700 : 400}>
                    {r.title}
                  </Text>
                  {r.end ? (
                    <Still pt={2} ml="auto">
                      <Group gap={6} justify="flex-end">
                        {r.end}
                      </Group>
                    </Still>
                  ) : null}
                </Group>
                {r.sub}
              </Stack>
              <Still w={28}>{r.open ? r.actions : null}</Still>
            </Group>
            {r.open ? (
              <Box pl={44} pr="sm" pt={4} pb="md">
                {r.detail}
              </Box>
            ) : null}
          </Box>
        </Fade>
      ))}
    </Stack>
  );
}
