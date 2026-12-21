import type { ReactNode } from "react";
import { Collapse, Group, Stack, Text, UnstyledButton } from "@mantine/core";

import { ChevronDownIcon, ChevronRightIcon } from "./icons";

/** 題を押して開け閉めする 1 段。hint は題の右に薄く添える、畳んだままでも分かる中身の要約（件数など） */
export const Fold = ({
  title,
  hint,
  opened,
  onToggle,
  children,
}: {
  title: string;
  hint?: string;
  opened: boolean;
  onToggle: () => void;
  children: ReactNode;
}) => (
  <Stack gap="xs">
    <UnstyledButton onClick={onToggle} aria-expanded={opened} px="sm" py={6}>
      <Group gap="xs" wrap="nowrap" c="dimmed">
        {opened ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}
        <Text span size="sm">
          {title}
        </Text>
        {hint ? (
          <Text span size="xs">
            {hint}
          </Text>
        ) : null}
      </Group>
    </UnstyledButton>
    <Collapse expanded={opened}>{children}</Collapse>
  </Stack>
);
