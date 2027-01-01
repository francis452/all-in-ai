-- 虚构数据。run.mjs 在每次启动时创建独立的内存库并执行本文件。
SET TIME ZONE 'Asia/Shanghai';

CREATE TABLE devices (
  id text PRIMARY KEY,
  site text NOT NULL,
  model text NOT NULL
);

CREATE TABLE alarms (
  id integer PRIMARY KEY,
  device_id text NOT NULL REFERENCES devices(id),
  occurred_at timestamptz NOT NULL,
  code text NOT NULL,
  severity integer NOT NULL CHECK (severity BETWEEN 1 AND 3),
  status text NOT NULL DEFAULT '待复核' CHECK (status IN ('待复核', '已复核')),
  note text
);

CREATE TABLE orders (
  id text PRIMARY KEY,
  alarm_id integer NOT NULL UNIQUE REFERENCES alarms(id),
  status text NOT NULL DEFAULT '新建'
);

INSERT INTO devices (id, site, model) VALUES
  ('INV-001', 'A', 'PV-A'),
  ('INV-002', 'A', 'PV-A'),
  ('INV-003', 'B', 'PV-B'),
  ('INV-004', 'C', 'PV-C');

INSERT INTO alarms (id, device_id, occurred_at, code, severity, status, note) VALUES
  (701, 'INV-001', '2027-01-09 10:00+08',       'E17', 3, '待复核', NULL),
  (702, 'INV-003', '2027-01-09 10:05+08',       'E17', 2, '待复核', '已派单'),
  (703, 'INV-001', '2027-01-09 09:00+08',       'E03', 1, '已复核', '误报'),
  (704, 'INV-002', '2027-01-09 11:00+08',       'E17', 2, '待复核', NULL),
  (705, 'INV-001', '2027-01-09 11:00+08',       'E08', 3, '待复核', '再次出现'),
  (706, 'INV-003', '2027-01-09 23:59:59.500+08','E03', 1, '已复核', NULL),
  (707, 'INV-002', '2027-01-10 00:00+08',       'E08', 2, '待复核', NULL),
  (708, 'INV-003', '2027-01-08 23:59+08',       'E17', 2, '待复核', NULL);

INSERT INTO orders (id, alarm_id, status) VALUES
  ('W702', 702, '新建'),
  ('W703', 703, '已完成'),
  ('W707', 707, '新建');
