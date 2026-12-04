// Osumamerkki: päättää simulaation tapahtumista, näytetäänkö omalle pelaajalle osumamerkki ja kumpaa lajia.
// DOM-vapaa, jotta päätös on testattavissa Nodessa. Piirto (render3d/hud.js) ja ääni (sound.js) ovat sen päällä.

// Palauttaa 'player' (osuma toiseen pelaajaan, keltainen), 'zombie' (zombi tai bossi, hillitty valkoinen) tai null.
// Samassa erässä tapahtumia pelaajaosuma voittaa, ettei haulikon zombiosuma peitä kilpailun tärkeintä hetkeä.
export function hitMarkerKind(events, localId) {
  let kind = null;
  for (const e of events) {
    if (e.by !== localId) continue;
    if (e.type === 'hit') return 'player';
    if (e.type === 'zhit' || e.type === 'bosshurt') kind = 'zombie';
  }
  return kind;
}

// Kuinka kauan merkki näkyy (s). Zombimerkki on lyhyt, ettei jatkuva ammunta täytä ruutua.
export const HIT_MARKER_DURATION = { zombie: 0.11, player: 0.3 };

// Seuraava näkyvä merkki { kind, time } tai ennallaan. Zombiosuma ei katkaise vielä näkyvää
// pelaajamerkkiä, koska haulikolla ja sarjatulella zombiosumia tulee heti perään.
export function nextHitMarker(current, events, localId, now) {
  const kind = hitMarkerKind(events, localId);
  if (!kind) return current;
  if (kind === 'zombie' && current?.kind === 'player' && now - current.time < HIT_MARKER_DURATION.player) return current;
  return { kind, time: now };
}
