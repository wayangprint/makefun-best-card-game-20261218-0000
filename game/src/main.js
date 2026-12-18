// main.js — Tidebound app wiring: screens, run state (campaign / endless /
// quick), click + keyboard input, AI turn pacing, event effects, screenshots.

import { CARDS, STARTER_DECK, DRAFT_POOL } from './cards.js';
import { STAGES, RELICS, endlessStage } from './campaign.js';
import { createDuel, playCard, attack, endTurn, aiStep, canPlay, legalTargets, attackTargets, starsFor, mulberry32 } from './engine.js';
import { renderTitle, renderMap, renderBattle, renderReward, renderEnd } from './render.js';
import { sfx } from './audio.js';

const stageEl = document.getElementById('stage');
const save = JSON.parse(localStorage.getItem('tidebound') ?? '{}');

const app = {
  screen: 'title', run: null, stage: STAGES[0], duel: null,
  selectedHand: null, selectedAttacker: null, targets: null, hint: '',
  busy: false, muted: false, reward: null, endKind: '', endDetail: '', endStars: 3,
  records: '',
};
function refreshRecords() {
  const bits = [];
  if (save.campaignWins) bits.push(`🏮 Voyages completed: ${save.campaignWins}`);
  if (save.bestDepth) bits.push(`∞ Deepest descent: ${save.bestDepth}`);
  if (save.bestStars) bits.push(`★ Best voyage: ${save.bestStars}/18 stars`);
  app.records = bits.join(' &nbsp;·&nbsp; ') || 'No voyages yet — the lanterns are waiting.';
}
refreshRecords();

function fit() {
  const k = Math.min(innerWidth / 1280, innerHeight / 720);
  stageEl.style.transform = `scale(${k})`;
}
addEventListener('resize', fit); fit();

function render() {
  stageEl.innerHTML =
    app.screen === 'title' ? renderTitle(app) :
    app.screen === 'map' ? renderMap(app) :
    app.screen === 'battle' ? renderBattle(app) :
    app.screen === 'reward' ? renderReward(app) : renderEnd(app);
  if (app.screen === 'win') confetti();
}

function confetti() {
  const c = document.createElement('canvas');
  c.className = 'confetti'; c.width = 1280; c.height = 720;
  stageEl.appendChild(c);
  const g = c.getContext('2d');
  const rand = mulberry32(7);
  const parts = Array.from({ length: 130 }, () => ({
    x: rand() * 1280, y: -20 - rand() * 300, v: 1.6 + rand() * 2.6,
    s: 5 + rand() * 7, hue: [35, 200, 120, 280][Math.floor(rand() * 4)], r: rand() * 6.28,
  }));
  const t0 = performance.now();
  (function frame(t) {
    g.clearRect(0, 0, 1280, 720);
    for (const p of parts) {
      p.y += p.v; p.r += 0.05; p.x += Math.sin(p.r) * 1.4;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r);
      g.fillStyle = `hsl(${p.hue} 90% 62%)`; g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.62);
      g.restore();
    }
    if (t - t0 < 3400 && c.isConnected) requestAnimationFrame(frame);
  })(t0);
}

// ---- effects from engine events ----
function floatAt(selector, text, color) {
  const el = stageEl.querySelector(selector);
  if (!el) return;
  const sr = stageEl.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const k = sr.width / 1280;
  const span = document.createElement('span');
  span.className = 'float-num';
  span.textContent = text;
  span.style.color = color;
  span.style.left = `${(r.left - sr.left + r.width / 2) / k}px`;
  span.style.top = `${(r.top - sr.top) / k - 8}px`;
  stageEl.appendChild(span);
  setTimeout(() => span.remove(), 1050);
}

