// Rendering: builds card DOM, lanes, HUD and floating damage numbers.
// Cards carry their element by colour, shape glyph and name so the board
// reads at thumbnail size.
function cardEl(card, opts = {}) {
  const el = document.createElement('div');
  const meta = ELEMENTS[card.element];
  el.className = `card el-${card.element}` + (opts.faceDown ? ' face-down' : '')
    + (opts.small ? ' small' : '') + (opts.selected ? ' selected' : '')
    + (opts.unaffordable ? ' unaffordable' : '');
  el.dataset.uid = card.uid;
  el.style.setProperty('--hue', meta.hue);
  el.style.setProperty('--deep', meta.deep);
  if (opts.faceDown) {
    el.innerHTML = `<div class="card-back"><span class="back-glyph">☸</span><span>TIDEBOUND</span></div>`;
    return el;
  }
  el.innerHTML = `
    <div class="card-top">
      <span class="cost-orb">${card.cost}</span>
      <span class="card-name">${card.name}</span>
    </div>
    <div class="card-art">${card.art}<span class="art-glyph">${meta.glyph}</span></div>
    <div class="card-element">${meta.glyph} ${meta.name.toUpperCase()}</div>
    <div class="card-text">${card.text}</div>
    <div class="card-power" title="Power">${card.power}</div>`;
  return el;
}

function renderLegend(root) {
  root.innerHTML = Object.values(ELEMENTS).map((e) =>
    `<span class="legend-chip" style="--hue:${e.hue}">${e.glyph} ${e.name} ▸ ${ELEMENTS[e.beats].name}</span>`).join('');
}

function renderLanes(root, state, opts) {
  root.innerHTML = '';
  const laneNames = ['WEST REEF', 'THE NARROWS', 'EAST REEF'];
  for (let lane = 0; lane < 3; lane++) {
    const col = document.createElement('div');
    col.className = 'lane' + (opts.targeting ? ' targeting' : '');
    col.dataset.lane = lane;
    const foePower = lanePower(state.foe.lanes[lane], state.hero.lanes[lane]);
    const heroPower = lanePower(state.hero.lanes[lane], state.foe.lanes[lane]);
    const foeCards = document.createElement('div');
    foeCards.className = 'lane-cards foe-cards';
    for (const c of state.foe.lanes[lane]) {
      foeCards.appendChild(cardEl(c, { small: true, faceDown: !opts.revealed }));
    }
    const mid = document.createElement('div');
    mid.className = 'lane-mid';
    mid.innerHTML = `<span class="lane-power foe-power">${opts.revealed ? foePower : '?'}</span>
      <span class="lane-name">${laneNames[lane]}</span>
      <span class="lane-power hero-power">${heroPower}</span>`;
    const heroCards = document.createElement('div');
    heroCards.className = 'lane-cards hero-cards';
    for (const c of state.hero.lanes[lane]) heroCards.appendChild(cardEl(c, { small: true }));
    col.append(foeCards, mid, heroCards);
    root.appendChild(col);
  }
}

function renderHand(root, state, selectedUid, onPick) {
  root.innerHTML = '';
  state.hero.hand.forEach((card, i) => {
    const el = cardEl(card, {
      selected: card.uid === selectedUid,
      unaffordable: card.cost > state.hero.energy,
    });
    el.style.setProperty('--tilt', `${(i - (state.hero.hand.length - 1) / 2) * 2.2}deg`);
    el.title = `Key ${i + 1}`;
    el.addEventListener('click', () => onPick(card.uid));
    root.appendChild(el);
  });
}

function renderHud(state, intentLabel) {
  const set = (id, text) => { document.getElementById(id).textContent = text; };
  set('foe-life-text', `♥ ${Math.max(0, state.foe.life)} / ${MAX_LIFE}`);
  set('hero-life-text', `♥ ${Math.max(0, state.hero.life)} / ${MAX_LIFE}`);
  document.getElementById('foe-life-fill').style.width =
    `${Math.max(0, state.foe.life) / MAX_LIFE * 100}%`;
  document.getElementById('hero-life-fill').style.width =
    `${Math.max(0, state.hero.life) / MAX_LIFE * 100}%`;
  set('foe-shield', `🛡 ${state.foe.shield}`);
  set('hero-shield', `🛡 ${state.hero.shield}`);
  set('round-label', `ROUND ${state.round} / 12`);
  set('intent-label', intentLabel);
  set('energy-text', state.hero.energy);
  set('deck-counts', `Deck ${state.hero.deck.length} · Discard ${state.hero.discard.length}`);
}

function floater(text, xPct, yPct, cls = '') {
  const root = document.getElementById('floaters');
  const el = document.createElement('div');
  el.className = `floater ${cls}`;
  el.textContent = text;
  el.style.left = `${xPct}%`;
  el.style.top = `${yPct}%`;
  root.appendChild(el);
  setTimeout(() => el.remove(), 1500);
}

function shakeStage() {
  const stage = document.getElementById('stage');
  stage.classList.remove('shake');
  void stage.offsetWidth;
  stage.classList.add('shake');
}
