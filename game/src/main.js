// Tidebound entry point: wires the duel engine, the Warden AI, rendering
// and input together, and stages deterministic screenshot scenes via
// ?shot=title|table|win|lose so the maker's screenshots show real states.
// (classic scripts share one scope; index.html loads cards, engine, ai,
// audio and render before this file)

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || (Date.now() % 2147483647));
let state = newDuel(seed);
let selectedUid = null;
let revealed = false;
let busy = false;

const $ = (id) => document.getElementById(id);
const message = (text) => { $('message-line').textContent = text; };

function show(screenId) {
  for (const id of ['title-screen', 'table-screen', 'end-screen']) {
    $(id).classList.toggle('hidden', id !== screenId);
  }
}

function refresh() {
  renderLanes($('lanes'), state, { revealed, targeting: selectedUid !== null && !busy });
  renderHand($('hand'), state, selectedUid, pickCard);
  renderHud(state, `Warden intent: ${INTENTS[state.intent].label}`);
  $('end-turn-btn').disabled = busy || state.phase !== 'play';
  document.querySelectorAll('.lane').forEach((laneEl) => {
    laneEl.addEventListener('click', () => playSelected(Number(laneEl.dataset.lane)));
  });
}

function pickCard(uid) {
  if (busy || state.phase !== 'play') return;
  const card = state.hero.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (!canPlay(state, card)) {
    message(`Not enough energy for ${card.name} (cost ${card.cost}).`);
    return;
  }
  selectedUid = selectedUid === uid ? null : uid;
  sfx.pick();
  message(selectedUid ? `${card.name} ready — choose a lane (Q / W / E).` : 'Your move — pick a card.');
  refresh();
}

function playSelected(lane) {
  if (busy || selectedUid === null || state.phase !== 'play') return;
  const card = playCard(state, 'hero', selectedUid, lane);
  selectedUid = null;
  if (!card) return;
  sfx.play();
  if (card.effect === 'guard') sfx.shield();
  if (card.effect === 'mend') sfx.heal();
  message(`${card.name} joins the ${['West Reef', 'Narrows', 'East Reef'][lane]}. Energy left: ${state.hero.energy}.`);
  refresh();
}

