-- A task carries a desc, free text under its title, in place of its memo, and keeps its URLs in one list,
-- links. Each task's memo entries join into its desc, one line each in the order added; the memo table
-- goes. A task waiting on someone says so in the first line of its desc. Its tickets and prs join its
-- links, tickets first, each URL once. The area, waiting, tickets, and prs columns go; every write before
-- this one keeps their values in events.
ALTER TABLE tasks ADD COLUMN "desc" TEXT NOT NULL DEFAULT '';

UPDATE tasks SET "desc" = coalesce(
  (SELECT group_concat(text, char(10)) FROM (SELECT text FROM memo_entries WHERE task_id = tasks.id ORDER BY id)),
  ''
);

UPDATE tasks SET "desc" = '待ち: ' || waiting || IIF("desc" = '', '', char(10) || "desc")
  WHERE waiting IS NOT NULL;

UPDATE tasks SET links = (
  SELECT json_group_array(value) FROM (
    SELECT value FROM (
      SELECT value, 0 AS list, key FROM json_each(tasks.tickets)
      UNION ALL SELECT value, 1, key FROM json_each(tasks.prs)
      UNION ALL SELECT value, 2, key FROM json_each(tasks.links)
    )
    GROUP BY value ORDER BY min(list * 1000000 + key)
  )
);

DROP INDEX memo_entries_task;
DROP TABLE memo_entries;

ALTER TABLE tasks DROP COLUMN area;
ALTER TABLE tasks DROP COLUMN waiting;
ALTER TABLE tasks DROP COLUMN tickets;
ALTER TABLE tasks DROP COLUMN prs;
