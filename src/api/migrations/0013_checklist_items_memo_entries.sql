-- A task holds a checklist of items and a memo of entries, named alike in the database, the API, and the
-- page. items becomes checklist_items, rows and ids kept. The memo leaves its JSON column for a table of its
-- own, so an entry has an id: a write changes that entry alone, not the whole memo. Each line becomes an
-- entry in its order, stamped with the task's updated, the last time the memo could have changed.
ALTER TABLE items RENAME TO checklist_items;
DROP INDEX items_task;
CREATE INDEX checklist_items_task ON checklist_items (task_id, position);

CREATE TABLE memo_entries (
  id      INTEGER PRIMARY KEY,
  task_id INTEGER NOT NULL REFERENCES tasks (id),
  text    TEXT NOT NULL,
  created TEXT NOT NULL,
  updated TEXT NOT NULL
);
CREATE INDEX memo_entries_task ON memo_entries (task_id, id);

INSERT INTO memo_entries (task_id, text, created, updated)
  SELECT tasks.id, line.value, tasks.updated, tasks.updated
  FROM tasks, json_each(tasks.memo) AS line
  ORDER BY tasks.id, line.key;

ALTER TABLE tasks DROP COLUMN memo;
