// engine.js — pure duel rules for Tidebound (no DOM): turns, energy, combat,
// suit advantage, keywords, relics, fatigue, and the opponent AI.
// Every action returns events so the renderer can animate what happened.

import { CARDS, SUITS } from './cards.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let uidCounter = 1;
const nextUid = () => uidCounter++;

function makeSide(deckIds, hp, rand) {
  const deck = deckIds.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return {
    hp, maxHp: hp, energy: 0, maxEnergy: 0, fatigue: 0,
    deck, hand: [], board: [], playedThisTurn: 0,
  };
}

export function createDuel(opts) {
  const rand = mulberry32(opts.seed ?? 1);
  const state = {
    rand, turn: 0, active: 'player', phase: 'play', winner: null,
    relics: opts.relics ?? [], aiSkill: opts.aiSkill ?? 0.85,
    boss: !!opts.boss, enraged: false, log: [],
    player: makeSide(opts.playerDeck, opts.playerHp ?? 24, rand),
    ai: makeSide(opts.aiDeck, opts.aiHp ?? 20, rand),
  };
  const opening = state.relics.includes('star-lens') ? 5 : 4;
  for (let i = 0; i < opening; i++) drawCard(state, 'player', []);
  for (let i = 0; i < 5; i++) drawCard(state, 'ai', []); // open table, one extra card
  beginTurn(state, 'player', []);
  return state;
}

export const other = (side) => (side === 'player' ? 'ai' : 'player');
export const suitBeats = (a, b) => SUITS[a]?.beats === b;

function log(state, msg) { state.log.push(msg); if (state.log.length > 40) state.log.shift(); }

export function drawCard(state, side, events) {
  const s = state[side];
  if (s.deck.length === 0) {
    s.fatigue += 1; s.hp -= s.fatigue;
    events.push({ type: 'fatigue', side, dmg: s.fatigue });
    log(state, `${side === 'player' ? 'You' : 'Opponent'} take ${s.fatigue} fatigue.`);
    checkEnd(state, events);
    return null;
  }
  if (s.hand.length >= 9) { s.deck.pop(); events.push({ type: 'burn', side }); return null; }
  const id = s.deck.pop();
  const inst = { uid: nextUid(), id };
  s.hand.push(inst);
  events.push({ type: 'draw', side, uid: inst.uid });
  return inst;
}

export function beginTurn(state, side, events) {
  const s = state[side];
  state.active = side;
  if (side === 'player') state.turn += 1;
  const cap = 8 + (side === 'player' && state.relics.includes('deep-pockets') ? 1 : 0);
  s.maxEnergy = Math.min(cap, s.maxEnergy + 1);
  if (state.turn === 1 && side === 'player') s.maxEnergy = Math.max(s.maxEnergy, 2);
  s.energy = s.maxEnergy;
  s.playedThisTurn = 0;
  for (const c of s.board) c.canAttack = true;
  if (side === 'player' && state.relics.includes('tide-charm')) healHero(state, 'player', 2, events);
  if (side === 'ai' && state.enraged) drawCard(state, 'ai', events);
  if (!(state.turn === 1 && side === 'player')) drawCard(state, side, events);
  events.push({ type: 'turn', side, turn: state.turn });
}

function healHero(state, side, amount, events) {
  const s = state[side];
  const healed = Math.min(amount, s.maxHp - s.hp);
  if (healed > 0) { s.hp += healed; events.push({ type: 'heal', side, amount: healed }); }
  return healed;
}

function damageHero(state, side, amount, events) {
  state[side].hp -= amount;
  events.push({ type: 'face-dmg', side, dmg: amount });
  checkEnd(state, events);
}

function checkEnd(state, events) {
  if (state.phase === 'over') return;
  if (state.ai.hp <= 0 && state.player.hp <= 0) state.winner = 'player'; // attacker wins ties
  else if (state.ai.hp <= 0) state.winner = 'player';
  else if (state.player.hp <= 0) state.winner = 'ai';
  if (state.winner) { state.phase = 'over'; events.push({ type: 'end', winner: state.winner }); }
  if (state.boss && !state.enraged && state.ai.hp > 0 && state.ai.hp <= state.ai.maxHp / 2) {
    state.enraged = true;
    for (const c of state.ai.board) c.atk += 1;
    events.push({ type: 'enrage' });
    log(state, 'The Lantern Keeper ENRAGES: his creatures gain +1 attack and he draws extra cards!');
  }
}

function killCheck(state, events) {
  for (const side of ['player', 'ai']) {
    const s = state[side];
    for (const c of s.board.filter((x) => x.hp <= 0)) {
      events.push({ type: 'death', side, uid: c.uid, id: c.id });
      log(state, `${CARDS[c.id].name} falls.`);
      if (side === 'player' && state.relics.includes('ember-heart-sigil')) healHero(state, 'player', 1, events);
    }
    s.board = s.board.filter((x) => x.hp > 0);
  }
}

