const pool = require('../db/pool');

async function main() {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
  console.log('today', today);

  const users = await pool.query(`
    SELECT user_key, name, email
    FROM public.users
    WHERE lower(name) LIKE '%kabitha%' OR lower(email) LIKE '%kabitha%'
    ORDER BY name
  `);
  console.log('users', users.rows.map((row) => ({ name: row.name, key: row.user_key })));

  const rows = await pool.query(`
    SELECT id, user_id, user_name, work_date, period, task_title,
           left(COALESCE(work_completed, ''), 120) AS work_completed,
           pm_comments, updated_at
    FROM public.daily_updates
    WHERE left(work_date::text, 10) = $1
      AND (
        lower(COALESCE(user_name, '')) LIKE '%kabitha%'
        OR user_id IN (SELECT user_key FROM public.users WHERE lower(name) LIKE '%kabitha%' OR lower(email) LIKE '%kabitha%')
      )
    ORDER BY updated_at DESC NULLS LAST, id DESC
  `, [today]);

  console.log('rows', rows.rows.length);
  for (const row of rows.rows) {
    const comments = row.pm_comments && typeof row.pm_comments === 'object' ? row.pm_comments : {};
    console.log({
      id: row.id,
      period: row.period,
      title: row.task_title,
      work: row.work_completed,
      activities: comments.activities || null,
      commentKeys: Object.keys(comments),
      updatedAt: row.updated_at,
    });
  }

  // Also show any today rows with activities for anyone
  const withActs = await pool.query(`
    SELECT id, user_name, period, task_title, pm_comments->'activities' AS activities
    FROM public.daily_updates
    WHERE left(work_date::text, 10) = $1
      AND jsonb_typeof(COALESCE(pm_comments->'activities', 'null'::jsonb)) = 'array'
      AND jsonb_array_length(pm_comments->'activities') > 0
    ORDER BY updated_at DESC
    LIMIT 10
  `, [today]);
  console.log('today_with_activities', withActs.rows.length, withActs.rows);

  await pool.end();
}

main().catch(async (error) => {
  console.error(error.message);
  try { await pool.end(); } catch { /* closed */ }
  process.exitCode = 1;
});
