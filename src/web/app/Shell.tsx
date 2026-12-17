import type { ReactNode } from "react";
import {
  ActionIcon,
  AppShell,
  Box,
  Center,
  Group,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";

import {
  FRAME_HEADER_HEIGHT,
  FrameActions,
  IconButton,
  type IconComponent,
} from "../components/ui";
import logo from "./logo.svg?raw";

export type RailItem<K extends string> = {
  key: K;
  label: string;
  icon: IconComponent;
};
/** page をまたぐ操作。keyboard の操作は、keyboard の無い狭い画面では出さない */
export type RailAction = {
  label: string;
  icon: IconComponent;
  onClick: () => void;
  keyboard?: boolean;
};

/**
 * 画面の枠：page の切り替えと本文。page の切り替えは広い画面では左の rail（上端に logo）、狭い画面では下の tab bar（icon とラベル）に置く。
 * page をまたぐ操作は FrameActions で本文に渡し、各 page の content header の右端に出す。
 * rail の logo の欄は content header と同じ高さにして、下の区切りの線を content header の線とつなげる。
 * logo は origin への link で、click すると onHome を呼ぶ（新しい tab で開く操作はそのまま効く）
 */
export function Shell<K extends string>({
  items,
  current,
  onSelect,
  actions,
  onHome,
  children,
}: {
  items: RailItem<K>[];
  current: K;
  onSelect: (key: K) => void;
  actions: RailAction[];
  onHome: () => void;
  children: ReactNode;
}) {
  const narrow = useMediaQuery("(max-width: 48em)") ?? false;
  const shown = actions
    .filter((a) => !(narrow && a.keyboard))
    .map((a) => <IconButton key={a.label} label={a.label} icon={a.icon} onClick={a.onClick} />);
  return (
    <AppShell
      navbar={{ width: 64, breakpoint: "sm", collapsed: { mobile: true } }}
      footer={{ height: 60, collapsed: !narrow }}
    >
      {/* 隠れている側は描かない。AppShell は畳んだ枠を画面の外へ動かすだけなので、残すと Tab や読み上げが届いてしまう */}
      {narrow ? null : (
        <AppShell.Navbar>
          <Center
            h={FRAME_HEADER_HEIGHT}
            style={{ borderBottom: "1px solid var(--mantine-color-default-border)" }}
          >
            <UnstyledButton
              component="a"
              href="/"
              aria-label="nabu home"
              display="flex"
              c="var(--mantine-color-text)"
              onClick={(e) => {
                e.preventDefault();
                onHome();
              }}
            >
              <Box display="flex" dangerouslySetInnerHTML={{ __html: logo }} />
            </UnstyledButton>
          </Center>
          <Stack align="center" gap="xs" p="xs" component="nav" aria-label="Pages">
            {items.map((i) => {
              const active = i.key === current;
              return (
                <Tooltip key={i.key} label={i.label} position="right">
                  <ActionIcon
                    size="xl"
                    variant={active ? "light" : "subtle"}
                    color={active ? undefined : "gray"}
                    aria-label={i.label}
                    aria-current={active ? "page" : undefined}
                    onClick={() => onSelect(i.key)}
                  >
                    <i.icon size={22} stroke={1.75} />
                  </ActionIcon>
                </Tooltip>
              );
            })}
          </Stack>
        </AppShell.Navbar>
      )}
      <AppShell.Main h="100dvh">
        <FrameActions value={<>{shown}</>}>{children}</FrameActions>
      </AppShell.Main>
      {narrow ? (
        <AppShell.Footer>
          <Group h="100%" grow gap={0} component="nav" aria-label="Pages">
            {items.map((i) => {
              const active = i.key === current;
              return (
                <UnstyledButton
                  key={i.key}
                  h="100%"
                  aria-current={active ? "page" : undefined}
                  onClick={() => onSelect(i.key)}
                >
                  <Stack
                    align="center"
                    gap={2}
                    c={active ? "var(--mantine-primary-color-filled)" : "var(--mantine-color-text)"}
                  >
                    <i.icon size={22} stroke={1.75} />
                    <Text span size="xs" fw={active ? 700 : 400}>
                      {i.label}
                    </Text>
                  </Stack>
                </UnstyledButton>
              );
            })}
          </Group>
        </AppShell.Footer>
      ) : null}
    </AppShell>
  );
}