export function legalTargets(state, side, cardId) {
  const card = CARDS[cardId];
  const foe = other(side);
  if (card.kind === 'creature') return state[side].board.length < 5 ? ['board'] : [];
  switch (card.target) {
    case 'none': return ['none'];
    case 'all-enemy': return state[foe].board.length ? ['all-enemy'] : [];
    case 'friendly': return state[side].board.map((c) => c.uid);
    case 'any': return [...state[foe].board.map((c) => c.uid), ...state[side].board.map((c) => c.uid), 'face', 'own-face'];
    default: return [];
  }
}

export function canPlay(state, side, handIdx) {
  if (state.phase !== 'play' || state.active !== side) return false;
  const inst = state[side].hand[handIdx];
  if (!inst) return false;
  const card = CARDS[inst.id];
  if (card.cost > state[side].energy) return false;
  return legalTargets(state, side, inst.id).length > 0;
}

export function playCard(state, side, handIdx, target) {
  const events = [];
  if (!canPlay(state, side, handIdx)) return events;
  const s = state[side];
  const foe = other(side);
  const [inst] = s.hand.splice(handIdx, 1);
  const card = CARDS[inst.id];
  s.energy -= card.cost;
  s.playedThisTurn += 1;
  events.push({ type: 'play', side, uid: inst.uid, id: inst.id });
  log(state, `${side === 'player' ? 'You play' : 'Opponent plays'} ${card.name}.`);

  if (card.kind === 'creature') {
    let atk = card.atk + (side === 'player' && state.relics.includes('war-banner') ? 1 : 0);
    if (side === 'ai' && state.enraged) atk += 1;
    const swift = card.kw.includes('swift') ||
      (side === 'player' && state.relics.includes('swift-boots') && s.playedThisTurn === 1);
    s.board.push({
      uid: inst.uid, id: inst.id, atk, hp: card.hp, maxHp: card.hp,
      suit: card.suit, kw: card.kw.slice(), canAttack: swift,
    });
    if (card.kw.includes('draw')) drawCard(state, side, events);
    return events;
  }

  // spells
  if (card.target === 'all-enemy') {
    for (const c of state[foe].board) {
      const bonus = suitBeats(card.suit, c.suit) ? 1 : 0;
      c.hp -= card.dmg + bonus;
      events.push({ type: 'dmg', side: foe, uid: c.uid, dmg: card.dmg + bonus, bonus: !!bonus });
    }
  } else if (card.target === 'any') {
    if (target === 'face') damageHero(state, foe, card.dmg, events);
    else if (target === 'own-face') damageHero(state, side, card.dmg, events);
    else {
      const owner = state[foe].board.some((c) => c.uid === target) ? foe : side;
      const c = state[owner].board.find((x) => x.uid === target);
      if (c) {
        const bonus = suitBeats(card.suit, c.suit) ? 1 : 0;
        c.hp -= card.dmg + bonus;
        events.push({ type: 'dmg', side: owner, uid: c.uid, dmg: card.dmg + bonus, bonus: !!bonus });
      }
    }
  } else if (card.target === 'friendly') {
    const c = s.board.find((x) => x.uid === target);
    if (c) { c.atk += card.buff; c.hp += card.buff; c.maxHp += card.buff; events.push({ type: 'buff', side, uid: c.uid }); }
  }
  if (card.heal) healHero(state, side, card.heal, events);
  if (card.draw) for (let i = 0; i < card.draw; i++) drawCard(state, side, events);
  killCheck(state, events);
  checkEnd(state, events);
  return events;
}

export function attackTargets(state, side) {
  const foe = other(side);
  const guards = state[foe].board.filter((c) => c.kw.includes('guard'));
  if (guards.length) return guards.map((c) => c.uid);
  return [...state[foe].board.map((c) => c.uid), 'face'];
}

