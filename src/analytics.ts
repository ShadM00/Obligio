import { reportHandledError } from './errors';
import { trackKrontelli } from './krontelliEvents';

/**
 * Everything the app reports, in one place.
 *
 * Three things leave the device:
 *
 * - `obligation_added`: an obligation was saved, by hand or from a suggestion.
 * - `paywall_viewed`: the Obligio Plus screen was opened, and what opened it.
 * - Crashes and uncaught errors, to GlitchTip, our own error server (errors.ts).
 *
 * The two events go to Krontelli, our own server, and nowhere else. Krontelli
 * only receives them in release builds (push.ts connects it there). Its own
 * automatic events (first_open, app_open, app_update, session_start,
 * push_received, push_opened) cover first launch, so that is not logged a
 * second time here; docs/analytics-and-privacy.md lists them. Up to 1.4.1 the
 * events also went to Google Firebase Analytics and crashes to Crashlytics;
 * Firebase is no longer in the app.
 *
 * Parameters are fixed vocabularies and numbers. Nothing here ever carries an
 * obligation title, a business name, an email, a due date, a document or a user
 * id: the point of keeping the list this short is that the App Privacy and
 * Data Safety answers stay true.
 *
 * Reporting must never break the app; both destinations swallow their own
 * failures.
 */

export type PaywallReason =
  /** The free obligation limit was hit when adding one. */
  | 'free_limit'
  /** The "free limit reached" banner was tapped. */
  | 'banner'
  /** Attaching evidence, which is part of Plus. */
  | 'evidence'
  /** The subscription card in Settings. */
  | 'settings';

export type ObligationSource = 'manual' | 'template';

export function logObligationAdded(
  source: ObligationSource,
  recurring: boolean,
): void {
  report('obligation_added', { source, recurring: recurring ? 1 : 0 });
}

export function logPaywallViewed(reason: PaywallReason): void {
  report('paywall_viewed', { reason });
}

/** One event, to Krontelli. */
function report(name: string, params: Record<string, string | number>): void {
  trackKrontelli(name, params);
}

/**
 * Records an error that was caught but should still be seen, such as a render
 * failure the error boundary recovered from. `where` is a fixed label, never
 * user content.
 */
export function recordError(error: unknown, where: string): void {
  reportHandledError(error, where);
}
