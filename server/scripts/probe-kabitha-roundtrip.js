/* Verify activities persist on Aiven view path for Kabitha's today rows. */
const source = require('../db/dailyWork.source');
const { withTransaction } = require('../db/dailyWork.repository');

async function main() {
  const id = process.argv[2] || '746f99f1-2936-469f-a198-fb9c431e9b66'; // 331
  const before = await source.find(id);
  if (!before) {
    console.log('missing', id);
    process.exit(1);
  }
  console.log('before', {
    id: before.id,
    title: before.workTitle?.slice(0, 60),
    activities: before.activities,
    hours: before.hours,
    minutes: before.minutes,
  });

  const marker = `probe-sub-${Date.now()}`;
  const next = {
    ...before,
    updateDate: before.currentDate,
    activities: [
      ...(before.activities || []),
      { description: marker, hours: 0, minutes: 15 },
    ],
  };

  await withTransaction(async (client) => {
    await source.save(client, id, next);
  });

  const after = await source.find(id);
  console.log('after', {
    id: after.id,
    activities: after.activities,
    hasMarker: (after.activities || []).some((item) => item.description === marker),
  });

  // Restore original activities (empty for Kabitha today)
  await withTransaction(async (client) => {
    await source.save(client, id, {
      ...before,
      updateDate: before.currentDate,
      activities: before.activities || [],
    });
  });
  const restored = await source.find(id);
  console.log('restored', { activities: restored.activities });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