function playEvents(events) {
  for (const e of events) {
    if (e.type === 'play') sfx.play();
    else if (e.type === 'attack') sfx.attack();
    else if (e.type === 'dmg') { sfx.hurt(); floatAt(`[data-uid="${e.uid}"]`, `-${e.dmg}${e.bonus ? ' ✦' : ''}`, e.bonus ? '#ffd94d' : '#ff7b7b'); }
    else if (e.type === 'face-dmg') { sfx.hurt(); floatAt(`[data-hero="${e.side}"]`, `-${e.dmg}`, '#ff5d5d'); }
    else if (e.type === 'heal') { sfx.heal(); floatAt(`[data-hero="${e.side}"]`, `+${e.amount}`, '#57d95e'); }
    else if (e.type === 'buff') sfx.buff();
    else if (e.type === 'death') sfx.death();
    else if (e.type === 'enrage') { sfx.enrage(); app.hint = '♛ THE KEEPER ENRAGES!'; setTimeout(() => { app.hint = ''; render(); }, 2200); }
    else if (e.type === 'draw' && e.side === 'player') sfx.deal();
  }
}

function clearSelection() { app.selectedHand = null; app.selectedAttacker = null; app.targets = null; app.hint = ''; }

// ---- run / duel setup ----
function newRun(mode) {
  app.run = {
    mode, stageIdx: 0, depth: 1, deck: STARTER_DECK.slice(),
    relics: [], coins: 0, hpBonus: 0, stars: {},
  };
  if (mode === 'campaign') { app.screen = 'map'; render(); }
  else if (mode === 'endless') startDuel(endlessStage(1));
  else startDuel({ ...STAGES[3], name: 'Quick Duel — Canopy Court', reward: 'none' });
}

function startDuel(stage) {
  app.stage = stage;
  const run = app.run;
  app.duel = createDuel({
    playerDeck: run.deck, aiDeck: stage.aiDeck,
    playerHp: 24 + run.hpBonus, aiHp: stage.aiHp,
    relics: run.relics, aiSkill: stage.aiSkill, boss: stage.boss,
    seed: (Date.now() % 2147483647) || 1,
  });
  clearSelection();
  app.busy = false;
  app.screen = 'battle';
  render();
}

function finishDuel() {
  const d = app.duel;
  const run = app.run;
  if (d.winner === 'player') {
    sfx.win();
    app.endStars = starsFor(d.player.hp, d.player.maxHp);
    const pay = (20 + app.endStars * 10) * (run.relics.includes('coin-purse') ? 2 : 1);
    run.coins += pay;
    if (run.mode === 'campaign') {
      run.stars[run.stageIdx] = Math.max(run.stars[run.stageIdx] ?? 0, app.endStars);
      if (app.stage.boss) {
        app.endKind = 'campaign';
        save.campaignWins = (save.campaignWins ?? 0) + 1;
        save.bestStars = Math.max(save.bestStars ?? 0, Object.values(run.stars).reduce((a, b) => a + b, 0));
        localStorage.setItem('tidebound', JSON.stringify(save)); refreshRecords();
      } else {
        app.endKind = 'stage';
        app.endDetail = `${app.stage.foe} yields the lantern. You kept ${d.player.hp} health and earned ${pay} coins.`;
      }
    } else if (run.mode === 'endless') {
      app.endKind = 'stage';
      app.endDetail = `Descent ${run.depth} cleared with ${d.player.hp} health left. +${pay} coins. The stair goes deeper…`;
      save.bestDepth = Math.max(save.bestDepth ?? 0, run.depth);
      localStorage.setItem('tidebound', JSON.stringify(save)); refreshRecords();
    } else {
      app.endKind = 'quick';
      app.endDetail = `You out-read ${app.stage.foe} with ${d.player.hp} health to spare. +${pay} coins.`;
    }
    app.screen = 'win';
  } else {
    sfx.lose();
    app.endDetail = run.mode === 'endless'
      ? `The descent ends at depth ${run.depth}. ${app.stage.foe} keeps the lantern — this time.`
      : `${app.stage.foe} snuffs your lantern on turn ${d.turn}. Retry with the same deck and relics, or start a new voyage.`;
    app.screen = 'loss';
  }
  render();
}

function offerReward() {
  const run = app.run;
  const kind = app.stage.reward === 'relic' ? 'relic' : 'draft';
  const rand = mulberry32(Date.now() % 2147483647);
  const pool = kind === 'relic'
    ? Object.keys(RELICS).filter((r) => !run.relics.includes(r))
    : DRAFT_POOL.slice();
  const options = [];
  while (options.length < 3 && pool.length) options.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  app.reward = { kind, options };
  app.screen = 'reward';
  render();
}

