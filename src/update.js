/** What to do when a new service-worker version takes control of this page. */
export function onNewVersion({ hadController, msSinceLoad }) {
  if (!hadController) return 'ignore';            // first install, page already current
  if (msSinceLoad < 5000) return 'reload';         // just opened: nothing to lose
  return 'next-launch';                            // in use (maybe camera open): never interrupt
}
