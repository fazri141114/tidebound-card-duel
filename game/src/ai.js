// The Warden's brain: a readable opponent. His intent is telegraphed each
// round (strike / guard / gather) so the player can counter it, and he
// prefers lanes he can win, elements that counter yours, and combos.
const INTENTS = {
  strike: { label: '⚔ STRIKE — he floods one lane', hint: 'Guard or out-power his strong lane.' },
  guard: { label: '🛡 GUARD — he walls up', hint: 'Counter his element to break through.' },
  gather: { label: '✦ GATHER — he draws & surges', hint: 'Hit him hard before he cashes in.' },
};

function chooseIntent(state) {
  const foe = state.foe;
  if (foe.life <= 8 && state.rng() < 0.6) return 'guard';
  if (foe.hand.length <= 2) return 'gather';
  const roll = state.rng();
  return roll < 0.5 ? 'strike' : roll < 0.8 ? 'guard' : 'gather';
}

function scorePlay(state, card, lane) {
  const foe = state.foe;
  const before = lanePower(foe.lanes[lane], state.hero.lanes[lane]);
  const after = lanePower([...foe.lanes[lane], card], state.hero.lanes[lane]);
  let score = (after - before) * 2 - card.cost;
  if (state.hero.lanes[lane].some((c) => counters(card.element, c.element))) score += 3;
  if (foe.lanes[lane].some((c) => c.element === card.element)) score += 2.5;
  if (card.effect === 'guard' && state.intent === 'guard') score += 3;
  if (card.effect === 'draw' && state.intent === 'gather') score += 3;
  if (card.effect === 'surge' && state.intent === 'gather') score += 2;
  if (card.effect === 'mend' && foe.life < 12) score += 3;
  const heroLane = lanePower(state.hero.lanes[lane], foe.lanes[lane]);
  if (after > heroLane && before <= heroLane) score += 4;
  if (state.intent === 'strike' && lane === state.strikeLane) score += 2;
  return score + state.rng() * 0.6;
}

// Commits the Warden's cards face-down; returns the plays for animation.
function wardenTurn(state) {
  state.strikeLane = Math.floor(state.rng() * 3);
  const plays = [];
  let guard = 0;
  while (guard++ < 8) {
    let best = null;
    for (const card of state.foe.hand) {
      if (card.cost > state.foe.energy) continue;
      for (let lane = 0; lane < 3; lane++) {
        const s = scorePlay(state, card, lane);
        if (!best || s > best.s) best = { card, lane, s };
      }
    }
    if (!best || best.s < 0.5) break;
    playCard(state, 'foe', best.card.uid, best.lane);
    plays.push({ card: best.card, lane: best.lane });
  }
  return plays;
}