function claimReward(i) {
  const run = app.run;
  const pick = app.reward.options[i];
  if (app.reward.kind === 'relic') {
    run.relics.push(pick);
    if (pick === 'ember-heart') run.hpBonus += 6;
    if (pick === 'coin-purse') run.coins += 60;
  } else run.deck.push(pick);
  sfx.buff();
  if (run.mode === 'campaign') { run.stageIdx += 1; app.screen = 'map'; render(); }
  else { run.depth += 1; startDuel(endlessStage(run.depth)); }
}

// ---- player actions ----
function clickHand(i) {
  const d = app.duel;
  if (app.busy || d.active !== 'player' || d.phase !== 'play') return;
  if (!canPlay(d, 'player', i)) { sfx.select(); return; }
  const card = CARDS[d.player.hand[i].id];
  const targets = legalTargets(d, 'player', d.player.hand[i].id);
  if (card.kind === 'creature' || card.target === 'none' || card.target === 'all-enemy') {
    playEvents(playCard(d, 'player', i, targets[0]));
    clearSelection(); render(); afterPlayerAction();
  } else {
    app.selectedHand = i; app.selectedAttacker = null; app.targets = targets;
    app.hint = card.target === 'friendly' ? `Choose a creature to bless with ${card.name}` : `Choose a target for ${card.name}`;
    sfx.select(); render();
  }
}

function clickCreature(side, uid) {
  const d = app.duel;
  if (app.busy || d.active !== 'player' || d.phase !== 'play') return;
  if (app.targets?.includes(uid)) {
    if (app.selectedHand !== null) playEvents(playCard(d, 'player', app.selectedHand, uid));
    else if (app.selectedAttacker !== null) playEvents(attack(d, 'player', app.selectedAttacker, uid));
    clearSelection(); render(); afterPlayerAction();
    return;
  }
  if (side === 'player') {
    const c = d.player.board.find((x) => x.uid === uid);
    if (c?.canAttack) {
      app.selectedAttacker = uid; app.selectedHand = null;
      app.targets = attackTargets(d, 'player');
      const guards = d.ai.board.some((x) => x.kw.includes('guard'));
      app.hint = guards ? 'A Guard blocks the way — attack it first!' : `${CARDS[c.id].name} ready: pick a target, or the rival's face.`;
      sfx.select(); render();
    }
  }
}

function clickHero(side) {
  const d = app.duel;
  if (app.busy || !app.targets) return;
  const key = side === 'ai' ? 'face' : 'own-face';
  if (!app.targets.includes(key)) return;
  if (app.selectedHand !== null) playEvents(playCard(d, 'player', app.selectedHand, key));
  else if (app.selectedAttacker !== null && key === 'face') playEvents(attack(d, 'player', app.selectedAttacker, 'face'));
  clearSelection(); render(); afterPlayerAction();
}

function afterPlayerAction() {
  if (app.duel.phase === 'over') setTimeout(finishDuel, 900);
}

function doEndTurn() {
  const d = app.duel;
  if (app.busy || d.active !== 'player' || d.phase !== 'play') return;
  clearSelection();
  playEvents(endTurn(d));
  app.busy = true;
  render();
  const step = () => {
    if (d.phase === 'over') { app.busy = false; finishDuel(); return; }
    const events = aiStep(d);
    if (events === null) {
      playEvents(endTurn(d));
      app.busy = false;
      sfx.turn();
      render();
      if (d.phase === 'over') setTimeout(finishDuel, 700);
      return;
    }
    render();
    playEvents(events);
    setTimeout(step, 720);
  };
  setTimeout(step, 650);
}

// ---- input ----
stageEl.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) { if (app.screen === 'battle') { clearSelection(); render(); } return; }
  const a = el.dataset.action;
  if (a === 'mode') newRun(el.dataset.mode);
  else if (a === 'title') { app.screen = 'title'; render(); }
  else if (a === 'stage') startDuel(STAGES[Number(el.dataset.i)]);
  else if (a === 'hand') clickHand(Number(el.dataset.i));
  else if (a === 'creature') clickCreature(el.dataset.side, Number(el.dataset.uid));
  else if (a === 'hero') clickHero(el.dataset.side);
  else if (a === 'end-turn') doEndTurn();
  else if (a === 'mute') { app.muted = sfx.toggleMute(); render(); }
  else if (a === 'quit-duel') { app.duel.winner = 'ai'; app.duel.phase = 'over'; finishDuel(); }
  else if (a === 'claim-reward') offerReward();
  else if (a === 'reward') claimReward(Number(el.dataset.i));
  else if (a === 'retry') {
    if (app.run.mode === 'campaign') startDuel(STAGES[app.run.stageIdx]);
    else startDuel(endlessStage(app.run.depth));
  }
});

