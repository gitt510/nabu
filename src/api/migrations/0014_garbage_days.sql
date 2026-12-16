-- A garbage day is one day the ward collects one kind of garbage, as a date in Asia/Tokyo. The rows come from
-- the ward's calendar, a year at a time, straight into the production database: the repo is public, so it
-- never holds the days, which would name the area.
CREATE TABLE garbage_days (
  date TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('burnable', 'non_burnable', 'recyclable', 'pet_bottle')),
  PRIMARY KEY (date, kind)
);
