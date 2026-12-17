import type { ReactNode } from "react";
import { Box, Paper, Stack, Text, UnstyledButton } from "@mantine/core";

/**
 * 押すと開く 1 枚の card。上に補足（どこから来たか、いつか）、題、2 行までの要約を置き、
 * 開くと要約の代わりに children（中身）を出す
 */
export const EntryCard = ({
  meta,
  title,
  summary,
  opened,
  onToggle,
  children,
}: {
  meta: string;
  title: string;
  summary: string;
  opened: boolean;
  onToggle: () => void;
  children: ReactNode;
}) => (
  <Paper withBorder radius="md">
    <UnstyledButton w="100%" p="md" onClick={onToggle} aria-expanded={opened}>
      <Stack gap={4}>
        <Text size="sm" c="dimmed">
          {meta}
        </Text>
        <Text fw={700}>{title}</Text>
        {opened || !summary ? null : (
          <Text size="sm" c="dimmed" lineClamp={2}>
            {summary}
          </Text>
        )}
      </Stack>
    </UnstyledButton>
    {opened ? (
      <Box px="md" pb="md">
        {children}
      </Box>
    ) : null}
  </Paper>
);
