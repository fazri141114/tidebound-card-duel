// Duel engine: pure state transitions for a three-lane card duel.
// Each round both duelists commit cards to lanes; a lane's stronger side
// deals the difference to the loser's life (shield absorbs first).
// (classic scripts, loaded in order by index.html so file:// play works)
const MAX_LIFE = 20;
const LANE_COUNT = 3;
const HAND_LIMIT = 7;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function newDuelist(rng) {
  return {
    life: MAX_LIFE, shield: 0, energy: 0, surge: 0,
    deck: buildDeck(rng), hand: [], discard: [],
    lanes: Array.from({ length: LANE_COUNT }, () => []),
    damageDealt: 0, cardsPlayed: 0, combos: 0,
  };
}

function newDuel(seed) {
  const rng = mulberry32(seed);
  const state = {
    rng, round: 0, phase: 'title',
    hero: newDuelist(rng), foe: newDuelist(rng),
    intent: 'strike', log: [],
  };
  drawCards(state.hero, 4);
  drawCards(state.foe, 4);
  return state;
}

function drawCards(d, n) {
  for (let i = 0; i < n; i++) {
    if (d.deck.length === 0) {
      d.deck = d.discard.splice(0).reverse();
      if (d.deck.length === 0) return;
    }
    if (d.hand.length < HAND_LIMIT) d.hand.push(d.deck.pop());
    else d.discard.push(d.deck.pop());
  }
}

function startRound(state) {
  state.round += 1;
  state.phase = 'play';
  for (const d of [state.hero, state.foe]) {
    d.energy = Math.min(3 + state.round - 1, 8) + d.surge;
    d.surge = 0;
    d.lanes = Array.from({ length: LANE_COUNT }, () => []);
    drawCards(d, state.round === 1 ? 1 : 2);
  }
}

function canPlay(state, card) {
  return state.phase === 'play' && card.cost <= state.hero.energy;
}

function playCard(state, side, cardUid, lane) {
  const d = state[side];
  const idx = d.hand.findIndex((c) => c.uid === cardUid);
  if (idx < 0) return null;
  const card = d.hand[idx];
  if (card.cost > d.energy) return null;
  d.hand.splice(idx, 1);
  d.energy -= card.cost;
  d.lanes[lane].push(card);
  d.cardsPlayed += 1;
  applyEffect(state, side, card);
  return card;
}

function applyEffect(state, side, card) {
  const d = state[side];
  if (card.effect === 'guard') d.shield += card.cost >= 3 ? 5 : 3;
  if (card.effect === 'draw') drawCards(d, card.cost >= 2 && card.element === 'tide' ? 2 : 1);
  if (card.effect === 'mend') d.life = Math.min(MAX_LIFE, d.life + 4);
  if (card.effect === 'surge') d.surge += 2;
}

// Lane power: raw power, +2 per extra card of an element already present
// (combo), +2 when your element counters the strongest opposing element.
function lanePower(mine, theirs) {
  let power = 0;
  const seen = {};
  for (const card of mine) {
    power += card.power;
    if (seen[card.element]) power += 2;
    seen[card.element] = true;
  }
  if (mine.length && theirs.length) {
    const foeBest = theirs.reduce((a, b) => (b.power > a.power ? b : a));
    if (mine.some((c) => counters(c.element, foeBest.element))) power += 2;
  }
  return power;
}

function comboCount(cards) {
  const seen = new Set();
  let combos = 0;
  for (const c of cards) {
    if (seen.has(c.element)) combos += 1;
    seen.add(c.element);
  }
  return combos;
}

function dealDamage(state, targetSide, amount) {
  const d = state[targetSide];
  const absorbed = Math.min(d.shield, amount);
  d.shield -= absorbed;
  d.life -= amount - absorbed;
  return amount - absorbed;
}

function resolveRound(state) {
  const results = [];
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    const heroPower = lanePower(state.hero.lanes[lane], state.foe.lanes[lane]);
    const foePower = lanePower(state.foe.lanes[lane], state.hero.lanes[lane]);
    let dealt = 0;
    if (heroPower > foePower) {
      dealt = dealDamage(state, 'foe', heroPower - foePower);
      state.hero.damageDealt += heroPower - foePower;
    } else if (foePower > heroPower) {
      dealt = dealDamage(state, 'hero', foePower - heroPower);
      state.foe.damageDealt += foePower - heroPower;
    }
    state.hero.combos += comboCount(state.hero.lanes[lane]);
    state.foe.combos += comboCount(state.foe.lanes[lane]);
    results.push({ lane, heroPower, foePower, dealt });
    state.hero.discard.push(...state.hero.lanes[lane]);
    state.foe.discard.push(...state.foe.lanes[lane]);
  }
  state.hero.shield = Math.floor(state.hero.shield / 2);
  state.foe.shield = Math.floor(state.foe.shield / 2);
  if (state.foe.life <= 0 && state.hero.life > 0) state.phase = 'won';
  else if (state.hero.life <= 0) state.phase = 'lost';
  else if (state.round >= 12) state.phase = state.hero.life >= state.foe.life ? 'won' : 'lost';
  else state.phase = 'resolved';
  return results;
}
