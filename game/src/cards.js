// Card catalogue for Tidebound: four currents, each with its own shape,
// colour and counter. Ember burns Gale, Gale erodes Stone, Stone dams Tide,
// Tide quenches Ember.
const ELEMENTS = {
  ember: { name: 'Ember', glyph: '▲', beats: 'gale',  hue: '#ff7a3c', deep: '#7a2408' },
  tide:  { name: 'Tide',  glyph: '●', beats: 'ember', hue: '#39b6ff', deep: '#0a3a63' },
  gale:  { name: 'Gale',  glyph: '◆', beats: 'stone', hue: '#3fe0a8', deep: '#0a4a38' },
  stone: { name: 'Stone', glyph: '■', beats: 'tide',  hue: '#ffc94d', deep: '#66460a' },
};

const CARD_DEFS = [
  { id: 'cinder-imp',   name: 'Cinder Imp',   element: 'ember', cost: 1, power: 2, text: 'A spark with opinions.', art: '♨' },
  { id: 'pyre-knight',  name: 'Pyre Knight',  element: 'ember', cost: 3, power: 5, text: 'His oath is mostly fire.', art: '♞' },
  { id: 'magma-heart',  name: 'Magma Heart',  element: 'ember', cost: 2, power: 1, effect: 'surge', text: 'Surge: +2 energy next round.', art: '♥' },
  { id: 'ember-dragon', name: 'Ember Dragon', element: 'ember', cost: 5, power: 9, text: 'The mountain remembers.', art: '🐉' },
  { id: 'tide-sprite',  name: 'Tide Sprite',  element: 'tide',  cost: 1, power: 2, text: 'Giggles in undertow.', art: '♒' },
  { id: 'wave-warden',  name: 'Wave Warden',  element: 'tide',  cost: 3, power: 4, effect: 'guard', text: 'Guard: gain 4 shield.', art: '♜' },
  { id: 'deep-oracle',  name: 'Deep Oracle',  element: 'tide',  cost: 2, power: 1, effect: 'draw', text: 'Draw 2 cards.', art: '☾' },
  { id: 'leviathan',    name: 'Leviathan',    element: 'tide',  cost: 5, power: 8, effect: 'guard', text: 'Guard: gain 4 shield.', art: '🐋' },
  { id: 'gale-dancer',  name: 'Gale Dancer',  element: 'gale',  cost: 1, power: 3, text: 'Never where you strike.', art: '♬' },
  { id: 'storm-rider',  name: 'Storm Rider',  element: 'gale',  cost: 3, power: 5, text: 'Rides the loud sky.', art: '☁' },
  { id: 'second-wind',  name: 'Second Wind',  element: 'gale',  cost: 2, power: 0, effect: 'mend', text: 'Mend: heal 4 life.', art: '✿' },
  { id: 'sky-sovereign',name: 'Sky Sovereign',element: 'gale',  cost: 4, power: 7, text: 'Weather, wearing a crown.', art: '♛' },
  { id: 'pebble-golem', name: 'Pebble Golem', element: 'stone', cost: 1, power: 2, effect: 'guard', text: 'Guard: gain 3 shield.', art: '♟' },
  { id: 'bastion',      name: 'Bastion',      element: 'stone', cost: 3, power: 4, effect: 'guard', text: 'Guard: gain 5 shield.', art: '♖' },
  { id: 'quake-sage',   name: 'Quake Sage',   element: 'stone', cost: 2, power: 3, effect: 'draw', text: 'Draw 1 card.', art: '☯' },
  { id: 'mountain-king',name: 'Mountain King',element: 'stone', cost: 5, power: 9, text: 'He does not move. You do.', art: '♔' },
];

let uid = 0;
function makeCard(defId) {
  const def = CARD_DEFS.find((d) => d.id === defId);
  return { ...def, uid: ++uid };
}

function buildDeck(rng) {
  const ids = [];
  for (const def of CARD_DEFS) {
    ids.push(def.id);
    if (def.cost <= 3) ids.push(def.id);
  }
  const deck = ids.map(makeCard);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function counters(a, b) {
  return ELEMENTS[a].beats === b;
}
