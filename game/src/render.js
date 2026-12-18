// render.js — all screens as DOM: title, voyage map, the open-table duel,
// reward choices, victory and defeat. Cards are big, suits are colour+shape.

import { CARDS, SUITS } from './cards.js';
import { STAGES, REALMS, RELICS } from './campaign.js';
import { canPlay } from './engine.js';

export const GLYPHS = {
  flame: '<path d="M50 4 C58 26 84 38 84 64 a34 32 0 1 1 -68 0 C16 42 34 30 38 12 C44 24 50 28 52 34 C50 22 50 12 50 4Z"/>',
  drop: '<path d="M50 4 C62 30 86 50 86 68 a36 30 0 1 1 -72 0 C14 50 38 30 50 4Z"/>',
  leaf: '<path d="M86 12 C50 14 20 34 16 78 C14 88 22 92 30 88 C66 76 86 48 86 12Z M24 84 C36 58 56 38 80 24" stroke-width="5" fill-rule="evenodd"/>',
  star: '<path d="M50 4 L61 38 L97 38 L68 59 L79 94 L50 72 L21 94 L32 59 L3 38 L39 38Z"/>',
};

export function suitIcon(suit, size = 44) {
  const s = SUITS[suit];
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" fill="${s.color}" stroke="#00000055" stroke-width="2" aria-label="${s.name}">${GLYPHS[s.glyph]}</svg>`;
}

function cardFace(id, cls, extra = '', inst = null) {
  const c = CARDS[id];
  const s = SUITS[c.suit];
  const atk = inst ? inst.atk : c.atk;
  const hp = inst ? inst.hp : c.hp;
  const hurt = inst && hp < inst.maxHp ? ' hurt' : '';
  const stats = c.kind === 'creature'
    ? `<div class="atk" title="Attack">${atk}</div><div class="chp${hurt}" title="Health">${hp}</div>` : '';
  const kw = c.kw?.length ? `<div class="kw">${c.kw.join(' · ')}</div>` : (c.kind === 'spell' ? '<div class="kw">SPELL</div>' : '');
  return `<div class="card ${cls}" ${extra} title="${c.name} — ${s.name}. ${c.text}"
    style="background:linear-gradient(165deg, ${s.color} 0%, ${s.deep} 78%)">
    <div class="cost" title="Energy cost">${c.cost}</div>
    <div class="cname">${c.name}</div>
    <div class="art" style="background:radial-gradient(circle at 50% 42%, #ffffff38, #00000055)">${suitIcon(c.suit, cls === 'mini-card' ? 30 : 46)}</div>
    ${kw}<div class="ctext">${c.text}</div>${stats}</div>`;
}

export function renderTitle(app) {
  const lanterns = Array.from({ length: 9 }, () => '<div class="lantern"></div>').join('');
  const nodes = STAGES.map((st, i) => `
    ${i ? '<div class="path-link"></div>' : ''}
    <div class="node" style="background:${REALMS[st.realm].hue};position:relative">${st.boss ? '♛' : i + 1}<small>${st.foe}</small></div>`).join('');
  return `<div class="title-screen">
    <div class="lanterns">${lanterns}</div>
    <h1 class="logo">TIDEBOUND</h1>
    <div class="tagline">Duel of the Nine Lanterns — an open-table card duel. Your rival's hand is face-up: read it, counter it.</div>
    <div class="mode-row">
      <button class="mode-card" data-action="mode" data-mode="campaign"><h2>⚔ Campaign Voyage</h2>
        <p>Six duels across three realms — Ember Coast, Verdant Hollow, Tide Vault — drafting cards and choosing relics until the Lantern Keeper boss.</p></button>
      <button class="mode-card" data-action="mode" data-mode="endless"><h2>∞ Endless Descent</h2>
        <p>The stair only goes down. Rivals return stronger every loop; draft and relic your way as deep as your deck can dive.</p></button>
      <button class="mode-card" data-action="mode" data-mode="quick"><h2>◆ Quick Duel</h2>
        <p>One duel, right now, against a rival of your chosen strength. Learn the suits: Ember burns Verdant, Verdant drinks Tide, Tide quenches Ember.</p></button>
    </div>
    <div class="realm-strip">${nodes}</div>
    <div class="howto"><span><b>Click / 1–9</b> play a card</span><span><b>Click a glowing creature</b> then its target to attack</span>
      <span><b>Space</b> end turn</span><span><b>Guard</b> must be attacked first</span><span><b>Suit advantage</b> +1 damage</span></div>
    <div class="records">${app.records}</div>
  </div>`;
}

