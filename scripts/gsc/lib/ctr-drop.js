export const CTR_DROP_THRESHOLD  = 0.10; // 10% relative drop
export const CTR_MIN_IMPRESSIONS = 500;  // both snapshots must have ≥ this

/**
 * Site-wide CTR change between two rolled-up snapshots (see rollUpByQuery).
 * Only queries present in both count, so newly indexed pages don't dilute the
 * aggregate CTR into a false alarm.
 */
export function siteCtrDrop(before, after) {
  const sharedQueries = Object.keys(before).filter(q => q in after);

  const beforeImp    = sharedQueries.reduce((s, q) => s + before[q].impressions, 0);
  const afterImp     = sharedQueries.reduce((s, q) => s + after[q].impressions,  0);
  const beforeClicks = sharedQueries.reduce((s, q) => s + before[q].clicks,      0);
  const afterClicks  = sharedQueries.reduce((s, q) => s + after[q].clicks,       0);

  const ctrBefore = beforeImp > 0 ? beforeClicks / beforeImp : 0;
  const ctrAfter  = afterImp  > 0 ? afterClicks  / afterImp  : 0;
  const ctrDrop   = ctrBefore > 0 ? (ctrBefore - ctrAfter) / ctrBefore : 0;

  const fired =
    beforeImp >= CTR_MIN_IMPRESSIONS &&
    afterImp  >= CTR_MIN_IMPRESSIONS &&
    ctrBefore > 0 &&
    ctrDrop > CTR_DROP_THRESHOLD;

  return {
    fired,
    ctrBefore,
    ctrAfter,
    ctrDropPct: ctrDrop * 100,
    beforeImp,
    afterImp,
    beforeClicks,
    afterClicks,
    sharedCount: sharedQueries.length,
  };
}
