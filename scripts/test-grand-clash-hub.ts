import assert from "node:assert/strict";
import { GrandClashServerHub, type HubPlayer, type MatchRoom } from "../src/grand-clash/net/server-hub";
import { INPUT_BITS } from "../src/grand-clash/types";

function player(id: string): HubPlayer & { messages: string[] } {
  const messages: string[] = [];
  return { playerId: id, username: id, fighterId: "luffy", paletteIndex: 0, isBot: false,
    botDifficulty: "normal", rating: 1000, connected: true, lastSeenAt: 0,
    send: (message) => messages.push(message), disconnect: () => {}, messages };
}
const hub = new GrandClashServerHub();
const a = player("a"), b = player("b"), stranger = player("stranger");
assert.equal(hub.enqueue("quick-play", a).queued, true);
assert.equal(hub.enqueue("quick-play", a).queued, true, "repeat enqueue must not self-match");
const { room } = hub.enqueue("quick-play", b);
assert.ok(room);
assert.equal(room.players.length, 2);
assert.equal(a.messages.some((m) => JSON.parse(m).t === "match-found"), true, "first queued player must be notified");
assert.equal(hub.joinByCode(room.code, stranger), null, "full room rejects joins");
assert.equal(hub.submitInput(room.id, a.playerId, 0, { buttons: 0, aimX: 0, aimY: 0 }), false, "pre-match input rejected");

hub.startMatch(room, "marineford");
assert.ok(room.state);
if (room.timer) { clearInterval(room.timer); room.timer = null; }
room.state.phase = "fighting";
room.state.phaseTicks = 0;
const step = (hub as unknown as { stepRoom(room: MatchRoom): void }).stepRoom.bind(hub);
assert.equal(hub.submitInput(room.id, stranger.playerId, 0, { buttons: 0, aimX: 0, aimY: 0 }), false);
assert.equal(hub.submitInput(room.id, a.playerId, 0, { buttons: 0, aimX: NaN, aimY: 0 }), false);
assert.equal(hub.submitInput(room.id, a.playerId, 1000000, { buttons: 0, aimX: 0, aimY: 0 }), false);
assert.equal(hub.submitInput(room.id, a.playerId, 0, { buttons: INPUT_BITS.RIGHT, aimX: 100, aimY: 0 }), true);
assert.equal(hub.submitInput(room.id, a.playerId, 0, { buttons: 0, aimX: 0, aimY: 0 }), false, "duplicate tick cannot overwrite input");
assert.equal(hub.submitInput(room.id, b.playerId, 0, { buttons: INPUT_BITS.LEFT, aimX: -100, aimY: 0 }), true);
step(room);
assert.equal(hub.submitInput(room.id, a.playerId, 1, { buttons: INPUT_BITS.RIGHT, aimX: 100, aimY: 0 }), true);
step(room);
assert.equal(room.state.fighters[1].prevButtons, INPUT_BITS.LEFT, "other player's new bucket must not suppress a valid prior input");
assert.equal(hub.submitInput(room.id, a.playerId, 0, { buttons: 0, aimX: 0, aimY: 0 }), false, "past input rejected");
for (let i = 0; i < 100; i++) step(room);
assert.ok(room.inputs.size <= 3, "old input buckets must be collected");

const oldPlayers = room.players.map((p) => p.playerId);
hub.removePlayer("a");
assert.deepEqual(room.players.map((p) => p.playerId), oldPlayers, "disconnect must not shift active fighter slots");
assert.equal(room.players[0].connected, false);
assert.equal(room.state.fighters[0].connected, false);
step(room);
assert.equal(room.state.fighters[0].prevButtons, 0, "disconnected human must not be replaced by CPU");
assert.equal(hub.joinByCode(room.code, stranger), null, "active match rejects joins");
const resumed: string[] = [];
assert.equal(hub.reconnectPlayer(room.id, "not-a-member", () => {}, () => {}), false);
assert.equal(hub.reconnectPlayer(room.id, "a", (m) => resumed.push(m), () => {}), true);
assert.equal(room.state.fighters[0].connected, true);
assert.equal(resumed.some((m) => JSON.parse(m).t === "snapshot"), true);
assert.equal(hub.reconnectPlayer(room.id, "a", () => {}, () => {}), false, "cannot replace a live connection");

const custom = hub.createCustomRoom(stranger, { stocks: 9999, damageMultiplier: NaN }, 4);
assert.equal(custom.config.rules.stocks, 3);
assert.equal(custom.config.rules.damageMultiplier, 1);
hub.submitVote(custom.id, "not-a-member", "marineford");
assert.equal(custom.votes.size, 0);
hub.setFighter(custom.id, stranger.playerId, "luffy", 999);
assert.equal(custom.players[0].paletteIndex, 0);
assert.throws(() => hub.createCustomRoom(player("other"), {}, 20));
const invalid = { ...player("invalid"), fighterId: "missing" as HubPlayer["fighterId"] };
assert.equal(hub.joinByCode(custom.code, invalid), null);
assert.equal(hub.enqueue("quick-play", invalid).queued, false);
assert.throws(() => hub.createCustomRoom(invalid, {}, 2));
console.log("Grand Clash hub lifecycle and input validation tests passed.");
