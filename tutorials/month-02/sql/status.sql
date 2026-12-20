SELECT r.id, r.owner, r.mode, r.state, r.attempts, count(s.report_id) AS results
FROM reports r LEFT JOIN results s ON s.report_id=r.id
GROUP BY r.id ORDER BY r.created_at DESC LIMIT 12;
