import { useState } from "react";

import type { ChecklistItem as Item } from "../../api/schema";
import { addChecklistItem, checklistPath, deleteChecklistItem, patchChecklistItem } from "../api";
import { useTaskList } from "../hooks/useTaskList";
import {
  AddLine,
  Caption,
  CheckMark,
  ErrorText,
  Form,
  Group,
  IconButton,
  LineInput,
  Passage,
  Stack,
  TextButton,
  TrashIcon,
} from "./ui";

/**
 * task の Checklist：手順の item を並べ、ここで付け外しする。足すのは下の欄から、行は文字を押してその場で直し（Enter か欄の外で保存、Esc でやめる。空にして保存すると消える）、ゴミ箱で消す。
 * 行を全部付けても task の status は変えない
 */
export function Checklist({ taskId }: { taskId: number }) {
  const { rows: items, error, write } = useTaskList<Item>(checklistPath(taskId));
  const [text, setText] = useState("");
  // 直している行は 1 つだけ
  const [editing, setEditing] = useState<{ id: number; text: string } | null>(null);

  // 足した行は、読み直すまで仮の id（負の数）で見せる。欄はすぐ空け、断られたら書いたものを戻す
  const add = async () => {
    const line = text.trim();
    if (!line) return;
    setText("");
    const draft: Item = {
      id: -Date.now(),
      task_id: taskId,
      position: Infinity,
      text: line,
      done: false,
      created: "",
      updated: "",
    };
    if (
      !(await write(
        (xs) => [...xs, draft],
        () => addChecklistItem(taskId, line),
      ))
    )
      setText(line);
  };
  const set = (id: number, fields: Partial<Item>) => (xs: Item[]) =>
    xs.map((x) => (x.id === id ? { ...x, ...fields } : x));
  const drop = (id: number) => (xs: Item[]) => xs.filter((x) => x.id !== id);
  // 空にすると行を消し、変えなかったときは何も送らずにやめる
  const rename = async (i: Item) => {
    if (!editing) return;
    const next = editing.text.trim();
    setEditing(null);
    if (next === i.text) return;
    await (next
      ? write(set(i.id, { text: next }), () => patchChecklistItem(i.id, { text: next }))
      : write(drop(i.id), () => deleteChecklistItem(i.id)));
  };

  const row = (i: Item) => (
    <Group key={i.id} gap="sm" wrap="nowrap">
      <CheckMark
        label={i.text}
        checked={i.done}
        onChange={(v) =>
          void write(set(i.id, { done: v }), () => patchChecklistItem(i.id, { done: v }))
        }
      />
      {editing?.id === i.id ? (
        <Form onSubmit={() => void rename(i)}>
          <LineInput
            label="Rename"
            value={editing.text}
            onChange={(t) => setEditing({ id: i.id, text: t })}
            onEscape={() => setEditing(null)}
            onBlur={() => void rename(i)}
            autoFocus
          />
        </Form>
      ) : (
        <TextButton
          label={`Rename ${i.text}`}
          onClick={() => setEditing({ id: i.id, text: i.text })}
        >
          {i.text}
        </TextButton>
      )}
      <IconButton
        label="Delete"
        icon={TrashIcon}
        onClick={() => void write(drop(i.id), () => deleteChecklistItem(i.id))}
      />
    </Group>
  );

  const adder = (
    <AddLine
      label="New step"
      placeholder="Add a step…"
      value={text}
      onChange={setText}
      onSubmit={() => void add()}
    />
  );

  return (
    <Passage
      title="Checklist"
      aside={
        items?.length ? (
          <Caption mono>
            {items.filter((i) => i.done).length} / {items.length}
          </Caption>
        ) : null
      }
    >
      <Stack gap="xs">
        {items?.map(row)}
        {adder}
        <ErrorText>{error}</ErrorText>
      </Stack>
    </Passage>
  );
}
