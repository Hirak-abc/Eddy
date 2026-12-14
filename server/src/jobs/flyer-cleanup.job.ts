import cron from 'node-cron';
import { FLYER_SERVICE } from '../modules/flyer/flyer.service';

let started = false;

/** Permanently removes flyers the owner deleted at least 48 hours ago. */
export const runFlyerCleanup = async () => {
  try {
    const purged = await FLYER_SERVICE.purgeDeletedFlyers();
    if (purged > 0) console.log(`Purged ${purged} deleted flyer(s).`);
  } catch (error) {
    console.error('Flyer cleanup job failed:', error);
  }
};

export const startFlyerCleanupJob = () => {
  if (started) return;
  started = true;
  // Hourly, at 15 minutes past, away from the every-minute publishing job.
  cron.schedule('15 * * * *', () => {
    void runFlyerCleanup();
  });
};
