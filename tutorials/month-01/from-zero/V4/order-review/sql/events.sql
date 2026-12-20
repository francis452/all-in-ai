CREATE TABLE IF NOT EXISTS review_events (
  request_id uuid PRIMARY KEY REFERENCES reviews(request_id),
  action text NOT NULL CHECK (action = 'saved')
);
