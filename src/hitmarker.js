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
