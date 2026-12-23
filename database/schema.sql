CREATE TABLE IF NOT EXISTS public.driftwing_scores (
  difficulty smallint NOT NULL CHECK (difficulty IN (1,2)),
  mission smallint NOT NULL CHECK (mission BETWEEN 0 AND 23),
  pilot text NOT NULL CHECK (length(pilot) = 16),
  ticks integer NOT NULL CHECK (ticks BETWEEN 600 AND 14400),
  drone smallint NOT NULL CHECK (drone BETWEEN 0 AND 3),
  replay text NOT NULL UNIQUE,
  PRIMARY KEY (difficulty, mission, pilot)
);
CREATE INDEX IF NOT EXISTS driftwing_fastest
  ON public.driftwing_scores (difficulty, mission, ticks, pilot);

CREATE TABLE IF NOT EXISTS public.driftwing_profiles (
  pilot text PRIMARY KEY CHECK (length(pilot) = 16),
  display_name text NOT NULL CHECK (length(display_name) BETWEEN 1 AND 24),
  avatar smallint NOT NULL CHECK (avatar BETWEEN 0 AND 5)
);
