const { query } = require('../db');

async function main() {
  const result = await query(
    `SELECT id, period, task_title, work_completed, pm_comments
     FROM public.daily_updates
     WHERE user_name ILIKE '%Kabitha%'
       AND left(work_date::text, 10) = '2026-12-01'
     ORDER BY id DESC`,
  );
  for (const row of result.rows) {
    console.log(JSON.stringify({
      id: row.id,
      period: row.period,
      title: row.task_title,
      work: row.work_completed,
      comments: row.pm_comments,
    }, null, 2));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
