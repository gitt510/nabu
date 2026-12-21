-- A task no longer names the project it ships into: the column goes, with the values old tasks held in it.
-- Every write before this one keeps those values in events.
ALTER TABLE tasks DROP COLUMN project;
