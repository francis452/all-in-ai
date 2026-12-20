CREATE TABLE IF NOT EXISTS cases (
  code text PRIMARY KEY,
  requirement text NOT NULL,
  evidence text NOT NULL,
  draft text NOT NULL CHECK (draft IN ('pass','fail','unknown'))
);

CREATE TABLE IF NOT EXISTS reviews (
  request_id uuid PRIMARY KEY,
  case_code text NOT NULL REFERENCES cases(code),
  verdict text NOT NULL CHECK (verdict IN ('pass','fail','unknown')),
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 1 AND 300),
  created_at timestamptz NOT NULL DEFAULT now()
);
