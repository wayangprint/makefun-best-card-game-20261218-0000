// cards.js — the Tidebound card pool: four suits, readable costs and values.
// Suits form a cycle (Ember beats Verdant, Verdant beats Tide, Tide beats
// Ember; Star is wild) and are told apart by colour AND shape, never text alone.

export const SUITS = {
  ember:   { name: 'Ember',   color: '#ff7a2f', deep: '#8a2b08', beats: 'verdant', glyph: 'flame' },
  tide:    { name: 'Tide',    color: '#2fb7ff', deep: '#0a4a72', beats: 'ember',   glyph: 'drop' },
  verdant: { name: 'Verdant', color: '#57d95e', deep: '#145c22', beats: 'tide',    glyph: 'leaf' },
  star:    { name: 'Star',    color: '#c792ff', deep: '#4a1e7a', beats: null,      glyph: 'star' },
};

export const KEYWORDS = {
  swift: 'Swift — can attack the turn it is played',
  guard: 'Guard — enemies must attack this first',
  leech: 'Leech — damage it deals heals your hero',
  blast: 'Blast — neighbours of its target take 1',
  draw:  'Draw — draw a card when played',
};

// kind: 'creature' (atk/hp) or 'spell' (target: none|any|enemy|friendly|all-enemy)
export const CARDS = {
  'cinder-imp':     { name: 'Cinder Imp',     suit: 'ember',   cost: 1, kind: 'creature', atk: 2, hp: 1, kw: ['swift'],        text: 'Swift. First spark of the coast.' },
  'ash-hound':      { name: 'Ash Hound',      suit: 'ember',   cost: 2, kind: 'creature', atk: 3, hp: 2, kw: [],               text: 'It hunts by the smell of rain.' },
  'magma-brute':    { name: 'Magma Brute',    suit: 'ember',   cost: 4, kind: 'creature', atk: 5, hp: 4, kw: [],               text: 'The mountain, standing up.' },
  'phoenix-herald': { name: 'Phoenix Herald', suit: 'ember',   cost: 5, kind: 'creature', atk: 4, hp: 5, kw: ['blast'],        text: 'Blast. Its wings scatter fire.' },
  'ember-bolt':     { name: 'Ember Bolt',     suit: 'ember',   cost: 2, kind: 'spell', target: 'any',    dmg: 3, text: 'Deal 3 damage to any target.' },
  'puddle-sprite':  { name: 'Puddle Sprite',  suit: 'tide',    cost: 1, kind: 'creature', atk: 1, hp: 3, kw: ['guard'],        text: 'Guard. Small, stubborn, wet.' },
  'mist-oracle':    { name: 'Mist Oracle',    suit: 'tide',    cost: 2, kind: 'creature', atk: 1, hp: 3, kw: ['draw'],         text: 'Draw. She reads tomorrow in fog.' },
  'reef-serpent':   { name: 'Reef Serpent',   suit: 'tide',    cost: 3, kind: 'creature', atk: 3, hp: 4, kw: [],               text: 'Coiled around a drowned bell.' },
  'leviathan-pup':  { name: 'Leviathan Pup',  suit: 'tide',    cost: 6, kind: 'creature', atk: 6, hp: 7, kw: ['guard'],        text: 'Guard. Still growing. Still hungry.' },
  'tidal-surge':    { name: 'Tidal Surge',    suit: 'tide',    cost: 3, kind: 'spell', target: 'all-enemy', dmg: 2, text: 'Deal 2 damage to all enemy creatures.' },
  'sproutling':     { name: 'Sproutling',     suit: 'verdant', cost: 1, kind: 'creature', atk: 1, hp: 2, kw: ['leech'],        text: 'Leech. It drinks sunlight, shares.' },
  'thornback':      { name: 'Thornback',      suit: 'verdant', cost: 3, kind: 'creature', atk: 2, hp: 5, kw: ['guard'],        text: 'Guard. A hedge that walks.' },
  'grove-stag':     { name: 'Grove Stag',     suit: 'verdant', cost: 4, kind: 'creature', atk: 4, hp: 5, kw: ['leech'],        text: 'Leech. Antlers full of lanterns.' },
  'elder-treant':   { name: 'Elder Treant',   suit: 'verdant', cost: 7, kind: 'creature', atk: 6, hp: 9, kw: ['guard', 'leech'], text: 'Guard, Leech. Older than the duel.' },
  'verdant-bloom':  { name: 'Verdant Bloom',  suit: 'verdant', cost: 2, kind: 'spell', target: 'none', heal: 5, draw: 1, text: 'Heal your hero 5. Draw a card.' },
  'lantern-wisp':   { name: 'Lantern Wisp',   suit: 'star',    cost: 2, kind: 'creature', atk: 2, hp: 2, kw: ['swift'],        text: 'Swift. One of the Nine, escaped.' },
  'comet-knight':   { name: 'Comet Knight',   suit: 'star',    cost: 4, kind: 'creature', atk: 4, hp: 3, kw: ['swift'],        text: 'Swift. Arrives before the trumpet.' },
  'void-sphinx':    { name: 'Void Sphinx',    suit: 'star',    cost: 6, kind: 'creature', atk: 5, hp: 6, kw: ['draw'],         text: 'Draw. It answers in questions.' },
  'starfall':       { name: 'Starfall',       suit: 'star',    cost: 5, kind: 'spell', target: 'all-enemy', dmg: 4, text: 'Deal 4 damage to all enemy creatures.' },
  'shatterlight':   { name: 'Shatterlight',   suit: 'star',    cost: 1, kind: 'spell', target: 'any',    dmg: 1, draw: 1, text: 'Deal 1 damage. Draw a card.' },
  'gear-golem':     { name: 'Gear Golem',     suit: 'star',    cost: 3, kind: 'creature', atk: 3, hp: 3, kw: [],               text: 'Wound up by a careful hand.' },
  'clockwork-owl':  { name: 'Clockwork Owl',  suit: 'star',    cost: 2, kind: 'creature', atk: 2, hp: 1, kw: ['draw'],         text: 'Draw. It hoots on the hour.' },
  'rally-banner':   { name: 'Rally Banner',   suit: 'ember',   cost: 3, kind: 'spell', target: 'friendly', buff: 2, text: 'Give a friendly creature +2/+2.' },
  'tidecaller':     { name: 'Tidecaller',     suit: 'tide',    cost: 4, kind: 'creature', atk: 3, hp: 5, kw: ['leech'],        text: 'Leech. The sea answers her.' },
};

export const STARTER_DECK = [
  'cinder-imp', 'cinder-imp', 'ash-hound', 'ash-hound', 'puddle-sprite', 'sproutling',
  'lantern-wisp', 'mist-oracle', 'clockwork-owl', 'reef-serpent', 'thornback', 'gear-golem',
  'ember-bolt', 'ember-bolt', 'shatterlight', 'verdant-bloom', 'grove-stag', 'magma-brute',
  'comet-knight', 'tidal-surge',
];

// Cards offered in the between-stage draft (stronger, run-defining).
export const DRAFT_POOL = [
  'phoenix-herald', 'leviathan-pup', 'elder-treant', 'void-sphinx', 'starfall',
  'rally-banner', 'tidecaller', 'comet-knight', 'magma-brute', 'grove-stag',
];
