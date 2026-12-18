// campaign.js — the voyage: six stages across three realms, the boss, the
// relic pool, and the endless-descent scaler. Data only; engine.js runs duels.

export const REALMS = [
  { name: 'Ember Coast', hue: '#ff7a2f', sky: 'linear-gradient(180deg,#2b0f06,#571f08 55%,#1c0a04)' },
  { name: 'Verdant Hollow', hue: '#57d95e', sky: 'linear-gradient(180deg,#06240f,#0d4520 55%,#04170a)' },
  { name: 'Tide Vault', hue: '#2fb7ff', sky: 'linear-gradient(180deg,#04182e,#0a3a5c 55%,#020d1a)' },
];

const deck = (list) => list.flatMap(([id, n]) => Array(n).fill(id));

export const STAGES = [
  {
    name: 'The Cinder Dock', realm: 0, foe: 'Pell the Dockhand', aiHp: 18, aiSkill: 0.55,
    reward: 'draft', intro: 'Pell duels for dock fees. His hand is open — read it, counter it.',
    aiDeck: deck([['cinder-imp', 3], ['ash-hound', 3], ['sproutling', 2], ['puddle-sprite', 2], ['ember-bolt', 2], ['gear-golem', 2], ['lantern-wisp', 2], ['thornback', 1], ['shatterlight', 2], ['magma-brute', 1]]),
  },
  {
    name: 'Ashen Market', realm: 0, foe: 'Madame Vex', aiHp: 21, aiSkill: 0.7,
    reward: 'relic', intro: 'Vex sells lanterns and grudges. Expect bolts aimed at your best creature.',
    aiDeck: deck([['cinder-imp', 2], ['ash-hound', 3], ['ember-bolt', 3], ['lantern-wisp', 2], ['comet-knight', 2], ['gear-golem', 2], ['rally-banner', 1], ['magma-brute', 2], ['shatterlight', 2], ['phoenix-herald', 1]]),
  },
  {
    name: 'The Hollow Gate', realm: 1, foe: 'Brother Moss', aiHp: 23, aiSkill: 0.78,
    reward: 'draft', intro: 'Moss hides behind Guards and heals. Bring Ember to burn Verdant.',
    aiDeck: deck([['sproutling', 3], ['thornback', 3], ['grove-stag', 2], ['verdant-bloom', 2], ['puddle-sprite', 2], ['mist-oracle', 2], ['elder-treant', 1], ['reef-serpent', 2], ['shatterlight', 2], ['gear-golem', 1]]),
  },
  {
    name: 'Canopy Court', realm: 1, foe: 'Queen Sylvaris', aiHp: 26, aiSkill: 0.86,
    reward: 'relic', intro: 'The Queen trades ruthlessly. Every creature you play, she has an answer open on the table.',
    aiDeck: deck([['sproutling', 2], ['thornback', 2], ['grove-stag', 3], ['elder-treant', 2], ['verdant-bloom', 2], ['comet-knight', 2], ['void-sphinx', 1], ['ember-bolt', 2], ['lantern-wisp', 2], ['starfall', 1], ['rally-banner', 1]]),
  },
  {
    name: 'The Drowned Stair', realm: 2, foe: 'Captain Rime', aiHp: 32, aiSkill: 0.92,
    reward: 'draft', intro: 'Rime floods the board, then surges it clean. Do not overcommit your creatures.',
    aiDeck: deck([['puddle-sprite', 3], ['mist-oracle', 2], ['reef-serpent', 3], ['tidecaller', 2], ['tidal-surge', 3], ['leviathan-pup', 2], ['clockwork-owl', 2], ['shatterlight', 2], ['gear-golem', 1]]),
  },
  {
    name: 'Vault of Nine Lanterns', realm: 2, foe: 'The Lantern Keeper', aiHp: 44, aiSkill: 0.97, boss: true,
    reward: 'crown', intro: 'BOSS. At half health the Keeper enrages: +1 attack to his creatures and extra draws. Take the Nine Lanterns.',
    aiDeck: deck([['lantern-wisp', 3], ['comet-knight', 2], ['void-sphinx', 2], ['starfall', 2], ['phoenix-herald', 2], ['leviathan-pup', 1], ['elder-treant', 1], ['ember-bolt', 2], ['tidal-surge', 1], ['shatterlight', 2], ['rally-banner', 1], ['mist-oracle', 1]]),
  },
];

export const RELICS = {
  'ember-heart':      { name: 'Ember Heart',      icon: 'flame', text: '+6 max hero health, heal 6 now.' },
  'deep-pockets':     { name: 'Deep Pockets',     icon: 'star',  text: 'Your energy cap rises to 9.' },
  'swift-boots':      { name: 'Swift Boots',      icon: 'leaf',  text: 'The first creature you play each turn has Swift.' },
  'war-banner':       { name: 'War Banner',       icon: 'flame', text: 'Your creatures enter with +1 attack.' },
  'tide-charm':       { name: 'Tide Charm',       icon: 'drop',  text: 'Heal your hero 2 at the start of your turn.' },
  'star-lens':        { name: 'Star Lens',        icon: 'star',  text: 'Start each duel with an extra card.' },
  'thorn-crown':      { name: 'Thorn Crown',      icon: 'leaf',  text: 'Enemy creatures take 1 when they attack yours.' },
  'ember-heart-sigil':{ name: 'Ashen Sigil',      icon: 'flame', text: 'Heal 1 whenever one of your creatures falls.' },
  'coin-purse':       { name: 'Coin Purse',       icon: 'star',  text: 'Gain 60 coins now; victories pay double.' },
};

export function endlessStage(depth) {
  const base = STAGES[Math.min(depth - 1, STAGES.length - 1)];
  return {
    name: `Descent ${depth} — ${base.name}`, realm: base.realm,
    foe: depth > 6 ? `${base.foe} returns` : base.foe,
    aiHp: base.aiHp + Math.max(0, depth - 6) * 4,
    aiSkill: Math.min(0.99, base.aiSkill + Math.max(0, depth - 6) * 0.02),
    boss: depth % 6 === 0, reward: depth % 3 === 0 ? 'relic' : 'draft',
    intro: 'The stair only goes down. How deep can your deck dive?',
    aiDeck: base.aiDeck.slice(),
  };
}
