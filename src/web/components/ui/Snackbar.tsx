import { useEffect, useState } from "react";
import { Affix, Box, Button, Group, Paper, Progress, Stack, Text, Transition } from "@mantine/core";

/** 出しておく時間 */
const SHOW_MS = 6000;
/** 左の rail の幅。AppShell が決める */
const RAIL = "var(--app-shell-navbar-offset, 0rem)";

/**
 * 左下（rail の右隣）に少しの間だけ出す知らせ。題と補足、右に操作を 1 つ置き、下端の bar で残り時間を示す。
 * pointer か focus が載っている間は消えず、離れたら数え直す。
 * 中身が変わったら（id が変わったら）数え直す。message が null なら下へ引っ込める
 */
export const Snackbar = ({
  message,
  action,
  onAction,
  onClose,
}: {
  message: { id: number; title: string; detail: string } | null;
  /** 操作の名前。無ければ button を置かない */
  action?: string;
  onAction: () => void;
  onClose: () => void;
}) => {
  // 引っ込む間も中身が消えないよう、最後に見せたものを残す
  const [last, setLast] = useState({ message, action });
  if (message && (message !== last.message || action !== last.action)) setLast({ message, action });
  const [held, setHeld] = useState(false);
  const id = message?.id;
  useEffect(() => {
    if (id === undefined || held) return;
    const timer = setTimeout(onClose, SHOW_MS);
    return () => clearTimeout(timer);
  }, [id, held, onClose]);

  return (
    <Affix
      withinPortal={false}
      position={{ bottom: "1rem", left: `calc(${RAIL} + 1rem)` }}
      w={`min(24rem, calc(100vw - ${RAIL} - 2rem))`}
      role="status"
    >
      <Transition
        mounted={!!message}
        transition="slide-up"
        duration={240}
        // 載ったまま消えると離れた知らせが来ないので、ここで戻す
        onExited={() => setHeld(false)}
      >
        {(styles) => (
          <Paper
            withBorder
            shadow="md"
            radius="md"
            style={{ ...styles, overflow: "hidden" }}
            onMouseEnter={() => setHeld(true)}
            onMouseLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={() => setHeld(false)}
          >
            <Group gap="sm" wrap="nowrap" justify="space-between" pl="md" pr="xs" py="xs">
              <Stack gap={0} miw={0}>
                <Text span fw={600}>
                  {last.message?.title}
                </Text>
                <Text span size="sm" c="dimmed" truncate>
                  {last.message?.detail}
                </Text>
              </Stack>
              {last.action ? (
                <Button variant="subtle" flex="none" onClick={onAction}>
                  {last.action}
                </Button>
              ) : null}
            </Group>
            <Box aria-hidden>
              <Countdown key={`${last.message?.id}-${held}`} held={held} />
            </Box>
          </Paper>
        )}
      </Transition>
    </Affix>
  );
};

/** 満ちた状態から SHOW_MS かけて空になる bar。held の間は満ちたまま止まる */
const Countdown = ({ held }: { held: boolean }) => {
  const [left, setLeft] = useState(100);
  useEffect(() => {
    if (held) return;
    // 満ちた bar を一度描いてから減らし始める
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setLeft(0));
    });
    return () => cancelAnimationFrame(frame);
  }, [held]);
  return (
    <Progress.Root size={3} radius={0} transitionDuration={SHOW_MS}>
      <Progress.Section
        value={left}
        withAria={false}
        style={{ transitionTimingFunction: "linear" }}
      />
    </Progress.Root>
  );
};