export function renderMap(app) {
  const run = app.run;
  const nodes = STAGES.map((st, i) => {
    const done = i < run.stageIdx;
    const current = i === run.stageIdx;
    const stars = run.stars[i] ? '★'.repeat(run.stars[i]) + '☆'.repeat(3 - run.stars[i]) : '';
    return `<button class="map-node ${done ? 'done' : ''} ${current ? 'current' : ''} ${!done && !current ? 'locked' : ''}"
      data-action="stage" data-i="${i}" ${current ? '' : 'disabled'}>
      <div class="orb" style="background:${REALMS[st.realm].hue}">${st.boss ? '♛' : i + 1}</div>
      <h3>${st.name}</h3><p>${REALMS[st.realm].name}</p><p>vs <b>${st.foe}</b></p>
      <p>♥ ${st.aiHp}${st.boss ? ' · BOSS' : ''}</p><div class="stars">${stars}</div></button>`;
  }).join('');
  const relics = run.relics.map((r) => `<span class="relic-chip" title="${RELICS[r].text}">✦ ${RELICS[r].name}</span>`).join('') || '<span class="relic-chip">No relics yet — win duels to earn them</span>';
  return `<div class="screen">
    <h1>The Voyage</h1>
    <div class="sub">${STAGES[run.stageIdx]?.intro ?? ''}</div>
    <div class="map-nodes">${nodes}</div>
    <div class="run-bar"><span>🃏 Deck: <b>${run.deck.length} cards</b></span><span>♥ Hero: <b>${24 + run.hpBonus}</b></span><span>🪙 Coins: <b>${run.coins}</b></span></div>
    <div class="relic-row">${relics}</div>
    <div class="center-btns"><button class="btn" data-action="stage" data-i="${run.stageIdx}">⚔ Duel ${STAGES[run.stageIdx].foe}</button>
    <button class="btn ghost" data-action="title">Abandon voyage</button></div>
  </div>`;
}

function heroPanel(app, side) {
  const d = app.duel;
  const s = d[side];
  const isFoe = side === 'ai';
  const name = isFoe ? app.stage.foe : 'You, the Lanternbearer';
  const face = isFoe ? (app.stage.boss ? '♛' : '◉') : '✦';
  const targetable = app.targets?.includes('face') && isFoe || app.targets?.includes('own-face') && !isFoe;
  return `<div class="hero ${targetable ? 'targetable' : ''}" data-hero="${side}" data-action="hero" data-side="${side}">
    <div class="face">${face}</div>
    <div><div class="name">${name}${isFoe && d.enraged ? ' — ENRAGED' : ''}</div>
    <div class="energy">⚡ ${s.energy}/${s.maxEnergy} energy · 🃏 ${s.deck.length} in deck</div></div>
    <div class="hp">♥ ${s.hp}<small>/${s.maxHp}</small></div></div>`;
}

function boardRow(app, side) {
  const d = app.duel;
  return d[side].board.map((c) => {
    const ready = side === 'player' && c.canAttack && d.active === 'player' && d.phase === 'play';
    const targetable = app.targets?.includes(c.uid);
    const cls = ['board-card', ready ? 'ready' : '', side === 'player' && !c.canAttack ? 'sleeping' : '',
      app.selectedAttacker === c.uid ? 'selected' : '', targetable ? 'targetable' : '',
      targetable && side === 'player' ? 'friendly-target' : ''].join(' ');
    return cardFace(c.id, cls, `data-action="creature" data-side="${side}" data-uid="${c.uid}"`, c);
  }).join('');
}