export function attack(state, side, attackerUid, target) {
  const events = [];
  if (state.phase !== 'play' || state.active !== side) return events;
  const s = state[side];
  const foe = other(side);
  const atk = s.board.find((c) => c.uid === attackerUid);
  if (!atk || !atk.canAttack) return events;
  if (!attackTargets(state, side).includes(target)) return events;
  atk.canAttack = false;
  events.push({ type: 'attack', side, uid: atk.uid, target });

  if (target === 'face') {
    damageHero(state, foe, atk.atk, events);
    log(state, `${CARDS[atk.id].name} hits ${foe === 'player' ? 'you' : 'the opponent'} for ${atk.atk}.`);
    if (atk.kw.includes('leech')) healHero(state, side, atk.atk, events);
  } else {
    const def = state[foe].board.find((c) => c.uid === target);
    const bonus = suitBeats(atk.suit, def.suit) ? 1 : 0;
    const dealt = atk.atk + bonus;
    def.hp -= dealt;
    atk.hp -= def.atk;
    events.push({ type: 'dmg', side: foe, uid: def.uid, dmg: dealt, bonus: !!bonus });
    events.push({ type: 'dmg', side, uid: atk.uid, dmg: def.atk, bonus: false });
    log(state, `${CARDS[atk.id].name} strikes ${CARDS[def.id].name} for ${dealt}${bonus ? ' (suit advantage!)' : ''}.`);
    if (atk.kw.includes('leech')) healHero(state, side, dealt, events);
    if (atk.kw.includes('blast')) {
      const idx = state[foe].board.indexOf(def);
      for (const n of [state[foe].board[idx - 1], state[foe].board[idx + 1]]) {
        if (n) { n.hp -= 1; events.push({ type: 'dmg', side: foe, uid: n.uid, dmg: 1, bonus: false }); }
      }
    }
    if (foe === 'player' && state.relics.includes('thorn-crown')) {
      atk.hp -= 1;
      events.push({ type: 'dmg', side, uid: atk.uid, dmg: 1, bonus: false });
    }
  }
  killCheck(state, events);
  checkEnd(state, events);
  return events;
}

export function endTurn(state) {
  const events = [];
  if (state.phase !== 'play') return events;
  beginTurn(state, other(state.active), events);
  return events;
}

// ---- opponent AI: one action per call so the UI can animate each step ----
export function aiStep(state) {
  if (state.phase !== 'play' || state.active !== 'ai') return null;
  const ai = state.ai;
  const sloppy = state.rand() > state.aiSkill;

  // 1) play the best affordable card
  let best = null;
  for (let i = 0; i < ai.hand.length; i++) {
    if (!canPlay(state, 'ai', i)) continue;
    const card = CARDS[ai.hand[i].id];
    let score = card.cost * 2 + (card.atk ?? 0) + (card.hp ?? 0);
    if (card.kind === 'spell') {
      if (card.target === 'all-enemy') score = state.player.board.length * card.dmg * 1.6;
      else if (card.heal) score = ai.hp <= ai.maxHp - 6 ? 9 : 1;
      else if (card.target === 'friendly') score = ai.board.length ? 7 : 0;
      else score = 6;
      if (score < 4 && ai.hand.length > 2) continue; // hold weak spells
    }
    if (!best || score > best.score) best = { i, score, card };
  }
  if (best && !(sloppy && state.rand() < 0.4)) {
    const card = best.card;
    let target = legalTargets(state, 'ai', ai.hand[best.i].id)[0];
    if (card.target === 'any') {
      const killable = state.player.board
        .filter((c) => c.hp <= card.dmg + (suitBeats(card.suit, c.suit) ? 1 : 0))
        .sort((a, b) => b.atk - a.atk)[0];
      target = killable ? killable.uid : (state.player.hp <= card.dmg ? 'face' : state.player.board[0]?.uid ?? 'face');
    } else if (card.target === 'friendly') {
      target = ai.board.slice().sort((a, b) => b.atk - a.atk)[0]?.uid;
    }
    return playCard(state, 'ai', best.i, target);
  }

  // 2) attack with each ready creature: lethal > good trade > face
  const ready = ai.board.filter((c) => c.canAttack);
  if (ready.length) {
    const c = ready[0];
    const targets = attackTargets(state, 'ai');
    const faceOpen = targets.includes('face');
    const totalAtk = ready.reduce((sum, x) => sum + x.atk, 0);
    let target;
    if (faceOpen && totalAtk >= state.player.hp) target = 'face';
    else {
      const trades = state.player.board
        .filter((d) => targets.includes(d.uid))
        .map((d) => {
          const dealt = c.atk + (suitBeats(c.suit, d.suit) ? 1 : 0);
          const kills = dealt >= d.hp;
          const survives = c.hp > d.atk;
          return { d, value: (kills ? d.atk * 2 + d.hp : 0) + (kills && survives ? 6 : 0) - (survives ? 0 : c.atk) };
        })
        .filter((t) => t.value > 2)
        .sort((a, b) => b.value - a.value);
      target = trades.length && !sloppy ? trades[0].d.uid : (faceOpen ? 'face' : targets[0]);
    }
    return attack(state, 'ai', c.uid, target);
  }
  return null; // done: caller ends the AI turn
}

export function starsFor(hpLeft, maxHp) {
  if (hpLeft >= maxHp * 0.75) return 3;
  if (hpLeft >= maxHp * 0.4) return 2;
  return 1;
}
