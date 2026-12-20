BEGIN;
CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY,
  owner text NOT NULL CHECK (owner IN ('A','B')),
  request_key uuid NOT NULL,
  verdict text NOT NULL CHECK (verdict IN ('pass','fail','unknown')),
  reason text NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 300),
  mode text NOT NULL CHECK (mode IN ('normal','once','always')),
  state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','running','retry','done','failed')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 3),
  lease_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(owner, request_key)
);
CREATE TABLE IF NOT EXISTS results (
  report_id uuid PRIMARY KEY REFERENCES reports(id),
  summary text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMIT;
