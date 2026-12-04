// Osumamerkki: simulaation osumatapahtumista ja omasta tunnisteesta päätellään, näytetäänkö merkki ja kumpi laji.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { hitMarkerKind, nextHitMarker, HIT_MARKER_DURATION } from '../src/hitmarker.js';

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

test('zombiosuma ei katkaise vielä näkyvää pelaajamerkkiä, mutta korvaa sen sammuttua', () => {
  const zhit = [{ type: 'zhit', x: 1, y: 1, by: ME }];
  const yellow = { kind: 'player', time: 10 };
  assert.deepEqual(nextHitMarker(yellow, zhit, ME, 10 + HIT_MARKER_DURATION.player / 2), yellow);
  assert.deepEqual(nextHitMarker(yellow, zhit, ME, 10 + HIT_MARKER_DURATION.player + 0.01),
    { kind: 'zombie', time: 10 + HIT_MARKER_DURATION.player + 0.01 });
});

test('uusi osuma käynnistää merkin alusta, ilman omaa osumaa merkki pysyy ennallaan', () => {
  const white = { kind: 'zombie', time: 5 };
  assert.deepEqual(nextHitMarker(white, [{ type: 'hit', x: 1, y: 1, target: OTHER, by: ME }], ME, 5.05), { kind: 'player', time: 5.05 });
  assert.deepEqual(nextHitMarker(white, [{ type: 'zhit', x: 1, y: 1, by: ME }], ME, 5.05), { kind: 'zombie', time: 5.05 });
  assert.equal(nextHitMarker(white, [{ type: 'zhit', x: 1, y: 1, by: OTHER }], ME, 5.05), white);
  assert.equal(nextHitMarker(null, [], ME, 1), null);
});
