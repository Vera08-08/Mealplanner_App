-- NOURISH initial schema: accounts, profiles, meal plan and grocery list.

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,          -- stored lower-case
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE profiles (
  user_id        INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  goal           TEXT NOT NULL CHECK (goal IN ('lose', 'muscle', 'healthy')),
  diet           TEXT NOT NULL CHECK (diet IN ('none', 'vegetarian', 'vegan', 'lowcarb')),
  meals_per_day  INTEGER NOT NULL CHECK (meals_per_day BETWEEN 1 AND 6),
  calorie_target INTEGER NOT NULL CHECK (calorie_target BETWEEN 800 AND 6000),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One row per filled slot. kind = 'recipe' uses recipe_id; 'custom' uses the
-- name and nutrition columns.
CREATE TABLE plan_entries (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day        DATE NOT NULL,
  meal       TEXT NOT NULL CHECK (meal IN ('breakfast', 'lunch', 'dinner', 'snack')),
  kind       TEXT NOT NULL CHECK (kind IN ('recipe', 'custom')),
  recipe_id  TEXT,
  name       TEXT,
  calories   INTEGER,
  protein    INTEGER,
  carbs      INTEGER,
  fat        INTEGER,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day, meal)
);

-- Ticked grocery items, per week (week_start = Monday).
CREATE TABLE grocery_ticks (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  item_id    TEXT NOT NULL,
  PRIMARY KEY (user_id, week_start, item_id)
);

-- Items the user added themselves. id is generated on the device so items
-- created offline keep their identity when synced.
CREATE TABLE grocery_items (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id         TEXT NOT NULL,
  week_start DATE NOT NULL,
  name       TEXT NOT NULL,
  quantity   TEXT NOT NULL DEFAULT '',
  category   TEXT NOT NULL CHECK (category IN ('Produce', 'Protein', 'Dairy', 'Grains', 'Pantry', 'Other')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);
