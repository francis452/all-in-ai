-- D09 个人演示库。仅含虚构资料。在独立练习环境执行，保留已创建的工单。
BEGIN;
CREATE SCHEMA IF NOT EXISTS solar;
CREATE TABLE IF NOT EXISTS solar.devices (
  id text PRIMARY KEY, site text NOT NULL, model text NOT NULL, manual_version text NOT NULL
);
CREATE TABLE IF NOT EXISTS solar.alarms (
  id integer PRIMARY KEY, device_id text NOT NULL REFERENCES solar.devices(id),
  occurred_at timestamptz NOT NULL, code text NOT NULL, status text NOT NULL
);
CREATE TABLE IF NOT EXISTS solar.orders (
  id text PRIMARY KEY, alarm_id integer NOT NULL UNIQUE REFERENCES solar.alarms(id),
  created_at timestamptz NOT NULL DEFAULT now(), status text NOT NULL
);
INSERT INTO solar.devices VALUES
  ('INV-001','A','PV-A','v2'),
  ('INV-002','A','PV-A','v2'),
  ('INV-003','B','PV-B','v2')
ON CONFLICT (id) DO NOTHING;
INSERT INTO solar.alarms VALUES
  (701,'INV-001','2027-01-09 10:00+08','E17','待复核'),
  (702,'INV-003','2027-01-09 10:05+08','E17','待复核')
ON CONFLICT (id) DO NOTHING;
COMMIT;