export function renderBattle(app) {
  const d = app.duel;
  const realm = REALMS[app.stage.realm];
  const foeHand = d.ai.hand.map((inst) => cardFace(inst.id, 'mini-card')).join('');
  const myHand = d.player.hand.map((inst, i) => {
    const playable = canPlay(d, 'player', i) && !app.busy;
    const cls = ['hand-card', playable ? 'playable' : 'unplayable', app.selectedHand === i ? 'selected' : ''].join(' ');
    return cardFace(inst.id, cls, `data-action="hand" data-i="${i}"`);
  }).join('');
  const lastLog = d.log[d.log.length - 1] ?? '';
  const hint = app.hint ? `<div class="hint-bar">${app.hint}</div>` : '';
  return `<div class="battle" style="background:${realm.sky}">
    <div class="topbar"><span class="stage-name">${app.stage.name}</span><span style="color:${realm.hue}">● ${realm.name}</span>
      <span>Turn ${d.turn}</span><span>${d.active === 'player' ? 'Your move' : 'Rival is thinking…'}</span>
      <span class="spacer"></span><span>🪙 ${app.run.coins}</span>
      <button class="icon-btn" data-action="mute">${app.muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
      <button class="icon-btn" data-action="quit-duel">✕ Concede</button></div>
    <div class="foe-row">${heroPanel(app, 'ai')}<div class="hand" title="The rival's open hand">${foeHand}</div>
      <div><div class="deck-pile">${d.ai.deck.length}</div><div class="deck-count">rival deck</div></div></div>
    <div class="board">${boardRow(app, 'ai')}</div>
    <div class="midbar"><div class="log-line">${lastLog}</div>
      <button class="btn end-turn" data-action="end-turn" ${d.active !== 'player' || app.busy || d.phase !== 'play' ? 'disabled' : ''}>End Turn ⏎</button></div>
    <div class="board">${boardRow(app, 'player')}</div>
    <div class="my-row">${heroPanel(app, 'player')}<div class="hand">${myHand}</div>
      <div><div class="deck-pile">${d.player.deck.length}</div><div class="deck-count">your deck</div></div></div>
    ${hint}</div>`;
}

export function renderReward(app) {
  const { kind, options } = app.reward;
  const title = kind === 'relic' ? 'Choose a Relic' : 'Draft a Card';
  const sub = kind === 'relic'
    ? 'The lanterns offer power. Pick one — the voyage only gets harder.'
    : 'Add one card to your deck for the duels ahead. Pick the one your deck is missing.';
  const choices = options.map((opt, i) => kind === 'relic'
    ? `<button class="relic-choice choice" data-action="reward" data-i="${i}">
        ${suitIconByGlyph(RELICS[opt].icon)}<h3>${RELICS[opt].name}</h3><p>${RELICS[opt].text}</p></button>`
    : `<div class="choice" data-action="reward" data-i="${i}">${cardFace(opt, 'choice-card')}</div>`).join('');
  return `<div class="screen"><h1>✦ ${title}</h1><div class="sub">${sub}</div>
    <div class="choice-row">${choices}</div>
    <div class="run-bar"><span>🃏 Deck: <b>${app.run.deck.length}</b></span><span>🪙 <b>${app.run.coins}</b></span>
    <span>Relics: <b>${app.run.relics.length}</b></span></div></div>`;
}

function suitIconByGlyph(glyph) {
  const suit = Object.keys(SUITS).find((k) => SUITS[k].glyph === glyph) ?? 'star';
  return suitIcon(suit, 64);
}

export function renderEnd(app) {
  const win = app.screen === 'win';
  const run = app.run;
  const totalStars = Object.values(run.stars).reduce((a, b) => a + b, 0);
  const relics = run.relics.map((r) => `<span class="relic-chip">✦ ${RELICS[r].name}</span>`).join('');
  const headline = win
    ? (app.endKind === 'campaign' ? 'THE NINE LANTERNS ARE YOURS' : 'VICTORY')
    : 'THE LANTERNS GO DARK';
  const detail = win
    ? (app.endKind === 'campaign'
      ? `The Keeper bows. Every lantern on the coast burns for you. ★ ${totalStars}/18 stars · 🪙 ${run.coins} coins · deck of ${run.deck.length}.`
      : app.endDetail)
    : app.endDetail;
  return `<div class="screen">
    <div class="big-result ${win ? 'win-glow' : 'lose-glow'}">${win ? '🏮' : '🌑'}</div>
    <h1 class="${win ? 'win-glow' : 'lose-glow'}" style="font-size:56px">${headline}</h1>
    <div class="sub" style="font-size:21px">${detail}</div>
    <div class="stars" style="text-align:center;font-size:34px">${win ? '★'.repeat(Math.min(3, app.endStars ?? 3)) + '☆'.repeat(3 - Math.min(3, app.endStars ?? 3)) : ''}</div>
    <div class="relic-row">${relics}</div>
    <div class="center-btns">
      ${win && app.endKind === 'stage' ? '<button class="btn" data-action="claim-reward">Claim your reward ✦</button>' : ''}
      ${!win && run.mode !== 'quick' ? '<button class="btn" data-action="retry">↻ Retry this duel</button>' : ''}
      ${win && run.mode === 'endless' ? '<button class="btn" data-action="claim-reward">Descend deeper ↓</button>' : ''}
      <button class="btn ${win && app.endKind !== 'campaign' ? 'ghost' : ''}" data-action="title">Title screen</button>
      ${win && app.endKind === 'campaign' ? '<button class="btn ghost" data-action="mode" data-mode="endless">∞ Endless Descent</button>' : ''}
    </div></div>`;
}
