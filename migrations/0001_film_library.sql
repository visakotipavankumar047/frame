CREATE TABLE IF NOT EXISTS film_library (
  user_id TEXT NOT NULL,
  film_id INTEGER NOT NULL CHECK (film_id > 0),
  saved INTEGER NOT NULL DEFAULT 0 CHECK (saved IN (0, 1)),
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  opinion TEXT NOT NULL DEFAULT '' CHECK (length(opinion) <= 1000),
  PRIMARY KEY (user_id, film_id)
);
