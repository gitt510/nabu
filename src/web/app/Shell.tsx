import type { ReactNode } from "react";
import { ActionIcon, AppShell, Box, Center, Stack, Tooltip, UnstyledButton } from "@mantine/core";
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
 * 画面の枠：page の切り替えと本文。page の切り替えは、画面の幅によらず左の rail（上端に logo）に置く。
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
      // breakpoint より狭いと Mantine は navbar を画面いっぱいに広げるので、0 にしていつも rail の幅に保つ
      navbar={{ width: 64, breakpoint: 0 }}
    >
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
      <AppShell.Main h="100dvh">
        <FrameActions value={<>{shown}</>}>{children}</FrameActions>
      </AppShell.Main>
    </AppShell>
  );
}
