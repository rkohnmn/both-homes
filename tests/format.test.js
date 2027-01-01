import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  detectWeekStart,
  formatDateLong,
  formatMonthYear,
  formatNumber,
  formatRange,
  formatTime,
  safeLocale,
  weekdayLabels,
} from '../js/core/format.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function formatInTimeZone(tz, expression) {
  const script = `
    import {
      formatDateLong, formatDateMedium, formatMonthYear, formatRange,
      formatTime, formatWeekday, weekdayLabels
    } from './js/core/format.js';
    process.stdout.write(String(${expression}));
  `;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: ROOT,
    env: { ...process.env, TZ: tz },
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr || `formatter exited ${result.status} in ${tz}`);
  return result.stdout;
}

test('POSIX-style browser locales are normalized for Intl', () => {
  assert.equal(safeLocale('en-US@posix'), 'en-US');
  assert.equal(safeLocale('de_DE'), 'de-DE');
  assert.equal(safeLocale(''), 'en-US');
  assert.equal(safeLocale('not a locale!'), 'en-US');
});

test('formatting never throws on a malformed locale', () => {
  assert.equal(formatMonthYear('2026-10-01', 'en-US@posix'), 'October 2026');
  assert.equal(formatNumber(1234, 'en-US@posix'), '1,234');
});

test('week-start detection ignores POSIX modifiers and underscores', () => {
  assert.equal(detectWeekStart('en-GB@posix'), 'mon');
  assert.equal(detectWeekStart('en_US'), 'sun');
  assert.equal(detectWeekStart('de_DE@euro'), 'mon');
});

test('civil dates and handoff times stay on the intended wall clock', () => {
  assert.equal(formatDateLong('2026-11-30', 'en-US'), 'Monday, November 30, 2026');
  assert.equal(formatMonthYear('2026-09-30', 'en-US'), 'September 2026');
  assert.equal(formatRange('2026-11-02', '2026-11-08', 'en-US'), 'Nov 2–8, 2026');
  assert.equal(formatTime('18:00', 'en-US'), '6 PM');
  assert.equal(formatTime('00:30', 'en-US'), '12:30 AM');
  assert.deepEqual(weekdayLabels('sun', 'en-US'), ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
});

test('display formatting does not shift with the runtime timezone', () => {
  for (const tz of ['Pacific/Auckland', 'America/Los_Angeles', 'UTC']) {
    assert.equal(formatInTimeZone(tz, 'formatDateLong("2026-11-30", "en-US")'), 'Monday, November 30, 2026', tz);
    assert.equal(formatInTimeZone(tz, 'formatDateMedium("2026-11-02", "en-US")'), 'Nov 2, 2026', tz);
    assert.equal(formatInTimeZone(tz, 'formatMonthYear("2026-09-30", "en-US")'), 'September 2026', tz);
    assert.equal(formatInTimeZone(tz, 'formatRange("2026-12-28", "2027-01-03", "en-US")'), 'Dec 28, 2026 – Jan 3, 2027', tz);
    assert.equal(formatInTimeZone(tz, 'formatWeekday("2026-11-02", "en-US")'), 'Monday', tz);
    assert.equal(formatInTimeZone(tz, 'weekdayLabels("sun", "en-US").join(",")'), 'Sun,Mon,Tue,Wed,Thu,Fri,Sat', tz);
    assert.equal(formatInTimeZone(tz, 'formatTime("18:00", "en-US")'), '6 PM', tz);
    assert.equal(formatInTimeZone(tz, 'formatTime("00:30", "en-US")'), '12:30 AM', tz);
  }
});
