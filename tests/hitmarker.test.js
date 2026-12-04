// Osumamerkki: simulaation osumatapahtumista ja omasta tunnisteesta päätellään, näytetäänkö merkki ja kumpi laji.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { hitMarkerKind } from '../src/hitmarker.js';

const ME = 'p1';
const OTHER = 'p2';

test('oma osuma toiseen pelaajaan antaa pelaajamerkin (keltainen)', () => {
  const events = [{ type: 'hit', x: 10, y: 20, target: OTHER, by: ME }];
  assert.equal(hitMarkerKind(events, ME), 'player');
});

test('oma osuma zombiin tai bossiin antaa hillityn zombimerkin (valkoinen)', () => {
  assert.equal(hitMarkerKind([{ type: 'zhit', x: 1, y: 1, by: ME }], ME), 'zombie');
  assert.equal(hitMarkerKind([{ type: 'bosshurt', x: 1, y: 1, by: ME }], ME), 'zombie');
});

test('toisen pelaajan osumat eivät anna merkkiä, ei myöskään osuma itseeni', () => {
  const events = [
    { type: 'hit', x: 1, y: 1, target: ME, by: OTHER },
    { type: 'hit', x: 1, y: 1, target: 'p3', by: OTHER },
    { type: 'zhit', x: 1, y: 1, by: OTHER },
    { type: 'bosshurt', x: 1, y: 1, by: OTHER },
  ];
  assert.equal(hitMarkerKind(events, ME), null);
});

test('saman ruudun osumista pelaajaosuma voittaa zombiosuman', () => {
  const events = [
    { type: 'zhit', x: 1, y: 1, by: ME },
    { type: 'hit', x: 2, y: 2, target: OTHER, by: ME },
    { type: 'zhit', x: 3, y: 3, by: ME },
  ];
  assert.equal(hitMarkerKind(events, ME), 'player');
});
