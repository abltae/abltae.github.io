-- Finished games of the motornet guessing game (src/app/(site)/blog/motornet).
CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  finished_at TEXT NOT NULL,
  player TEXT NOT NULL,          -- random id kept in the player's browser, so repeat games can be told apart
  score INTEGER NOT NULL,        -- right answers
  seconds REAL NOT NULL,
  device TEXT NOT NULL,          -- mouse or touch
  width INTEGER NOT NULL,        -- browser width in px
  kind TEXT NOT NULL DEFAULT 'four',    -- game; the surveys before it are three or four, for their number of answers
  rounds INTEGER NOT NULL DEFAULT 10,
  points INTEGER,                -- only games have points and a longest streak
  streak INTEGER,
  network TEXT,                  -- a keyed code of the IP address, to recognise the same connection; never the address
  browser TEXT,                  -- the kind of browser, e.g. Chrome on macOS
  country TEXT                   -- two letters, from Cloudflare
);
CREATE TABLE IF NOT EXISTS guesses (
  game_id TEXT NOT NULL REFERENCES games(id),
  n INTEGER NOT NULL,            -- 1 to 10
  round INTEGER NOT NULL,        -- public/motornet/<round>.json
  a TEXT NOT NULL,               -- real, new (new version, no limits) or v7 (V7 + critics, no limits)
  b TEXT NOT NULL,
  guess TEXT NOT NULL,           -- a or b; in the surveys also both or neither, or real, one or ai
  correct INTEGER NOT NULL,
  seconds REAL NOT NULL,         -- from the first play to the answer
  plays INTEGER NOT NULL,
  speeds TEXT NOT NULL,          -- every speed used, e.g. "1 0.25"
  paths INTEGER NOT NULL,        -- 1 if paths were shown
  overlay INTEGER NOT NULL,      -- 1 if the cursors were overlaid
  PRIMARY KEY (game_id, n)
);
