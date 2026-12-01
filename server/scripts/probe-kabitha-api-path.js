/* Simulate full update() transaction path used by Cloud Run. */
const repository = require('../db/dailyWork.repository');
const source = require('../db/dailyWork.source');

async function main() {
  const id = '746f99f1-2936-469f-a198-fb9c431e9b66';
  const before = await source.find(id);
  const marker = `api-path-${Date.now()}`;
  const input = {
    ...before,
    updateDate: before.currentDate,
    hours: 1,
    minutes: 30,
    activities: [{ description: marker, hours: 0, minutes: 20 }],
    createdById: before.createdById || before.employeeId,
  };

  console.log('view?', await repository.updatesAreView());

  try {
    await repository.withTransaction(async (client) => {
      await repository.saveLog(client, id, input);
      await repository.syncTimeEntry(client, id, input);
      await repository.replaceActivities(client, id, input, input.activities);
    });
    console.log('transaction_ok');
  } catch (error) {
    console.log('transaction_failed', error.message, error.code);
  }

  const after = await source.find(id);
  console.log('after_activities', after.activities);
  console.log('has_marker', (after.activities || []).some((item) => item.description === marker));

  // restore
  await repository.withTransaction(async (client) => {
    await repository.saveLog(client, id, {
      ...before,
      updateDate: before.currentDate,
      activities: [],
    });
    try {
      await repository.syncTimeEntry(client, id, {
        ...before,
        updateDate: before.currentDate,
        hours: 0,
        minutes: 0,
        createdById: before.createdById || before.employeeId,
      });
    } catch (error) {
      console.log('restore_sync_failed', error.message);
    }
  });
  const restored = await source.find(id);
  console.log('restored_activities', restored.activities);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
