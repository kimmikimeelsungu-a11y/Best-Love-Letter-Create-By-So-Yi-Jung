import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_REVEALED_DELAY_MS,
  CREATOR_CREDIT_TEXT,
  CREATOR_NAME,
  FINAL_SCREEN_MESSAGE,
  LOVE_LETTER_PARAGRAPHS,
  LOVE_LETTER_POSTSCRIPT,
  LOVE_LETTER_SALUTATION,
  LOVE_LETTER_SIGNATURE_NAME,
  LOVE_LETTER_SIGNATURE_PREFIX,
  LOVE_LETTER_TITLE,
} from '../data/loveLetterContent';
import { ISU_RAAT_PHOTOS } from '../data/isuRaatPhotos';
import {
  areAllMemoriesRevealed,
  formatLetterCountdownLabel,
  getRemainingCountdownSeconds,
  shouldStartLetterCountdown,
} from './loveLetterFlow';

test('creator credit and delay strictly match required exact strings and 3000ms timing', () => {
  assert.equal(CREATOR_NAME, 'So Yi Jung');
  assert.equal(CREATOR_CREDIT_TEXT, 'Created by So Yi Jung');
  assert.equal(LOVE_LETTER_SIGNATURE_NAME, 'So Yi Jung');
  assert.equal(ALL_REVEALED_DELAY_MS, 3000);
});

test('areAllMemoriesRevealed stays false if even one photograph remains unrevealed', () => {
  const total = ISU_RAAT_PHOTOS.length;
  assert.equal(total, 7);
  for (let count = 0; count < total; count += 1) {
    assert.equal(areAllMemoriesRevealed(count, total), false, `count ${count}/${total} must not trigger`);
  }
  assert.equal(areAllMemoriesRevealed(total, total), true);
  assert.equal(areAllMemoriesRevealed(0, 0), false);
});

test('shouldStartLetterCountdown gates strictly on gallery view, ALL photos revealed, and single auto-run', () => {
  assert.equal(
    shouldStartLetterCountdown({
      isOnScratchGallery: true,
      revealedCount: 1,
      totalCount: 7,
      alreadyAutoTransitioned: false,
    }),
    false,
  );
  assert.equal(
    shouldStartLetterCountdown({
      isOnScratchGallery: true,
      revealedCount: 6,
      totalCount: 7,
      alreadyAutoTransitioned: false,
    }),
    false,
  );
  assert.equal(
    shouldStartLetterCountdown({
      isOnScratchGallery: false,
      revealedCount: 7,
      totalCount: 7,
      alreadyAutoTransitioned: false,
    }),
    false,
  );
  assert.equal(
    shouldStartLetterCountdown({
      isOnScratchGallery: true,
      revealedCount: 7,
      totalCount: 7,
      alreadyAutoTransitioned: true,
    }),
    false,
  );
  assert.equal(
    shouldStartLetterCountdown({
      isOnScratchGallery: true,
      revealedCount: 7,
      totalCount: 7,
      alreadyAutoTransitioned: false,
    }),
    true,
  );
});

test('getRemainingCountdownSeconds counts down 3 -> 2 -> 1 -> 0 accurately across 3000ms', () => {
  assert.equal(getRemainingCountdownSeconds(0), 3);
  assert.equal(getRemainingCountdownSeconds(400), 3);
  assert.equal(getRemainingCountdownSeconds(1000), 2);
  assert.equal(getRemainingCountdownSeconds(1999), 2);
  assert.equal(getRemainingCountdownSeconds(2000), 1);
  assert.equal(getRemainingCountdownSeconds(2999), 1);
  assert.equal(getRemainingCountdownSeconds(3000), 0);
  assert.equal(getRemainingCountdownSeconds(4500), 0);
  assert.equal(
    formatLetterCountdownLabel(3, 7),
    'All 7 memories revealed 💗 Opening your love letter in 3s...',
  );
});

test('exact Bengali love letter content and final screen message are intact', () => {
  assert.equal(LOVE_LETTER_TITLE, '🌷 To My Favourite Person, Lisa 🌷');
  assert.equal(LOVE_LETTER_SALUTATION, 'প্রিয় Lisa,');
  assert.equal(LOVE_LETTER_PARAGRAPHS.length, 11);
  assert.ok(LOVE_LETTER_PARAGRAPHS[0].includes('আমাদের পরিচয়টা খুব বেশি দিনের নয়'));
  assert.ok(LOVE_LETTER_PARAGRAPHS[1].includes('GC-তে তোমার ডাকে উপস্থিত হওয়া'));
  assert.ok(LOVE_LETTER_PARAGRAPHS[8] === 'শেষে শুধু একটা কথাই বলব—');
  assert.ok(LOVE_LETTER_PARAGRAPHS[10].includes('সুন্দর হাসিটা কখনো হারিয়ে যেতে দিয়ো না'));
  assert.equal(LOVE_LETTER_SIGNATURE_PREFIX, 'ইতি,');
  assert.equal(
    LOVE_LETTER_POSTSCRIPT,
    '"যে অল্প পরিচয়েই তোমাকে একটু বেশিই আপন ভেবে ফেলেছে।" 🥀💗',
  );
  assert.equal(
    FINAL_SCREEN_MESSAGE,
    'Some people become special without even trying. You are one of them, Lisa. 💗',
  );
});
