import { useState } from "react";

import type { MemoEntry } from "../../api/schema";
import { addMemoEntry, deleteMemoEntry, memoPath, patchMemoEntry } from "../api";
import { useTaskList } from "../hooks/useTaskList";
import {
  AddLine,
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
 * task の Memo：やったこと、思ったことの entry を並べる。Checklist と同じ形で、足すのは下の欄から、
 * entry は文字を押してその場で直し（Enter か欄の外で保存、Esc でやめる。空にして保存すると消える）、ゴミ箱で消す。
 * どれも先に画面を変えてから書き込む
 */
export function Memo({ taskId }: { taskId: number }) {
  const { rows: entries, error, write } = useTaskList<MemoEntry>(memoPath(taskId));
  const [text, setText] = useState("");
  // 直している entry は 1 つだけ
  const [editing, setEditing] = useState<{ id: number; text: string } | null>(null);

  const set = (id: number, text: string) => (xs: MemoEntry[]) =>
    xs.map((x) => (x.id === id ? { ...x, text } : x));
  const drop = (id: number) => (xs: MemoEntry[]) => xs.filter((x) => x.id !== id);

  // 足した entry は、読み直すまで仮の id（負の数）で見せる。欄はすぐ空け、断られたら書いたものを戻す
  const add = async () => {
    const line = text.trim();
    if (!line) return;
    setText("");
    const draft: MemoEntry = {
      id: -Date.now(),
      task_id: taskId,
      text: line,
      created: "",
      updated: "",
    };
    if (
      !(await write(
        (xs) => [...xs, draft],
        () => addMemoEntry(taskId, line),
      ))
    )
      setText(line);
  };
  // 空にすると entry を消し、変えなかったときは何も送らずにやめる
  const edit = async (e: MemoEntry) => {
    if (!editing) return;
    const next = editing.text.trim();
    setEditing(null);
    if (next === e.text) return;
    await (next
      ? write(set(e.id, next), () => patchMemoEntry(e.id, { text: next }))
      : write(drop(e.id), () => deleteMemoEntry(e.id)));
  };

  const row = (e: MemoEntry) => (
    <Group key={e.id} gap="xs" wrap="nowrap">
      {editing?.id === e.id ? (
        <Form onSubmit={() => void edit(e)}>
          <LineInput
            label="Edit entry"
            value={editing.text}
            onChange={(t) => setEditing({ id: e.id, text: t })}
            onEscape={() => setEditing(null)}
            onBlur={() => void edit(e)}
            autoFocus
          />
        </Form>
      ) : (
        <TextButton label={`Edit ${e.text}`} onClick={() => setEditing({ id: e.id, text: e.text })}>
          {e.text}
        </TextButton>
      )}
      <IconButton
        label="Delete"
        icon={TrashIcon}
        onClick={() => void write(drop(e.id), () => deleteMemoEntry(e.id))}
      />
    </Group>
  );

  return (
    <Passage title="Memo">
      <Stack gap="xs">
        {entries?.map(row)}
        <AddLine
          label="New entry"
          placeholder="Add an entry…"
          value={text}
          onChange={setText}
          onSubmit={() => void add()}
        />
        <ErrorText>{error}</ErrorText>
      </Stack>
    </Passage>
  );
}
