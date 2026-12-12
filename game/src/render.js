// Rendering: builds the whole screen as HTML from run state. Buttons carry
// data-action attributes; main.js listens once and routes every click, so
// this file never wires events and combat.js never touches the DOM.

import {
  GAME_TITLE, GAME_TAGLINE, STATUS_LABELS, STATUS_HINTS,
  NODE_KIND_LABELS, NODE_KIND_GLYPHS, INTENT_GLYPHS,
} from "./config.js";
import {
  cardDefinition, cardEffect, cardDisplayName, describeCardEffect, makeCardInstance,
} from "./cards.js";
import { RELICS_BY_ID } from "./relics.js";
import { availableNodeIds, findNode } from "./map.js";
import { modifiedAttackDamage } from "./combat.js";

function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
  ));
}

function hpBar(hp, maxHp, className = "") {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar ${className}"><div class="hpfill" style="width:${pct}%"></div>
    <span class="hptext">${Math.max(0, hp)} / ${maxHp}</span></div>`;
}

function statusChips(statuses) {
  const chips = Object.entries(statuses)
    .filter(([, value]) => value > 0)
    .map(([key, value]) => `<span class="chip chip-${key}" title="${esc(STATUS_HINTS[key] || "")}">${STATUS_LABELS[key]} ${value}</span>`)
    .join("");
  return chips ? `<div class="chips">${chips}</div>` : "";
}

export function cardHtml(instance, options = {}) {
  const definition = cardDefinition(instance);
  const effect = cardEffect(instance);
  const classes = ["card", `rarity-${definition.rarity}`];
  if (options.selected) classes.push("selected");
  if (options.unplayable) classes.push("unplayable");
  if (options.small) classes.push("card-small");
  const action = options.action ? `data-action="${options.action}" data-uid="${instance.uid}" data-card="${instance.cardId}"` : "";
  const hotkey = options.hotkey ? `<span class="hotkey">${options.hotkey}</span>` : "";
  return `
  <button class="${classes.join(" ")}" ${action} style="--hue:${definition.hue}"
      title="${esc(definition.name)} — ${esc(describeCardEffect(effect))}">
    <span class="card-cost">${definition.cost}</span>${hotkey}
    <span class="card-name">${esc(cardDisplayName(instance))}</span>
    <span class="card-art"><span class="card-glyph">${esc(definition.glyph)}</span></span>
    <span class="card-type">${definition.type} · ${definition.rarity}</span>
    <span class="card-text">${esc(describeCardEffect(effect))}</span>
  </button>`;
}

function relicBadges(run) {
  if (!run.relics.length) return `<span class="topbar-dim">no relics yet</span>`;
  return run.relics.map((id) => {
    const relic = RELICS_BY_ID[id];
    return `<span class="relic-badge" style="--hue:${relic.hue}" title="${esc(relic.name)} — ${esc(relic.description)}">${relic.glyph}</span>`;
  }).join("");
}

function topBar(run) {
  const floor = run.currentNodeId ? (findNode(run.map, run.currentNodeId)?.floor ?? 0) + 1 : 0;
  return `
  <header class="topbar">
    <div class="brand"><span class="brand-flame">♨</span> ${GAME_TITLE}</div>
    <div class="topbar-stats">
      <span class="stat stat-hp" title="Health">♥ ${Math.max(0, run.hp)}/${run.maxHp}</span>
      <span class="stat stat-embers" title="Embers — shop currency">⬢ ${run.embers}</span>
      <span class="stat" title="Floor">Floor ${floor}/9</span>
      <span class="stat relic-row">${relicBadges(run)}</span>
    </div>
    <div class="topbar-actions">
      <button data-action="deck" title="View deck">Deck ${run.deck.length}</button>
      <button data-action="help" title="How to play (H)">? Help</button>
      <button data-action="mute" title="Toggle sound">${run.muted ? "Sound off" : "Sound on"}</button>
    </div>
  </header>`;
}

function keeperArt() {
  return `
  <svg class="keeper-svg" viewBox="0 0 180 210" aria-hidden="true">
    <defs><radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffe9a8"/><stop offset="45%" stop-color="#ffb347" stop-opacity=".85"/>
      <stop offset="100%" stop-color="#ffb347" stop-opacity="0"/></radialGradient></defs>
    <circle cx="132" cy="104" r="58" fill="url(#lampGlow)"/>
    <path d="M48 202 L62 84 Q66 52 88 52 Q110 52 114 84 L128 202 Q88 188 48 202Z" fill="#2b3a67"/>
    <path d="M62 84 Q88 70 114 84 L118 150 Q88 138 58 150Z" fill="#35477e"/>
    <circle cx="88" cy="66" r="17" fill="#f2c99a"/>
    <path d="M68 68 Q70 40 88 40 Q106 40 108 68 Q100 54 88 54 Q76 54 68 68Z" fill="#1d2748"/>
    <path d="M64 52 L88 22 L112 52 Q88 42 64 52Z" fill="#f0a13e"/>
    <circle cx="81" cy="67" r="2.4" fill="#1d2138"/><circle cx="95" cy="67" r="2.4" fill="#1d2138"/>
    <path d="M82 77 Q88 81 94 77" stroke="#8a5a34" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M108 108 L128 96" stroke="#f2c99a" stroke-width="8" stroke-linecap="round"/>
    <rect x="120" y="76" width="25" height="36" rx="5" fill="#3a2c14" stroke="#ffcf7d" stroke-width="2.5"/>
    <path d="M126 76 Q132 64 139 76" stroke="#ffcf7d" stroke-width="3" fill="none"/>
    <circle cx="132" cy="94" r="8.5" fill="#ffe9a8"/>
    <path d="M74 118 L88 132 L102 118 L102 142 L88 154 L74 142Z" fill="#ffcf7d" opacity=".9"/>
  </svg>`;
}

function enemyArt(enemy) {
  const hue = enemy.hue;
  const wings = enemy.silhouette === "moth" || enemy.silhouette === "choir"
    ? `<ellipse cx="34" cy="66" rx="30" ry="46" fill="hsl(${hue} 55% 42% / .75)" transform="rotate(-24 34 66)"/>
       <ellipse cx="126" cy="66" rx="30" ry="46" fill="hsl(${hue} 55% 42% / .75)" transform="rotate(24 126 66)"/>`
    : "";
  const crown = enemy.silhouette === "king"
    ? `<path d="M52 34 L62 12 L76 30 L86 8 L96 30 L108 14 L110 38 Z" fill="#d9b45b"/>` : "";
  const horns = ["hound", "leviathan", "warden"].includes(enemy.silhouette)
    ? `<path d="M48 44 Q34 18 22 22 Q36 34 40 52 Z" fill="hsl(${hue} 45% 30%)"/>
       <path d="M112 44 Q126 18 138 22 Q124 34 120 52 Z" fill="hsl(${hue} 45% 30%)"/>` : "";
  return `
  <svg class="enemy-svg" viewBox="0 0 160 170" aria-hidden="true">
    ${wings}${horns}${crown}
    <path d="M80 26 Q116 26 122 84 Q126 138 104 162 L56 162 Q34 138 38 84 Q44 26 80 26Z"
      fill="hsl(${hue} 42% 30%)" stroke="hsl(${hue} 70% 58%)" stroke-width="2"/>
    <path d="M42 96 Q16 112 20 136 Q34 128 46 118Z" fill="hsl(${hue} 45% 26%)"/>
    <path d="M118 96 Q144 112 140 136 Q126 128 114 118Z" fill="hsl(${hue} 45% 26%)"/>
    <ellipse cx="80" cy="104" rx="26" ry="34" fill="hsl(${hue} 50% 40% / .8)"/>
    <path d="M58 96 Q80 106 102 96 M58 112 Q80 122 102 112" stroke="hsl(${hue} 65% 62% / .7)" stroke-width="3" fill="none"/>
    <ellipse cx="60" cy="164" rx="13" ry="6" fill="hsl(${hue} 45% 24%)"/>
    <ellipse cx="100" cy="164" rx="13" ry="6" fill="hsl(${hue} 45% 24%)"/>
    <circle cx="64" cy="72" r="6" fill="#ffe9a8"/><circle cx="96" cy="72" r="6" fill="#ffe9a8"/>
    <path d="M62 96 Q80 108 98 96" stroke="#0d1020" stroke-width="5" fill="none" stroke-linecap="round"/>
    <text x="80" y="146" text-anchor="middle" font-size="26" fill="hsl(${hue} 85% 78%)">${esc(enemy.glyph)}</text>
  </svg>`;
}

function intentBadge(run, enemy) {
  const move = enemy.intent;
  if (!move || enemy.hp <= 0) return "";
  let label = "";
  let detail = move.label;
  if (move.kind === "attack" || move.kind === "drain") {
    const perHit = modifiedAttackDamage(move.amount, enemy.statuses, run.combat.statuses);
    label = `${INTENT_GLYPHS.attack} ${perHit}${move.hits > 1 ? `×${move.hits}` : ""}`;
    detail += move.kind === "drain" ? " — drains your warmth to heal" : " — incoming damage";
  } else if (move.kind === "defend") {
    label = `${INTENT_GLYPHS.defend} ${move.amount}`;
    detail += " — will gain Block";
  } else if (move.kind === "buff") {
    label = `${INTENT_GLYPHS.buff} +${move.amount} Str`;
    detail += " — will grow stronger";
  } else if (move.kind === "debuff") {
    label = `${INTENT_GLYPHS.debuff} ${move.status === "dimmed" ? "Dimmed" : "Exposed"} ${move.amount}`;
    detail += " — will hex you";
  }
  return `<div class="intent intent-${move.kind}" title="${esc(detail)}">${label}<span class="intent-name">${esc(move.label)}</span></div>`;
}

function floatersHtml(run) {
  const combat = run.combat;
  const anchors = { keeper: 13 };
  combat.enemies.forEach((enemy, index) => {
    anchors[enemy.uid] = 46 + index * 19;
  });
  return combat.floaters.map((floater, index) => `
    <div class="floater floater-${floater.kind}"
      style="left:${anchors[floater.anchor] ?? 50}%; top:${30 + (index % 3) * 7}%">${esc(floater.text)}</div>`).join("");
}

function combatScreen(run) {
  const combat = run.combat;
  const targeting = combat.selectedUid != null;
  const enemies = combat.enemies.map((enemy) => `
    <div class="enemy ${enemy.hp <= 0 ? "enemy-dead" : ""} ${targeting && enemy.hp > 0 ? "enemy-targetable" : ""}
        ${combat.shakeUid === enemy.uid ? "shake" : ""}"
        data-action="enemy" data-uid="${enemy.uid}" title="${esc(enemy.flavor)}">
      ${intentBadge(run, enemy)}
      ${enemyArt(enemy)}
      <div class="enemy-name">${esc(enemy.name)}${enemy.tier !== "normal" ? ` <span class="tier">${enemy.tier}</span>` : ""}</div>
      ${hpBar(enemy.hp, enemy.maxHp)}
      ${enemy.block > 0 ? `<div class="block-badge">⛨ ${enemy.block}</div>` : ""}
      ${statusChips(enemy.statuses)}
    </div>`).join("");
  const hand = combat.hand.map((instance, index) => cardHtml(instance, {
    action: "card",
    hotkey: index + 1,
    selected: combat.selectedUid === instance.uid,
    unplayable: cardDefinition(instance).cost > combat.energy,
  })).join("");
  const logLines = run.log.slice(-4).map((line) => `<div>${esc(line)}</div>`).join("");
  return `
  <main class="screen combat-screen">
    <section class="arena">
      <svg class="arena-scenery" viewBox="0 0 1200 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle cx="1040" cy="74" r="42" fill="#e8ecff" opacity=".9"/>
        <circle cx="1022" cy="62" r="38" fill="#101a42"/>
        <path d="M880 460 L918 150 L962 150 L1000 460Z" fill="#0d1533" opacity=".85"/>
        <rect x="922" y="112" width="36" height="42" rx="6" fill="#16224e"/>
        <circle cx="940" cy="133" r="11" fill="#ffe9a8" opacity=".95"/>
        <path d="M0 430 Q150 402 300 430 T600 430 T900 430 T1200 430 L1200 460 L0 460Z" fill="#0a2a52" opacity=".8"/>
        <path d="M0 446 Q150 424 300 446 T600 446 T900 446 T1200 446" stroke="#4a86c9" stroke-width="3" fill="none" opacity=".6"/>
      </svg>
      <div class="keeper">
        <div class="keeper-name">The Keeper</div>
        ${keeperArt()}
        ${hpBar(run.hp, run.maxHp, "keeper-hp")}
        ${combat.block > 0 ? `<div class="block-badge">⛨ ${combat.block} Block</div>` : ""}
        ${statusChips(combat.statuses)}
      </div>
      <div class="enemies">${enemies}</div>
      <div class="combat-log">${logLines}</div>
      ${floatersHtml(run)}
      ${targeting ? `<div class="target-hint">Choose a target — click an enemy (or press 1–${combat.enemies.length}). Esc cancels.</div>` : ""}
    </section>
    <section class="hand-row">
      <div class="pile-box" title="Draw pile">
        <div class="pile pile-draw">${combat.drawPile.length}</div><span>Draw</span>
        <div class="pile pile-discard">${combat.discardPile.length}</div><span>Discard</span>
        <div class="pile pile-exhaust">${combat.exhaustPile.length}</div><span>Exhaust</span>
      </div>
      <div class="energy-orb" title="Flame — energy to play cards">
        <span class="energy-now">${combat.energy}</span><span class="energy-max">/ ${combat.maxEnergy}</span>
        <span class="energy-label">FLAME</span>
      </div>
      <div class="hand">${hand || `<div class="hand-empty">Hand empty — end the turn.</div>`}</div>
      <div class="turn-box">
        <div class="turn-count">Turn ${combat.turn}</div>
        <button class="end-turn" data-action="end-turn">End Turn<br><small>E / Space</small></button>
      </div>
    </section>
  </main>`;
}

function nodePosition(node) {
  const x = 5 + node.floor * 10.2;
  const y = node.kind === "boss" ? 50 : [24, 50, 76][node.slot];
  return { x, y };
}

function mapScreen(run) {
  const available = new Set(availableNodeIds(run));
  const allNodes = [...run.map.floors.flat(), run.map.boss];
  const lines = allNodes.flatMap((node) => node.next.map((nextId) => {
    const target = findNode(run.map, nextId);
    const a = nodePosition(node);
    const b = nodePosition(target);
    const walked = node.visited && target.visited;
    const open = node.id === run.currentNodeId && available.has(nextId);
    return `<line x1="${a.x * 10}" y1="${a.y * 5.2}" x2="${b.x * 10}" y2="${b.y * 5.2}"
      class="map-line ${walked ? "walked" : ""} ${open ? "open" : ""}"/>`;
  })).join("");
  const nodes = allNodes.map((node) => {
    const pos = nodePosition(node);
    const classes = ["map-node", `node-${node.kind}`];
    if (available.has(node.id)) classes.push("available");
    if (node.visited) classes.push("visited");
    if (node.id === run.currentNodeId) classes.push("current");
    const label = node.kind === "boss" ? "BOSS" : NODE_KIND_LABELS[node.kind];
    return `<button class="${classes.join(" ")}" style="left:${pos.x}%;top:${pos.y}%"
      ${available.has(node.id) ? `data-action="node" data-id="${node.id}"` : "disabled"}
      title="${label}${available.has(node.id) ? " — click to enter" : ""}">
      <span class="node-glyph">${NODE_KIND_GLYPHS[node.kind]}</span>
      <span class="node-label">${label}</span></button>`;
  }).join("");
  const legend = Object.entries(NODE_KIND_LABELS)
    .map(([kind, label]) => `<span class="legend-item node-${kind}">${NODE_KIND_GLYPHS[kind]} ${label}</span>`).join("");
  return `
  <main class="screen map-screen">
    <h2 class="screen-title">Chart the Climb</h2>
    <p class="screen-sub">${run.currentNodeId
      ? "Choose a glowing room on the next landing. Elites guard relics; the King waits at the top."
      : "Pick your first room. Every route ends at the Unlit King — plan rest, shop, and elite detours."}</p>
    <div class="map-board">
      <svg class="map-lines" viewBox="0 0 1000 520" preserveAspectRatio="none">${lines}</svg>
      ${nodes}
    </div>
    <div class="map-legend">${legend}</div>
    ${run.message ? `<p class="run-message">${esc(run.message)}</p>` : ""}
  </main>`;
}

function rewardScreen(run) {
  const reward = run.reward;
  const choices = reward.cardIds.map((cardId) => cardHtml(makeCardInstance(cardId), {
    action: "reward-card",
  })).join("");
  const relic = reward.relicId ? RELICS_BY_ID[reward.relicId] : null;
  return `
  <main class="screen reward-screen">
    <h2 class="screen-title">Victory — the stairs are yours</h2>
    <p class="screen-sub">You gather <b class="embers-text">⬢ ${reward.embers} Embers</b>${relic
      ? ` and claim the <b>${esc(relic.name)}</b> (${esc(relic.description)})` : ""}.
      Add one page to your deck, or travel light.</p>
    <div class="choice-row">${choices}</div>
    <button class="big-button ghost" data-action="reward-skip">Skip — keep the deck lean</button>
  </main>`;
}

function shopScreen(run) {
  const shop = run.shop;
  if (shop.removing) {
    const deckCards = run.deck.map((instance) => cardHtml(instance, {
      action: "shop-remove-card", small: true,
    })).join("");
    return `<main class="screen"><h2 class="screen-title">Burn a page</h2>
      <p class="screen-sub">Choose one card to remove from your deck forever.</p>
      <div class="deck-grid">${deckCards}</div>
      <button class="big-button ghost" data-action="shop-cancel-remove">Never mind</button></main>`;
  }
  const stock = shop.cards.map((item, index) => `
    <div class="shop-item ${item.sold ? "sold" : ""}">
      ${cardHtml(makeCardInstance(item.cardId))}
      <button class="buy-button" data-action="shop-buy-card" data-index="${index}"
        ${item.sold || run.embers < item.price ? "disabled" : ""}>
        ${item.sold ? "Sold" : `Buy · ⬢ ${item.price}`}</button>
    </div>`).join("");
  const relic = shop.relic && !shop.relic.sold ? RELICS_BY_ID[shop.relic.id] : null;
  return `
  <main class="screen shop-screen">
    <h2 class="screen-title">The Mothlight Exchange</h2>
    <p class="screen-sub">“Embers for pages, keeper. Pages for the climb.” You hold <b class="embers-text">⬢ ${run.embers}</b>.</p>
    <div class="choice-row">${stock}</div>
    <div class="shop-services">
      ${relic ? `<button class="service" data-action="shop-buy-relic" ${run.embers < shop.relic.price ? "disabled" : ""}>
        ${relic.glyph} ${esc(relic.name)} — ${esc(relic.description)}<br><b>⬢ ${shop.relic.price}</b></button>` : ""}
      <button class="service" data-action="shop-remove-mode" ${shop.removeUsed || run.embers < shop.removePrice ? "disabled" : ""}>
        Burn a page from your deck<br><b>${shop.removeUsed ? "Done" : `⬢ ${shop.removePrice}`}</b></button>
      <button class="service" data-action="shop-heal" ${shop.healUsed || run.embers < shop.healPrice || run.hp >= run.maxHp ? "disabled" : ""}>
        Warm broth — heal 18 HP<br><b>${shop.healUsed ? "Done" : `⬢ ${shop.healPrice}`}</b></button>
    </div>
    <button class="big-button" data-action="leave">Back to the chart</button>
  </main>`;
}

function restScreen(run) {
  if (run.restUpgrading) {
    const deckCards = run.deck.filter((card) => !card.upgraded).map((instance) => cardHtml(instance, {
      action: "rest-upgrade-card", small: true,
    })).join("");
    return `<main class="screen"><h2 class="screen-title">Sharpen a page</h2>
      <p class="screen-sub">Choose one card to upgrade for the rest of the run.</p>
      <div class="deck-grid">${deckCards || "<p>Every page is already sharpened.</p>"}</div>
      <button class="big-button ghost" data-action="rest-cancel-upgrade">Never mind</button></main>`;
  }
  return `
  <main class="screen rest-screen">
    <div class="rest-art">☾</div>
    <h2 class="screen-title">A Quiet Landing</h2>
    <p class="screen-sub">The tide hushes. Your flame steadies. Choose one:</p>
    <div class="rest-choices">
      <button class="rest-choice" data-action="rest-heal" ${run.restChoiceMade ? "disabled" : ""}>
        <b>Rest</b><span>Heal ${Math.round(run.maxHp * 0.32)} HP (32% of max)</span></button>
      <button class="rest-choice" data-action="rest-upgrade-mode" ${run.restChoiceMade ? "disabled" : ""}>
        <b>Sharpen</b><span>Upgrade one card in your deck</span></button>
    </div>
    ${run.message ? `<p class="run-message">${esc(run.message)}</p>` : ""}
    <button class="big-button" data-action="leave">Back to the chart</button>
  </main>`;
}

function eventScreen(run) {
  const event = run.event;
  const definition = event.definition;
  const body = event.resolvedText
    ? `<p class="event-result">${esc(event.resolvedText)}</p>
       <button class="big-button" data-action="leave">Back to the chart</button>`
    : `<div class="event-options">${definition.options.map((option, index) => `
        <button class="event-option" data-action="event-option" data-index="${index}">
          <b>${esc(option.label)}</b><span>${esc(option.detail)}</span></button>`).join("")}</div>`;
  return `
  <main class="screen event-screen">
    <div class="event-art" style="--hue:${definition.hue}">${esc(definition.glyph)}</div>
    <h2 class="screen-title">${esc(definition.title)}</h2>
    <p class="event-body">${esc(definition.body)}</p>
    ${body}
  </main>`;
}

function titleScreen(run) {
  return `
  <main class="screen title-screen">
    <div class="title-lantern">♨</div>
    <h1 class="game-title">${GAME_TITLE}</h1>
    <p class="tagline">${GAME_TAGLINE}</p>
    <div class="title-rules">
      <div><b>✦ Chart</b><span>Pick a route of battles, elites, rests, shops and mysteries to the boss.</span></div>
      <div><b>⚔ Fight</b><span>5 cards a turn, 3 Flame to spend. Read enemy intents, Block the big hits.</span></div>
      <div><b>♨ Build</b><span>Draft 1 of 3 cards after wins, buy relics, upgrade pages, thin the deck.</span></div>
      <div><b>♛ Endure</b><span>Kill the Unlit King on floor 9 — or gutter out trying. Death is permanent.</span></div>
    </div>
    <button class="big-button start-button" data-action="start">Begin the climb</button>
    <p class="seed-line">Run seed <b>${esc(run.seedText)}</b> · Keys 1–5 play cards · E ends turn · H help</p>
  </main>`;
}

function endScreen(run, victory) {
  return `
  <main class="screen end-screen ${victory ? "victory" : "defeat"}">
    <div class="end-art">${victory ? "☀" : "☾"}</div>
    <h2 class="screen-title">${victory ? "The Ninth Lantern Burns Again" : "The Flame Gutters Out"}</h2>
    <p class="screen-sub">${victory
      ? "Dawn breaks over the drowned stairs. Ships you will never see steer by your light."
      : `The dark takes another keeper on floor ${(findNode(run.map, run.currentNodeId)?.floor ?? 0) + 1}. The moths keep the pages.`}</p>
    <div class="score-board">
      <div><b>${run.finalScore}</b><span>Score</span></div>
      <div><b>${run.floorsCleared}</b><span>Floors cleared</span></div>
      <div><b>${run.kills}</b><span>Enemies slain</span></div>
      <div><b>${run.deck.length}</b><span>Cards in deck</span></div>
      <div><b>${run.relics.length}</b><span>Relics</span></div>
      <div><b>${esc(run.seedText)}</b><span>Seed</span></div>
    </div>
    <button class="big-button start-button" data-action="restart">Climb again — new seed</button>
  </main>`;
}

function helpOverlay() {
  return `
  <div class="overlay" data-action="close-overlay">
    <div class="overlay-card" data-action="none">
      <h3>How to play</h3>
      <ul>
        <li><b>Goal:</b> climb 8 landings and defeat the Unlit King. If your HP hits 0, the run ends.</li>
        <li><b>Combat:</b> each turn draw 5 cards and gain 3 Flame. Click a card (or press 1–5); single-target cards then ask for an enemy.</li>
        <li><b>Intents:</b> the badge over each enemy is exactly what it will do next — Block big attacks, race buffs, punish debuffs.</li>
        <li><b>Statuses:</b> Exposed +50% damage taken · Dimmed −25% damage dealt · Smolder burns each turn · Strength/Dexterity boost attacks/Block.</li>
        <li><b>Deckbuilding:</b> after each win draft 1 of 3 cards. Shops sell cards/relics and burn pages; rests heal or upgrade.</li>
        <li><b>Keys:</b> 1–5 cards/targets · E or Space end turn · H help · Esc close/cancel.</li>
      </ul>
      <button class="big-button" data-action="close-overlay">Back to the climb</button>
    </div>
  </div>`;
}

function deckOverlay(run) {
  const cards = run.deck
    .slice()
    .sort((a, b) => cardDefinition(a).cost - cardDefinition(b).cost || a.cardId.localeCompare(b.cardId))
    .map((instance) => cardHtml(instance, { small: true })).join("");
  const relics = run.relics.map((id) => {
    const relic = RELICS_BY_ID[id];
    return `<div class="deck-relic">${relic.glyph} <b>${esc(relic.name)}</b> — ${esc(relic.description)}</div>`;
  }).join("");
  return `
  <div class="overlay" data-action="close-overlay">
    <div class="overlay-card overlay-wide" data-action="none">
      <h3>Your deck (${run.deck.length} cards)</h3>
      ${relics}
      <div class="deck-grid">${cards}</div>
      <button class="big-button" data-action="close-overlay">Close</button>
    </div>
  </div>`;
}

const SCREENS = {
  title: titleScreen,
  map: mapScreen,
  combat: combatScreen,
  reward: rewardScreen,
  shop: shopScreen,
  rest: restScreen,
  event: eventScreen,
  victory: (run) => endScreen(run, true),
  over: (run) => endScreen(run, false),
};

export function renderGame(run, root) {
  const screen = SCREENS[run.screen] || titleScreen;
  root.innerHTML = `
    <div class="backdrop"></div>
    ${run.screen === "title" ? "" : topBar(run)}
    ${screen(run)}
    ${run.helpOpen ? helpOverlay() : ""}
    ${run.deckOpen ? deckOverlay(run) : ""}`;
}
