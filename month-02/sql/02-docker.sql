-- 仅由 PostgreSQL 容器第一次初始化空卷时自动执行。
\getenv app_password M2_PG
CREATE ROLE review_labs LOGIN PASSWORD :'app_password';
GRANT CONNECT ON DATABASE reliability_lab TO review_labs;
GRANT USAGE ON SCHEMA public TO review_labs;
GRANT SELECT, INSERT, UPDATE ON TABLE reports, results TO review_labs;
