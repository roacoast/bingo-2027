const DAY = 86400000;
/** Show the "make a backup" banner? Photos changed since the last backup, and it has been a while. */
export function shouldRemind({ records, lastBackup, snoozeUntil, now }) {
  if (snoozeUntil && now < snoozeUntil) return false;
  const withPhoto = records.filter(r => r.photo);
  if (!withPhoto.length) return false;
  if (!lastBackup) return now - Math.min(...withPhoto.map(r => r.updatedAt)) > 7 * DAY;
  return now - lastBackup > 30 * DAY && withPhoto.some(r => r.updatedAt > lastBackup);
}
