import fs from 'fs';
import path from 'path';
import * as Sentry from '@sentry/react-native';

import {
  logObligationAdded,
  logPaywallViewed,
  recordError,
} from '../src/analytics';
import { setKrontelliSink } from '../src/krontelliEvents';

const track = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  setKrontelliSink({ track });
});
afterEach(() => setKrontelliSink(null));

describe('what the app reports', () => {
  it('sends an added obligation to Krontelli with only a source and whether it repeats', () => {
    logObligationAdded('template', true);
    logObligationAdded('manual', false);

    expect(track.mock.calls).toEqual([
      ['obligation_added', { source: 'template', recurring: 1 }],
      ['obligation_added', { source: 'manual', recurring: 0 }],
    ]);
  });

  it('sends a paywall view with the reason it opened', () => {
    logPaywallViewed('evidence');

    expect(track).toHaveBeenCalledWith('paywall_viewed', { reason: 'evidence' });
  });

  it('only ever sends the two events and parameters that are documented', () => {
    logObligationAdded('manual', true);
    logPaywallViewed('free_limit');

    expect(track.mock.calls.map(([name, params]) => [name, Object.keys(params).sort()])).toEqual([
      ['obligation_added', ['recurring', 'source']],
      ['paywall_viewed', ['reason']],
    ]);
  });

  it('sends nothing before Krontelli has started, and never throws', () => {
    // No sink: a debug build, or a release build without a public key.
    setKrontelliSink(null);
    expect(() => logPaywallViewed('banner')).not.toThrow();
    expect(track).not.toHaveBeenCalled();
  });

  it('never lets a Krontelli failure reach the app', () => {
    setKrontelliSink({
      track: () => {
        throw new Error('sdk failure');
      },
    });

    expect(() => logPaywallViewed('settings')).not.toThrow();
  });
});

describe('crash reporting', () => {
  it('records a caught error in GlitchTip with a fixed label', () => {
    (Sentry.getClient as jest.Mock).mockReturnValueOnce({});
    const error = new Error('boom');
    recordError(error, 'render');

    expect(Sentry.captureException).toHaveBeenCalledWith(error, { tags: { where: 'render' } });
  });

  it('wraps a thrown non-error so GlitchTip still gets an Error', () => {
    (Sentry.getClient as jest.Mock).mockReturnValueOnce({});
    recordError('plain string', 'render');

    expect(Sentry.captureException).toHaveBeenCalledWith(expect.any(Error), { tags: { where: 'render' } });
  });

  it('does nothing when GlitchTip was not set up (debug builds, no DSN)', () => {
    expect(() => recordError(new Error('boom'), 'render')).not.toThrow();
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });
});

describe('no Firebase (1.4.2)', () => {
  const root = path.join(__dirname, '..');
  const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

  it('has no Firebase Analytics or Crashlytics SDK left', () => {
    const pkg = JSON.parse(read('package.json'));
    const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    expect(deps.filter(d => d.includes('firebase'))).toEqual([]);
    expect(fs.existsSync(path.join(root, 'firebase.json'))).toBe(false);
    expect(read('ios/ComplianceCalendar/AppDelegate.swift')).not.toMatch(/Firebase/);
    expect(read('ios/Podfile')).not.toMatch(/Firebase|RNFirebase/);
    expect(read('ios/ComplianceCalendar.xcodeproj/project.pbxproj')).not.toMatch(/Firebase|RNFB|Crashlytics/);
    expect(read('android/build.gradle')).not.toMatch(/crashlytics/);
    expect(read('android/app/build.gradle')).not.toMatch(/crashlytics/);
  });

  it('keeps the Google Services plugin on Android, for FCM push tokens', () => {
    expect(read('android/app/build.gradle')).toMatch(/apply plugin: "com.google.gms.google-services"/);
  });
});
