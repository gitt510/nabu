import { useState } from "react";

import type { TaskView } from "../api";
import { CancelDialog } from "./CancelDialog";
import { TitleDialog } from "./TitleDialog";
import {
  ArrowBackUpIcon,
  CircleCheckIcon,
  CircleXIcon,
  Group,
  MoreMenu,
  PencilIcon,
  useHotkeys,
} from "./ui";

/**
 * 開いている task の行の右端に置く三点の menu。題を直す・完了・やめる（閉じた task は開き直す）。
 * 開いている行にだけ置くので、key（e・c）はその task に効く
 */
export function TaskMenu({
  task,
  onCheck,
  onChanged,
}: {
  task: TaskView;
  onCheck: (done: boolean) => void;
  onChanged: () => void;
}) {
  const [titling, setTitling] = useState(false);
  const [canceling, setCanceling] = useState(false);

  useHotkeys([
    ["e", () => setTitling(true)],
    ["c", () => task.status === "todo" && setCanceling(true)],
  ]);

  return (
    <Group gap="xs" wrap="nowrap" justify="flex-end">
      <MoreMenu
        label="Task actions"
        items={[
          { label: "Edit title…", icon: PencilIcon, hotkey: "e", onClick: () => setTitling(true) },
          ...(task.status === "todo"
            ? [
                { label: "Mark done", icon: CircleCheckIcon, onClick: () => onCheck(true) },
                {
                  label: "Cancel…",
                  icon: CircleXIcon,
                  hotkey: "c",
                  onClick: () => setCanceling(true),
                },
              ]
            : [{ label: "Reopen", icon: ArrowBackUpIcon, onClick: () => onCheck(false) }]),
        ]}
      />
      {/* 開くたびに今の題から始める */}
      {titling ? (
        <TitleDialog
          id={task.id}
          title={task.title}
          opened
          onClose={() => setTitling(false)}
          onSaved={onChanged}
        />
      ) : null}
      <CancelDialog
        id={task.id}
        opened={canceling}
        onClose={() => setCanceling(false)}
        onCanceled={onChanged}
      />
    </Group>
  );
}