// Fullscreen toggle (F): the duel board reads best edge-to-edge, and the
// hosted copy on makefun.gg is framed, so ask the document element — never
// assume the frame grants it; a refused request just leaves the page as-is.
function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else document.documentElement.requestFullscreen().catch(() => {});
}

addEventListener('keydown', (ev) => {
  if (app.screen === 'battle') {
    if (ev.key >= '1' && ev.key <= '9') clickHand(Number(ev.key) - 1);
    else if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); doEndTurn(); }
    else if (ev.key === 'Escape') { clearSelection(); render(); }
    else if (ev.key.toLowerCase() === 'm') { app.muted = sfx.toggleMute(); render(); }
    else if (ev.key.toLowerCase() === 'f') toggleFullscreen();
  } else if (ev.key === 'Enter' && app.screen === 'title') newRun('campaign');
  else if (ev.key.toLowerCase() === 'f') toggleFullscreen();
});

// ---- deterministic screenshot staging (?shot=battle|title|win|loss) ----
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  app.run = { mode: 'campaign', stageIdx: 5, depth: 1, deck: STARTER_DECK.slice(), relics: ['war-banner', 'tide-charm', 'swift-boots'], coins: 140, hpBonus: 6, stars: { 0: 3, 1: 3, 2: 2, 3: 3, 4: 2 } };
  if (shot === 'title') { app.screen = 'title'; }
  else if (shot === 'win') {
    app.stage = STAGES[5]; app.endKind = 'campaign'; app.endStars = 3; app.screen = 'win';
  } else if (shot === 'loss') {
    app.stage = STAGES[5]; app.run.stageIdx = 5;
    app.endDetail = 'The Lantern Keeper snuffs your lantern on turn 11. Retry with the same deck and relics, or start a new voyage.';
    app.screen = 'loss';
  } else {
    app.stage = STAGES[5];
    const d = createDuel({
      playerDeck: STARTER_DECK, aiDeck: STAGES[5].aiDeck, playerHp: 30, aiHp: 44,
      relics: app.run.relics, aiSkill: 0.97, boss: true, seed: 42,
    });
    // stage a rich mid-duel board by hand from real card data
    const mk = (id, canAttack) => ({ uid: 9000 + Math.floor(Math.random() * 0) + mk.n++, id, atk: CARDS[id].atk, hp: CARDS[id].hp, maxHp: CARDS[id].hp, suit: CARDS[id].suit, kw: CARDS[id].kw.slice(), canAttack });
    mk.n = 1;
    d.ai.board = [mk('leviathan-pup', false), mk('void-sphinx', false), mk('lantern-wisp', false), mk('phoenix-herald', false)];
    d.ai.board[1].hp = 4;
    d.player.board = [mk('grove-stag', true), mk('thornback', true), mk('comet-knight', true), mk('magma-brute', true)];
    d.player.board[0].atk += 1; d.player.board[3].hp = 3;
    d.player.hand = ['ember-bolt', 'elder-treant', 'starfall', 'lantern-wisp', 'verdant-bloom'].map((id, i) => ({ uid: 8000 + i, id }));
    d.ai.hand = ['starfall', 'comet-knight', 'shatterlight', 'rally-banner'].map((id, i) => ({ uid: 8100 + i, id }));
    d.player.hp = 22; d.ai.hp = 19; d.enraged = true;
    d.player.energy = 7; d.player.maxEnergy = 7; d.ai.energy = 2; d.ai.maxEnergy = 8;
    d.turn = 8; d.active = 'player';
    d.log = ['The Lantern Keeper ENRAGES — his creatures gain +1 attack! Your move: suit advantage deals +1.'];
    app.duel = d;
    app.screen = 'battle';
  }
}
render();
