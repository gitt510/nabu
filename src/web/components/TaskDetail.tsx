import { useState } from "react";

import type { Task } from "../../api/schema";
import { type TaskView, patch } from "../api";
import { addDays, dayOf, fmt, ticket, timeOf, todayKey } from "../time";
import { Checklist } from "./Checklist";
import { linkIcon } from "./linkIcon";
import { STATUS_LABEL } from "./states";
import {
  AddLine,
  Caption,
  DatePickerButton,
  ErrorText,
  Group,
  LinesInput,
  PlusIcon,
  Prose,
  Passage,
  Stack,
  Tag,
} from "./ui";

/**
 * 一覧の行の下に開いた task。題は行が見せるので、ここはその場で書き直せて欄を離れると保つ Desc から始める。
 * やめた task なら Why canceled を枠なしの文章で、そのあとに付け外しできる Checklist を置く。
 * 一番下は Google Tasks に倣った札の行で、予定と link をここで付け外しする。予定がなければ Today・Tomorrow・暦の札を、
 * あれば予定日の札だけを置く。link は何を指すかの icon つきで、× で外せ、＋Link で足す。
 * 作った日と直した日は表の列が、操作の menu は行の右端（TaskMenu）が受け持つ
 */
export function TaskDetail({ task, onChanged }: { task: TaskView; onChanged: () => void }) {
  const [error, setError] = useState<string>();
  const [desc, setDesc] = useState(task.desc);
  // adding は足そうとしている link の URL。null なら欄を閉じている
  const [adding, setAdding] = useState<string | null>(null);
  const save = async (fields: Partial<Task>) => {
    const problem = await patch(task.id, fields);
    setError(problem);
    if (!problem) onChanged();
    return problem;
  };

  // 時刻のある予定は、時刻を残して日だけを移す
  const schedule = (day: string | null) => {
    const time = task.scheduled && timeOf(task.scheduled);
    void save({ scheduled: day && time ? `${day}T${time}:00+09:00` : day });
  };

  const addLink = async () => {
    const url = adding?.trim() ?? "";
    if (url && !task.links.includes(url) && (await save({ links: [...task.links, url] }))) return;
    setAdding(null);
  };

  const bar = (
    <Stack gap={4}>
      <Group gap={6}>
        {task.status === "todo" ? null : <Caption>{STATUS_LABEL[task.status]}</Caption>}
        {task.scheduled ? null : (
          <>
            <Tag onClick={() => schedule(todayKey())}>Today</Tag>
            <Tag onClick={() => schedule(addDays(todayKey(), 1))}>Tomorrow</Tag>
          </>
        )}
        <DatePickerButton
          label={task.scheduled ? fmt(task.scheduled) : "Date"}
          value={task.scheduled ? dayOf(task.scheduled) : null}
          today={todayKey()}
          onSelect={schedule}
        />
        {task.links.map((u) => (
          <Tag
            key={u}
            icon={linkIcon(u)}
            href={u}
            removeLabel={`Remove ${ticket(u)}`}
            onRemove={() => void save({ links: task.links.filter((l) => l !== u) })}
          >
            {ticket(u)}
          </Tag>
        ))}
        {adding === null ? (
          <Tag icon={PlusIcon} onClick={() => setAdding("")}>
            Link
          </Tag>
        ) : null}
      </Group>
      {adding === null ? null : (
        <AddLine
          label="Link"
          placeholder="https://"
          value={adding}
          onChange={setAdding}
          onSubmit={() => void addLink()}
          onEscape={() => {
            setAdding(null);
            setError(undefined);
          }}
          onBlur={() => {
            if (!adding.trim()) setAdding(null);
          }}
          autoFocus
        />
      )}
      <ErrorText>{error}</ErrorText>
    </Stack>
  );

  return (
    <Stack gap="md">
      <Passage title="Desc">
        <LinesInput
          label="Desc"
          hideLabel
          placeholder="Add details"
          value={desc}
          onChange={setDesc}
          onBlur={() => {
            if (desc !== task.desc) void save({ desc });
          }}
        />
      </Passage>
      {task.whyCanceled ? (
        <Passage title="Why canceled">
          <Prose html={task.whyCanceled} />
        </Passage>
      ) : null}
      <Checklist key={`checklist-${task.id}`} taskId={task.id} />
      {bar}
    </Stack>
  );
}
