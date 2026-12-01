const pool = require('../db/pool');
const source = require('../db/dailyWork.source');

async function main() {
  const result = await pool.query(`
    SELECT pms_app.app_uuid('work-update', id::text) AS uuid, id, work_completed, task_title, pm_comments
    FROM public.daily_updates WHERE id IN (330, 331)
  `);
  for (const row of result.rows) {
    const mapped = await source.find(row.uuid);
    console.log(JSON.stringify({
      publicId: row.id,
      uuid: row.uuid,
      title: mapped?.workTitle?.slice(0, 80),
      description: mapped?.description?.slice(0, 80),
      activities: mapped?.activities,
      rawActivities: row.pm_comments?.activities || null,
    }, null, 2));
  }
  await pool.end();
}

main().catch(async (error) => {
  console.error(error);
  try { await pool.end(); } catch { /* closed */ }
  process.exitCode = 1;
});
