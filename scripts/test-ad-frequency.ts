import assert from "node:assert/strict";
import { eligible, reserve, type Placement } from "../src/components/ad-frequency";

const storage = () => {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    key: (i: number) => Array.from(data.keys())[i] ?? null,
    clear: () => data.clear(),
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
    removeItem: (k: string) => data.delete(k),
  } satisfies Storage;
};
const session = storage(), local = storage();
let now = 1_000_000;
const finish = (mode: Placement, id: string) =>
  eligible(mode, id, session, local, now) && reserve(mode, id, local, now);
assert.ok(finish("home", "landing"));
assert.ok(!finish("home", "landing"));
assert.ok(!finish("ranked", "1"));
assert.ok(!finish("ranked", "1"));
assert.ok(!finish("adventure", "1"));
assert.ok(finish("ranked", "2"));
assert.ok(!finish("adventure", "2"));
now += 179_999;
assert.ok(!finish("raid", "1"));
now++;
assert.ok(finish("raid", "2"));
now += 180_000;
assert.ok(finish("raid", "3"));
now += 180_000;
assert.ok(!finish("adventure", "3"));
assert.ok(finish("adventure", "4"));
now += 180_000;
assert.ok(finish("daily", "today"));
now += 180_000;
assert.ok(!eligible("daily", "today", storage(), local, now));
assert.ok(finish("tournament", "final"));
assert.ok(!reserve("raid", "4", local, now));
console.log("Ad frequency, deduplication and shared cooldown passed");
