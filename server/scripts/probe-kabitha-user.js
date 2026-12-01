const { query } = require('../db');

async function main() {
  const result = await query(
    `SELECT name, user_key, pms_app.app_uuid('user', user_key) AS id
     FROM public.users WHERE name ILIKE '%Kabitha%'`,
  );
  console.log(result.rows);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
