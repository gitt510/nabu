import { createContext, type ReactNode, use } from "react";
import { Box, Breadcrumbs, Group, Text, Title } from "@mantine/core";

import { ChevronRightIcon } from "./icons";

/** content header の高さ。画面の枠の rail も logo の欄をこの高さにして、下の区切りの線を揃える */
export const FRAME_HEADER_HEIGHT = 56;

/** page をまたぐ操作（theme の切り替えなど）。画面の枠が渡し、どの page でも content header の右端に出る */
const Actions = createContext<ReactNode>(null);
export const FrameActions = Actions.Provider;

/**
 * page の外枠：上の content header と、その下で scroll する本文。content header は左に page の居場所をパンくずで、
 * 右端に aside（その page の主な操作）と page をまたぐ操作を置き、本文を scroll しても動かない。パンくずの最後がその page の題（h1）になる
 */
export const Frame = ({
  crumbs,
  aside,
  children,
}: {
  crumbs: string[];
  aside?: ReactNode;
  children: ReactNode;
}) => {
  const actions = use(Actions);
  return (
    <Box h="100%" display="flex" style={{ flexDirection: "column" }}>
      <Group
        component="header"
        h={FRAME_HEADER_HEIGHT}
        px={{ base: "md", sm: "xl" }}
        flex="none"
        justify="space-between"
        wrap="nowrap"
        style={{ borderBottom: "1px solid var(--mantine-color-default-border)" }}
      >
        <Breadcrumbs
          component="nav"
          aria-label="Breadcrumb"
          separator={<ChevronRightIcon size={14} stroke={1.75} />}
          separatorMargin={6}
          c="dimmed"
        >
          {crumbs.map((c, i) =>
            i === crumbs.length - 1 ? (
              <Title key={c} order={1} size="sm" fw={600} c="var(--mantine-color-text)">
                {c}
              </Title>
            ) : (
              <Text key={c} size="sm">
                {c}
              </Text>
            ),
          )}
        </Breadcrumbs>
        <Group gap="md" wrap="nowrap">
          {aside}
          <Group gap={4} wrap="nowrap">
            {actions}
          </Group>
        </Group>
      </Group>
      <Box flex={1} mih={0} style={{ overflowY: "auto" }}>
        {children}
      </Box>
    </Box>
  );
};