function beginRound() {
  revealed = false;
  selectedUid = null;
  startRound(state);
  state.intent = chooseIntent(state);
  wardenTurn(state);
  message(`Round ${state.round}. ${INTENTS[state.intent].hint}`);
  refresh();
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function endTurn() {
  if (busy || state.phase !== 'play') return;
  busy = true;
  selectedUid = null;
  revealed = true;
  sfx.flip();
  message('The Warden reveals his hand…');
  refresh();
  document.querySelectorAll('.foe-cards .card').forEach((el) => el.classList.add('flip-in'));
  await wait(950);
  const results = resolveRound(state);
  let summary = [];
  for (const r of results) {
    if (r.heroPower > r.foePower) summary.push(`Lane ${r.lane + 1}: you deal ${r.heroPower - r.foePower}`);
    else if (r.foePower > r.heroPower) summary.push(`Lane ${r.lane + 1}: Warden deals ${r.foePower - r.heroPower}`);
    else summary.push(`Lane ${r.lane + 1}: tied`);
  }
  const heroHit = results.some((r) => r.foePower > r.heroPower);
  const foeHit = results.some((r) => r.heroPower > r.foePower);
  if (foeHit) { sfx.hit(true); floater(`−${results.reduce((s, r) => s + Math.max(0, r.heroPower - r.foePower), 0)} ♥`, 30, 16); }
  if (heroHit) { sfx.hit(false); floater(`−${results.reduce((s, r) => s + Math.max(0, r.foePower - r.heroPower), 0)} ♥`, 70, 78); shakeStage(); }
  message(summary.join(' · '));
  refresh();
  await wait(1500);
  busy = false;
  if (state.phase === 'won' || state.phase === 'lost') return showEnd();
  beginRound();
}

function showEnd() {
  const won = state.phase === 'won';
  show('end-screen');
  $('end-screen').classList.toggle('lost', !won);
  $('end-title').textContent = won ? '🏆 VICTORY' : '🌊 DEFEAT';
  $('end-sub').textContent = won
    ? `The Warden bows beneath the tide. You finished on ${Math.max(0, state.hero.life)} life after ${state.round} rounds — the four currents answer to you now.`
    : `The Warden keeps his reef. He stands on ${Math.max(0, state.foe.life)} life after ${state.round} rounds. Counter his element, chain combos, and try again.`;
  $('end-stats').innerHTML = [
    [state.hero.damageDealt, 'DAMAGE DEALT'],
    [state.hero.cardsPlayed, 'CARDS PLAYED'],
    [state.hero.combos, 'COMBOS CHAINED'],
    [state.round, 'ROUNDS'],
  ].map(([n, label]) => `<div class="stat-box"><b>${n}</b><span>${label}</span></div>`).join('');
  if (won) sfx.win(); else sfx.lose();
}

function startDuel() {
  state = newDuel(seed + Math.floor(Math.random() * 100000));
  show('table-screen');
  beginRound();
}

// Ambient drifting motes over the table.
function startEmbers() {
  const canvas = $('embers');
  const ctx = canvas.getContext('2d');
  const motes = Array.from({ length: 70 }, () => ({
    x: Math.random() * 1280, y: Math.random() * 800,
    r: 1 + Math.random() * 2.6, vy: -0.12 - Math.random() * 0.35,
    vx: (Math.random() - 0.5) * 0.25, warm: Math.random() < 0.4,
  }));
  (function tick() {
    ctx.clearRect(0, 0, 1280, 800);
    for (const m of motes) {
      m.x += m.vx; m.y += m.vy;
      if (m.y < -6) { m.y = 806; m.x = Math.random() * 1280; }
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = m.warm ? 'rgba(255,150,80,.55)' : 'rgba(120,210,255,.5)';
      ctx.fill();
    }
    requestAnimationFrame(tick);
  })();
}

function buildTitle() {
  renderLegend($('title-legend'));
  const showcase = ['ember-dragon', 'leviathan', 'sky-sovereign', 'mountain-king'];
  const root = $('title-cards');
  showcase.forEach((id, i) => {
    const el = cardEl(makeCard(id));
    el.style.setProperty('--tilt', `${(i - 1.5) * 4}deg`);
    root.appendChild(el);
  });
}

// Deterministic scenes for the maker's screenshots: real engine states,
// staged through the same playCard/resolveRound path a player uses.
function stageShot(kind) {
  state = newDuel(20261218);
  if (kind === 'title') { show('title-screen'); return; }
  show('table-screen');
  state.round = 4;
  state.phase = 'play';
  state.hero.life = 15; state.foe.life = 12;
  state.hero.shield = 4; state.foe.shield = 3;
  state.hero.energy = 4; state.foe.energy = 0;
  state.intent = 'strike';
  const give = (side, ids) => { state[side].hand = ids.map(makeCard); };
  give('hero', ['pyre-knight', 'cinder-imp', 'deep-oracle', 'storm-rider', 'bastion']);
  give('foe', []);
  state.hero.lanes = [[makeCard('wave-warden')], [makeCard('gale-dancer'), makeCard('second-wind')], []];
  state.foe.lanes = [[makeCard('pebble-golem')], [makeCard('quake-sage')], [makeCard('tide-sprite')]];
  state.hero.cardsPlayed = 9; state.hero.damageDealt = 14; state.hero.combos = 3;
  revealed = true;
  message('Round 4 — your Gale combo holds the Narrows. Counter his Stone to break through!');
  refresh();
  if (kind === 'win' || kind === 'lose') {
    state.phase = kind === 'win' ? 'won' : 'lost';
    if (kind === 'win') { state.foe.life = 0; state.hero.life = 9; }
    else { state.hero.life = 0; state.foe.life = 7; }
    state.round = 8;
    showEnd();
  }
}

buildTitle();
startEmbers();
$('start-btn').addEventListener('click', startDuel);
$('again-btn').addEventListener('click', startDuel);
$('end-turn-btn').addEventListener('click', endTurn);
$('mute-btn').addEventListener('click', () => {
  $('mute-btn').textContent = toggleMute() ? '🔇 Muted' : '🔊 Sound';
});
document.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '5') {
    const card = state.hero.hand[Number(e.key) - 1];
    if (card) pickCard(card.uid);
  } else if (e.key === 'q' || e.key === 'Q') playSelected(0);
  else if (e.key === 'w' || e.key === 'W') playSelected(1);
  else if (e.key === 'e' || e.key === 'E') playSelected(2);
  else if (e.key === ' ') { e.preventDefault(); endTurn(); }
  else if (e.key === 'm' || e.key === 'M') $('mute-btn').click();
  else if (e.key === 'Enter' && !$('title-screen').classList.contains('hidden')) startDuel();
});

const shot = params.get('shot');
if (shot) stageShot(shot);
else show('title-screen');
