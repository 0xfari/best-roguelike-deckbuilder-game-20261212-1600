// The climb: a branching chart of rooms from the flooded steps to the
// boss landing. Each floor offers three rooms; edges link a room to the
// rooms above it, so every run is a route-planning problem — detour for
// the shop and rest, or gamble on elites for relics.

import { MAP_FLOORS, NODES_PER_FLOOR } from "./config.js";

function rollNodeKind(rng, floor) {
  if (floor === 0) return "battle"; // the first step is always a fair fight
  if (floor === MAP_FLOORS - 1) return rng.weightedPick([["rest", 45], ["battle", 35], ["shop", 20]]);
  return rng.weightedPick([
    ["battle", 46],
    ["event", 15],
    ["elite", 12],
    ["rest", 13],
    ["shop", 14],
  ]);
}

export function generateMap(rng) {
  const floors = [];
  for (let floor = 0; floor < MAP_FLOORS; floor++) {
    const row = [];
    for (let slot = 0; slot < NODES_PER_FLOOR; slot++) {
      row.push({
        id: `f${floor}s${slot}`,
        floor,
        slot,
        kind: rollNodeKind(rng, floor),
        next: [],
        visited: false,
      });
    }
    floors.push(row);
  }
  // Guarantee the route can breathe: at least one rest and one shop midway.
  floors[3][rng.int(0, NODES_PER_FLOOR - 1)].kind = "rest";
  floors[5][rng.int(0, NODES_PER_FLOOR - 1)].kind = "shop";
  floors[6][rng.int(0, NODES_PER_FLOOR - 1)].kind = "elite";

  const boss = { id: "boss", floor: MAP_FLOORS, slot: 1, kind: "boss", next: [], visited: false };

  for (let floor = 0; floor < MAP_FLOORS; floor++) {
    const above = floor + 1 < MAP_FLOORS ? floors[floor + 1] : [boss];
    for (const node of floors[floor]) {
      // Link to the room(s) above in neighbouring slots, always at least one.
      const reachable = above.filter((target) => Math.abs(target.slot - node.slot) <= 1);
      const chosen = reachable.filter(() => rng.chance(0.72));
      if (!chosen.length) chosen.push(rng.pick(reachable));
      node.next = [...new Set(chosen.map((target) => target.id))];
    }
    // No orphan rooms: every room above needs at least one way in.
    for (const target of above) {
      const hasWayIn = floors[floor].some((node) => node.next.includes(target.id));
      if (!hasWayIn) {
        const nearest = floors[floor].reduce((best, node) =>
          Math.abs(node.slot - target.slot) < Math.abs(best.slot - target.slot) ? node : best);
        nearest.next.push(target.id);
      }
    }
  }
  return { floors, boss };
}

export function findNode(map, nodeId) {
  if (nodeId === "boss") return map.boss;
  for (const row of map.floors) {
    const found = row.find((node) => node.id === nodeId);
    if (found) return found;
  }
  return null;
}

// Rooms the keeper may step into right now: the whole first floor at the
// start, afterwards whatever the current room links to.
export function availableNodeIds(run) {
  if (!run.currentNodeId) return run.map.floors[0].map((node) => node.id);
  const current = findNode(run.map, run.currentNodeId);
  return current ? current.next.slice() : [];
}
