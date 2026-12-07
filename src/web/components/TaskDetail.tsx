import { useState } from "react";

import type { Task } from "../../api/schema";
import { type TaskView, patch } from "../api";
import { dayOf, fmt, ticket, timeOf, todayKey } from "../time";
import { Checklist } from "./Checklist";
import { Memo } from "./Memo";
import { STATUS_LABEL } from "./states";
import {
  Caption,
  DatePickerButton,
  ErrorText,
  ExternalLink,
  FolderIcon,
  GitPullRequestIcon,
  Group,
  HourglassIcon,
  type IconComponent,
  LinkIcon,
  Prose,
  Passage,
  Stack,
  TagIcon,
  TicketIcon,
} from "./ui";

/**
 * 一覧の行の下に開いた task。題は行が見せるので、ここは見出しのない meta の 1 行から始める：
 * 予定日の札と、area・project・waiting・link を icon つきで。作った日と直した日は表の列が見せる。
 * 操作の menu は行の右端に置く（TaskMenu）。
 * やめた task なら Why canceled を枠なしの文章で、そのあとに付け外しできる Checklist と、その場で書き足せる Memo を
 */
export function TaskDetail({ task, onChanged }: { task: TaskView; onChanged: () => void }) {
  const [error, setError] = useState<string>();
  const save = async (fields: Partial<Task>) => {
    const problem = await patch(task.id, fields);
    setError(problem);
    if (!problem) onChanged();
  };

  // 時刻のある予定は、時刻を残して日だけを移す
  const schedule = (day: string | null) => {
    const time = task.scheduled && timeOf(task.scheduled);
    save({ scheduled: day && time ? `${day}T${time}:00+09:00` : day });
  };

  const links = (urls: string[], icon: IconComponent) =>
    urls.map((u) => (
      <ExternalLink key={u} href={u} icon={icon}>
        {ticket(u)}
      </ExternalLink>
    ));

  const meta = (
    <Stack gap={4}>
      <Group gap="md">
        {task.status === "todo" ? null : <Caption>{STATUS_LABEL[task.status]}</Caption>}
        <DatePickerButton
          label={task.scheduled ? fmt(task.scheduled) : "Schedule"}
          value={task.scheduled ? dayOf(task.scheduled) : null}
          today={todayKey()}
          onSelect={schedule}
        />
        <Caption icon={TagIcon}>{task.area}</Caption>
        {task.project ? <Caption icon={FolderIcon}>{task.project}</Caption> : null}
        {task.waiting ? <Caption icon={HourglassIcon}>{task.waiting}</Caption> : null}
        {links(task.tickets, TicketIcon)}
        {links(task.prs, GitPullRequestIcon)}
        {links(task.links, LinkIcon)}
      </Group>
      <ErrorText>{error}</ErrorText>
    </Stack>
  );

  return (
    <Stack gap="md">
      {meta}
      {task.whyCanceled ? (
        <Passage title="Why canceled">
          <Prose html={task.whyCanceled} />
        </Passage>
      ) : null}
      <Checklist key={`checklist-${task.id}`} taskId={task.id} />
      <Memo
        key={task.id}
        lines={task.memo}
        onSave={async (memo) => {
          const problem = await patch(task.id, { memo });
          if (!problem) onChanged();
          return problem;
        }}
      />
    </Stack>
  );
}
