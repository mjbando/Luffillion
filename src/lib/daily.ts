import { ORIGINAL_QUESTIONS, QUESTION_BANK, type Question } from "@/data/questions";
import { applyDailyAudit } from "@/data/bank/ranked-audit";
import { DAILY_REPLACEMENT_EXCLUSIONS, DAILY_SCHEDULE } from "@/data/dailySchedule";
import LEGACY_NOV_23_QUESTIONS from "@/data/legacyNov23.json";
import LEGACY_NOV_24_QUESTIONS from "@/data/legacyNov24.json";
import LEGACY_NOV_25_QUESTIONS from "@/data/legacyNov25.json";
import DEC16_EXTRA_ANSWERS from "@/data/bank/curated/dec16-extra.json";
import DEC18_QUESTIONS from "@/data/bank/curated/dec18.json";
import { DAILY_QUESTION_COUNT, TIER_CONFIG, TIER_ORDER, type Tier } from "@/data/tiers";

const LEGACY_NOV_25_DAY = "2026-11-25";
const legacyNov25Questions = LEGACY_NOV_25_QUESTIONS as unknown as Question[];
/**
 * Voyages frozen exactly as players saw them: the launch days (Nov 23-24, rebuilt from the launch
 * code) and Nov 25 (its answers were re-tiered that morning). Archive replays grade against these.
 */
const LEGACY_DAYS: Record<string, Question[]> = {
  "2026-11-23": LEGACY_NOV_23_QUESTIONS as unknown as Question[],
  "2026-11-24": LEGACY_NOV_24_QUESTIONS as unknown as Question[],
  [LEGACY_NOV_25_DAY]: legacyNov25Questions,
};

export interface ParsedEntry {
  name: string;
  tier: Tier;
  points: number;
  rawParts: string[];
  keys: string[];
}

export function todayKey(date: Date = new Date()): string {
  // Eastern Time (12:00 AM EST reset) keeps the daily cycle identical for every player.
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date); // returns YYYY-MM-DD
}

export function normalize(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/^the /, "")
    .trim();
}

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Made the first time it is needed. The battles and Adventure only borrow the answer checking, so their pages never pay for it. */
const once = <T,>(make: () => T) => { let v: { it: T } | null = null; return () => (v ??= { it: make() }).it; };
const playedIds = once(() => new Set(Object.entries(DAILY_SCHEDULE).filter(([day]) => day < "2026-12-25").flatMap(([, ids]) => ids)));
const questionById = once(() => new Map<string, Question>(QUESTION_BANK.map((q) => [q.id, applyDailyAudit(q, playedIds().has(q.id))])));

// Additive, day-scoped answer expansions retain the scheduled IDs, so saved runs
// keep working while shared questions and other dates remain untouched.
const dec16 = once(() => new Map(Object.entries(DEC16_EXTRA_ANSWERS).map(([id, additions]): [string, Question] => {
  const base = questionById().get(id);
  if (!base) throw new Error(`Missing December 16 base question: ${id}`);
  return [id, { ...base, tiers: { ...base.tiers, epic: [...base.tiers.epic, ...additions] } }];
})));

const dec18 = once(() => new Map((DEC18_QUESTIONS as Question[]).map((q) => [q.id, q])));

// December 20 daily-only replacement; shared question bank remains unchanged.
const dec20 = once(() => new Map<string, Question>(([
  {
    "id": "q-god-valley",
    "prompt": "Name one of the seven captains who received a piece of Luffy’s Vivre Card.",
    "hint": "Name a character.",
    "matchAs": "characters",
    "tiers": {
      "common": [
        "Bartolomeo"
      ],
      "uncommon": [
        "Cavendish",
        "Sai"
      ],
      "rare": [
        "Leo",
        "Ideo"
      ],
      "epic": [
        "Hajrudin"
      ],
      "luffillion": [
        "Orlumbus"
      ]
    }
  },
  {
    "id": "q-skypiea-locations",
    "prompt": "Name a character who works or has worked as a shipwright.",
    "hint": "Name a character.",
    "matchAs": "characters",
    "tiers": {
      "common": [
        "Franky"
      ],
      "uncommon": [
        "Iceburg",
        "Tom",
        "Kaku",
        "Lucci"
      ],
      "rare": [
        "Paulie",
        "Blueno",
        "Kalifa"
      ],
      "epic": [
        "Den",
        "Tilestone",
        "Peepley Lulu",
        "Stansen",
        "Minatomo"
      ],
      "luffillion": [
        "Gina"
      ]
    }
  },
  {
    "id": "q-wano-swords",
    "prompt": "Name a character known as a musician or singer.",
    "hint": "Name a character.",
    "matchAs": "characters",
    "tiers": {
      "common": [
        "Brook"
      ],
      "uncommon": [
        "Uta",
        "Apoo",
        "Kozuki Hiyori|Kouzuki Hiyori|Hiyori|Komurasaki"
      ],
      "rare": [
        "Queen",
        "Big Mom",
        "Black Maria",
        "Conis"
      ],
      "epic": [
        "Monster",
        "Pisaro",
        "Byron",
        "Blakey",
        "Miles",
        "Tsugaru Umi",
        "Jigoku Benten",
        "Tomatito",
        "Toko",
        "Kurozumi Semimaru|Semimaru",
        "Maria Napole",
        "Jacksonbanner"
      ],
      "luffillion": [
        "Bonk Punch"
      ]
    }
  },
  {
    "id": "q-vice-admirals",
    "prompt": "Name a character known for gunfighting or long-range shooting.",
    "hint": "Name a character.",
    "matchAs": "characters",
    "tiers": {
      "common": [
        "Usopp"
      ],
      "uncommon": [
        "Yasopp",
        "Beckman",
        "Van Augur",
        "Bege",
        "Franky",
        "Kid",
        "Blackbeard",
        "Izo"
      ],
      "rare": [
        "Krieg",
        "Lucky Roux|Lucky Roo|Roux",
        "Doflamingo",
        "Apoo",
        "Queen",
        "Judge",
        "Baby 5",
        "Trebol",
        "Gladius",
        "Pell",
        "Wapol",
        "Pacifista",
        "Caribou",
        "Wyper",
        "York",
        "Lilith",
        "Atlas",
        "Spandam",
        "Morgan",
        "Marguerite"
      ],
      "epic": [
        "Tamago",
        "Pekoms",
        "Vito",
        "Gotti",
        "Curiel",
        "Babanuki",
        "Genbo",
        "Braham",
        "Bian",
        "Bellemere",
        "Fullbody",
        "Mr. 5",
        "Miss Father’s Day",
        "Mr. 7",
        "Higuma",
        "Brannew",
        "Nezumi",
        "Bluejam",
        "Rindo",
        "Rock",
        "Scotch"
      ],
      "luffillion": [
        "Daddy Masterson"
      ]
    }
  },
  {
    "id": "q-masked",
    "prompt": "Name a character who is a cook, chef, or confectioner.",
    "hint": "Name a character.",
    "matchAs": "characters",
    "tiers": {
      "common": [
        "Sanji"
      ],
      "uncommon": [
        "Zeff",
        "Pudding"
      ],
      "rare": [
        "Patty",
        "Carne",
        "Streusen",
        "Thatch",
        "Lucky Roux|Lucky Roo|Roux",
        "Hachi",
        "Chiffon",
        "Carmen"
      ],
      "epic": [
        "Wanze",
        "Terracotta",
        "Cosette",
        "Jessica",
        "Tajio"
      ],
      "luffillion": [
        "Goldberg"
      ]
    }
  },
  {
    "id": "q-body",
    "prompt": "Name a character who is a hybrid of two One Piece races.",
    "hint": "Name a character.",
    "matchAs": "characters",
    "tiers": {
      "common": [
        "Kuma"
      ],
      "uncommon": [
        "Pudding",
        "Chimney",
        "Dellinger"
      ],
      "rare": [
        "Smoothie",
        "Praline",
        "Wadatsumi",
        "Charlotte Amande|Amande",
        "Colon"
      ],
      "epic": [
        "Big Pan",
        "Charlotte Citron|Citron",
        "Sapi",
        "Charlotte Mobile|Mobile",
        "Charlotte Marble|Marble",
        "Charlotte Myukuru|Myukuru",
        "Charlotte Prim|Prim",
        "Charlotte Mondée|Mondée",
        "Charlotte Hachée|Hachée",
        "Charlotte Effilée|Effilée",
        "Charlotte Mascarpone|Mascarpone",
        "Charlotte Joscarpone|Joscarpone",
        "Charlotte Wiro|Wiro",
        "Charlotte Maple|Maple",
        "Charlotte De-Chat|De-Chat",
        "Charlotte Normande|Normande"
      ],
      "luffillion": [
        "Charlotte Cinnamon|Cinnamon"
      ]
    }
  },
  {
    "id": "q-first-mates",
    "prompt": "Name a character who is a scientist or inventor.",
    "hint": "Name a character.",
    "matchAs": "characters",
    "tiers": {
      "common": [
        "Vegapunk"
      ],
      "uncommon": [
        "Franky",
        "Usopp",
        "Chopper",
        "Caesar",
        "Judge",
        "Queen"
      ],
      "rare": [
        "Hiriluk",
        "Lilith",
        "Edison",
        "Shaka",
        "Pythagoras",
        "Atlas",
        "York",
        "Wapol",
        "Dr. Indigo|Indigo"
      ],
      "epic": [
        "Lindbergh",
        "Hogback",
        "Bakkin",
        "Haredas",
        "Dr. Ratchet|Ratchet"
      ],
      "luffillion": [
        "Dr. Tsukimi|Tsukimi"
      ]
    }
  }
] as Question[]).map(q => [q.id, q])));

export function getQuestionById(id: string, day?: string): Question | undefined {
  const legacy = day ? LEGACY_DAYS[day] : undefined;
  if (legacy) return legacy.find((q) => q.id === id);
  const override = day === "2026-12-16" ? dec16().get(id)
    : day === "2026-12-18" ? dec18().get(id)
    : day === "2026-12-20" ? dec20().get(id) : undefined;
  return override ?? questionById().get(id);
}

// A fresh random set of 7 for a new run, avoiding recently seen questions when possible.
export function pickRunQuestions(exclude: string[] = [], rand: () => number = Math.random): Question[] {
  const ex = new Set(exclude);
  const shuffle = <T,>(arr: T[]) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  // Weighted shuffle so every *kind* of question (starts-with, contains, unions, originals...)
  // gets a fair share instead of the most numerous kind dominating.
  const kindOf = (q: Question) => (q.id.includes("--or--") ? "or" : (q.id.split("--")[1] ?? "base").replace(/-.*/, ""));
  const kindCount = new Map<string, number>();
  for (const q of ORIGINAL_QUESTIONS) kindCount.set(kindOf(q), (kindCount.get(kindOf(q)) ?? 0) + 1);
  const KIND_WEIGHT: Record<string, number> = { base: 6, or: 2, starts: 0.6 };
  const weightOf = (q: Question) => (KIND_WEIGHT[kindOf(q)] ?? 1) / (kindCount.get(kindOf(q)) ?? 1);
  const weighted = (arr: Question[]) =>
    arr
      .map((q) => ({ q, k: Math.pow(rand(), 1 / weightOf(q)) }))
      .sort((x, y) => y.k - x.k)
      .map((x) => x.q);
  const fresh = weighted(ORIGINAL_QUESTIONS.filter((q) => !ex.has(q.id)));
  const seen = shuffle(ORIGINAL_QUESTIONS.filter((q) => ex.has(q.id)));
  // Variety: at most one question per base category (e.g. one "characters" twist per run).
  const groupOf = (q: Question) => q.id.split("--")[0];
  const picked: Question[] = [];
  const groups = new Set<string>();
  for (const q of [...fresh, ...seen]) {
    if (picked.length >= DAILY_QUESTION_COUNT) break;
    const parts = q.id.split("--or--");
    const gs = parts.length > 1 ? parts.map((p) => p.split("--")[0]) : [groupOf(q)];
    if (gs.some((g) => groups.has(g))) continue;
    // Keep letter questions rare: at most one per run.
    if (kindOf(q) === "starts" && picked.some((x) => kindOf(x) === "starts")) continue;
    gs.forEach((g) => groups.add(g));
    picked.push(q);
  }
  for (const q of fresh) if (picked.length < DAILY_QUESTION_COUNT && !picked.includes(q) && kindOf(q) !== "starts") picked.push(q);
  return picked;
}

// ---------- Daily run: one shared set of 7 per day (resets at 12:00 AM EST) ----------
const dailyCache = new Map<string, Question[]>();
const FIXED_DAILY_QUESTION_IDS: Record<string, string[]> = {
  "2026-11-25": [
    "whitebeard-pirates",
    "giants",
    "q-straw-hat-items",
    "q-emperors-saga-loc",
    "q-fought-admiral",
    "q-impel-down",
    "fishmen",
  ],
};

function shiftDay(day: string, delta: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

// Same 7 questions for every player on a given day, avoiding the previous week's picks.
export function getDailyRun(day: string): Question[] {
  const cached = dailyCache.get(day);
  if (cached) return cached;

  const legacy = LEGACY_DAYS[day];
  if (legacy) {
    const run = [...legacy];
    dailyCache.set(day, run);
    return run;
  }

  const scheduledIds = DAILY_SCHEDULE[day];
  if (scheduledIds) {
    const scheduledQuestions = scheduledIds.map((id) => getQuestionById(id, day));
    if (scheduledQuestions.length !== DAILY_QUESTION_COUNT || scheduledQuestions.some((question) => !question)) {
      throw new Error(`Invalid daily schedule for ${day}`);
    }
    const run = scheduledQuestions as Question[];
    dailyCache.set(day, run);
    return run;
  }

  const exclude: string[] = [];
  for (let k = 1; k <= 30; k++) {
    const prev = shiftDay(day, -k);
    if (LEGACY_DAYS[prev]) {
      exclude.push(...LEGACY_DAYS[prev].map((question) => question.id));
    } else if (DAILY_SCHEDULE[prev]) {
      // Preserve the pre-audit exclusion history for future unscheduled voyages. The
      // December 15–17 snapshots use new IDs, but should not change other days' rolls.
      exclude.push(...(prev === "2026-12-15" ? [
        "q-sky-island-warriors", "q-marine-bases", "q-nami-usopp-chopper-moves",
        "q-smile-users", "q-royalty", "q-food-fruits", "q-corrida-colosseum",
      ] : prev === "2026-12-16" ? [
        "q-been-wano", "q-canon-arcs", "q-luffy-moves", "q-wg-branches",
        "q-marine-admirals-fleet", "q-fly", "q-emperors",
      ] : prev === "2026-12-17" ? [
        "q-arc-romance-dawn", "q-poneglyph-loc", "q-vegapunk-tech", "q-akazaya",
        "q-straw-hat-epithets", "q-zoan-user", "q-grand-line-travel",
      ] : (DAILY_REPLACEMENT_EXCLUSIONS[prev] ?? DAILY_SCHEDULE[prev])));
    } else {
      exclude.push(...pickRunQuestions([], mulberry32(hash(`luffillion-daily-${prev}`))).map((q) => q.id));
    }
  }
  // The draw picks from the plain bank; the checked version of each question is the one that is played.
  const run = pickRunQuestions(exclude, mulberry32(hash(`luffillion-daily-${day}`))).map((q) => getQuestionById(q.id, day) ?? q);
  dailyCache.set(day, run);
  return run;
}

/** True for a question that belongs only to a voyage that hasn't sailed yet, so nobody can look it up early. */
export function isUpcomingQuestion(id: string, today: string = todayKey()): boolean {
  const days = Object.keys(DAILY_SCHEDULE).filter((day) => DAILY_SCHEDULE[day].includes(id));
  return days.length > 0 && days.every((day) => day > today);
}

export function msUntilNextDay(now: Date = new Date()): number {
  const currentKey = todayKey(now);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    hour12: false,
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(now);
  const h = parseInt(parts.find((p) => p.type === "hour")?.value ?? "0", 10) % 24;
  const m = parseInt(parts.find((p) => p.type === "minute")?.value ?? "0", 10);
  const s = parseInt(parts.find((p) => p.type === "second")?.value ?? "0", 10);
  const ms = now.getMilliseconds();

  // Approximate ms remaining until 12:00 AM Eastern:
  const approxRemaining = ((23 - h) * 3600 + (59 - m) * 60 + (60 - s)) * 1000 - ms;
  let target = new Date(now.getTime() + approxRemaining);

  // Exact boundary alignment when the Eastern date key changes:
  while (todayKey(target) === currentKey) {
    target = new Date(target.getTime() + 1000);
  }
  while (todayKey(new Date(target.getTime() - 1000)) !== currentKey) {
    target = new Date(target.getTime() - 1000);
  }
  return Math.max(0, target.getTime() - now.getTime());
}

export function parseEntries(question: Question): ParsedEntry[] {
  const out: ParsedEntry[] = [];
  const seenNames = new Set<string>();
  const tiers: readonly Tier[] = question.tiers["fake-luffillion"]?.length
    ? [...TIER_ORDER, "fake-luffillion"] : TIER_ORDER;
  for (const tier of tiers) {
    for (const raw of question.tiers[tier] ?? []) {
      const names = raw.split("|").map((s) => s.trim()).filter(Boolean);
      if (names.length === 0) continue;
      const canonKey = normalize(names[0]);
      if (seenNames.has(canonKey)) continue;
      seenNames.add(canonKey);
      const allKeys = [
        ...names.map(normalize),
        ...names.filter((n) => /['’]/.test(n)).map((n) => normalize(n.replace(/['’]/g, ""))),
      ].filter(Boolean);
      out.push({
        name: names[0],
        tier,
        points: TIER_CONFIG[tier].points,
        rawParts: names,
        keys: [...new Set(allKeys)],
      });
    }
  }
  return out;
}

function isFruitKey(key: string): boolean {
  return / no mi\b/.test(key) || /(^| )model /.test(key) || key.endsWith(" fruit");
}

/** "ryu ryu no mi model pteranodon" -> { family: "ryu ryu no mi", model: "pteranodon" }. */
function fruitParts(key: string): { family: string; model: string } {
  const m = key.match(/^(.*?)(?:^| )model (.+)$/);
  if (!m) return { family: "", model: "" };
  return { family: m[1].trim(), model: m[2].trim() };
}

/** "ryu ryu no mi" / "dragon dragon fruit" -> "ryu ryu" / "dragon dragon". */
function fruitFamilyShort(family: string): string {
  return family.replace(/ (no mi|fruit)$/, "").trim();
}

function deriveVariants(questionId: string, entry: ParsedEntry): string[] {
  const variants = new Set<string>();
  const isLuffillion = entry.tier === "luffillion";

  for (const key of entry.keys) {
    if (questionId === "devil-fruits" || isFruitKey(key)) {
      if (key.includes(" no mi")) {
        variants.add(key.replace(/ no mi\b/g, "").replace(/\s+/g, " ").trim());
        variants.add(key.replace(/ no mi\b/g, " fruit").replace(/\s+/g, " ").trim());
      }
      if (key.endsWith(" fruit")) {
        variants.add(key.slice(0, -6).trim());
      }
      const doubledFruit = /^([a-z0-9]+) \1 (fruit|no mi)$/.exec(key);
      if (doubledFruit && !isLuffillion && doubledFruit[1].length >= 3) {
        variants.add(`${doubledFruit[1]} fruit`);
        variants.add(doubledFruit[1]);
      }
      // Zoan models: "Ryu Ryu no Mi, Model: Pteranodon" also takes "Pteranodon", "Model Pteranodon",
      // "Pteranodon Fruit", "Ryu Ryu Pteranodon", "Ryu Ryu Model Pteranodon"... (the bare family name
      // is added separately in getIndex, since several models share it).
      const { family, model } = fruitParts(key);
      if (model && model.length >= 3) {
        variants.add(model);
        variants.add(`model ${model}`);
        variants.add(`${model} fruit`);
        variants.add(`${model} model`);
        if (family) {
          const short = fruitFamilyShort(family);
          for (const f of [short, `${short} no mi`, `${short} fruit`]) {
            variants.add(`${f} ${model}`);
            variants.add(`${f} model ${model}`);
          }
        }
      }
    } else if (questionId === "arcs") {
      const stripped = key.replace(/ (arc|saga|special)$/, "").trim();
      if (stripped.length >= 3) variants.add(stripped);
      if (!key.endsWith(" arc")) variants.add(`${key} arc`);
    } else if (questionId === "locations" && !isLuffillion) {
      const stripped = key.replace(/ (island|islands|kingdom|village|town|archipelago|country|city)$/, "").trim();
      if (stripped.length >= 4) variants.add(stripped);
    } else if (questionId === "crews" && !isLuffillion) {
      const stripped = key.replace(/ (pirates|crew|family|clan|army|alliance|navy|marines)$/, "").trim();
      if (stripped.length >= 4) {
        variants.add(stripped);
        variants.add(`${stripped} crew`);
        variants.add(`${stripped} pirates`);
      }
    } else if (questionId === "techniques") {
      if (key.startsWith("gomu gomu no ")) {
        const move = key.slice("gomu gomu no ".length).trim();
        variants.add(`gum gum ${move}`);
        if (!isLuffillion && move.length >= 4) variants.add(move);
      }
      if (key.startsWith("gum gum ")) {
        const move = key.slice("gum gum ".length).trim();
        variants.add(`gomu gomu no ${move}`);
        if (!isLuffillion && move.length >= 4) variants.add(move);
      }
    } else if (questionId === "characters" && !isLuffillion) {
      const stripped = key
        .replace(
          /^(monkey d|portgas d|gol d|marshall d|trafalgar d water|trafalgar|jaguar d|rocks d|nefertari|donquixote|charlotte|vinsmoke|kozuki|shimotsuki|kurozumi|figarland|saint|dr|captain|vice admiral|admiral|princess|king|queen|duke|master|sir) /,
          "",
        )
        .trim();
      if (stripped.length >= 4) variants.add(stripped);
    } else if ((questionId === "swords" || questionId === "ships") && !isLuffillion) {
      const stripped = key.replace(/ (sword|swords|blade|blades|ship|boat)$/, "").trim();
      if (stripped.length >= 4) variants.add(stripped);
    } else if (questionId === "q-seastone-item") {
      const prefixes = ["seastone", "sea stone", "sea prism stone", "sea prism", "kairoseki"];
      const matchPrefix = prefixes.find((p) => key.startsWith(`${p} `));
      if (matchPrefix) {
        const rest = key.slice(matchPrefix.length + 1).trim();
        if (rest.length >= 3) {
          for (const p of prefixes) variants.add(`${p} ${rest}`);
          if (!isLuffillion) variants.add(rest);
        }
      }
      if (key.includes(" seastone ")) {
        for (const p of prefixes) variants.add(key.replace(" seastone ", ` ${p} `));
      }
    }
  }

  if (questionId === "techniques" && !isLuffillion) {
    for (const raw of entry.rawParts) {
      if (raw.includes(":")) {
        const parts = raw.split(":").map((p) => normalize(p));
        for (const p of parts) {
          if (p.length >= 4) variants.add(p);
        }
      }
    }
  }

  return [...variants].filter(Boolean);
}

// Reviewed identity-specific aliases, not a general rule that accepts arbitrary ranks or owners.
// Anchors are exact listed answer keys; these tables never add an answer to a question.
const ADMIRAL_ALIASES = [
  { anchors: ["kizaru", "borsalino"], aliases: ["Admiral Kizaru", "Admiral Borsalino"] },
  { anchors: ["akainu", "sakazuki"], aliases: ["Admiral Akainu", "Admiral Sakazuki", "Fleet Admiral Akainu", "Fleet Admiral Sakazuki"] },
  { anchors: ["aokiji", "kuzan"], aliases: ["Admiral Aokiji", "Admiral Kuzan"] },
  { anchors: ["fujitora", "issho"], aliases: ["Admiral Fujitora", "Admiral Issho"] },
  { anchors: ["ryokugyu", "aramaki", "green bull", "greenbull"], aliases: ["Admiral Ryokugyu", "Admiral Aramaki", "Admiral Green Bull"] },
];

// Only apply owner descriptions in weapon contexts. Some names (e.g. Ace) can also
// refer to characters, so they deliberately aren't inferred from the name alone.
const WEAPON_ALIASES = [
  // Keep older snapshots anchored to their original display name; new banks use Kazemachi.
  { anchors: ["kazemachi"], aliases: ["Rayleigh's sword", "Rayleigh's saber", "Rayleigh's sabre", "Silvers Rayleigh's sword"] },
  { anchors: ["rayleigh s saber", "rayleighs saber", "rayleigh s sword", "rayleighs sword"], aliases: ["Rayleigh's sword", "Rayleigh's saber", "Rayleigh's sabre", "Silvers Rayleigh's sword"] },
  { anchors: ["gryphon", "griffin"], aliases: ["Shanks' sword"] },
  { anchors: ["kikoku"], aliases: ["Law's sword"] },
  { anchors: ["yoru", "kokuto yoru", "black blade yoru"], aliases: ["Mihawk's sword"] },
  { anchors: ["rai u", "raiu"], aliases: ["Shiryu's sword"] },
  { anchors: ["durandal"], aliases: ["Cavendish's sword"] },
  { anchors: ["shigure"], aliases: ["Tashigi's sword"] },
  { anchors: ["soul solid"], aliases: ["Brook's sword"] },
];

function reviewedVariants(question: Question, entry: ParsedEntry, explicit: Map<string, ParsedEntry>): string[] {
  const letter = /--starts-([a-z])$/.exec(question.id)?.[1];
  const weaponContext = question.matchAs === "swords" || /(?:^|--or--)swords(?:--|$)/.test(question.id)
    || /\b(?:sword|swords|weapon|weapons|blade|blades|meito)\b/i.test(question.prompt);
  const groups = weaponContext ? [...ADMIRAL_ALIASES, ...WEAPON_ALIASES] : ADMIRAL_ALIASES;
  const result: string[] = [];
  for (const group of groups) {
    // Union banks can list the same identity twice. Use the first anchor's existing
    // exact-match winner so the added spelling follows the same scoring as that name.
    const anchor = group.anchors.find((key) => explicit.has(key));
    if (!anchor || explicit.get(anchor) !== entry) continue;
    for (const alias of group.aliases) {
      for (const key of [normalize(alias), normalize(alias.replace(/['’]/g, ""))]) {
        // Letter questions filter each spelling, not just the identity behind it.
        if (key && (!letter || key.replace(/[^a-z]/g, "").startsWith(letter))) result.push(key);
      }
    }
  }
  return result;
}

// Keyed by the question object, not its id: a legacy day or Ranked can reuse an id with a different answer list.
const indexCache = new WeakMap<Question, Map<string, ParsedEntry>>();

// Every name the main Devil Fruits list gives a fruit, keyed by each of them: "suna suna no mi" ->
// ["sand sand fruit"], "uo uo no mi model seiryu" -> ["fish fish fruit model azure dragon"], "smile" ->
// ["artificial devil fruit"]. Only fruit-like answer keys look it up, so a character called "Nika" stays a character.
let fruitNames: Map<string, string[]> | null = null;
function getFruitNames(): Map<string, string[]> {
  if (fruitNames) return fruitNames;
  const map = new Map<string, string[]>();
  const df = QUESTION_BANK.find((q) => q.id === "devil-fruits");
  for (const raw of df ? TIER_ORDER.flatMap((t) => df.tiers[t]) : []) {
    const keys = [...new Set(raw.split("|").map(normalize).filter(Boolean))];
    for (const k of keys) map.set(k, [...new Set([...(map.get(k) ?? []), ...keys.filter((o) => o !== k)])]);
  }
  return (fruitNames = map);
}

/** Questions (Ranked's) whose Devil Fruit answers also take the fruit's English names. */
const fruitAliasQuestions = new WeakSet<Question>();
export function acceptEnglishFruitNames(questions: Question[]): void {
  for (const q of questions) fruitAliasQuestions.add(q);
}


function getIndex(question: Question): Map<string, ParsedEntry> {
  const cached = indexCache.get(question);
  if (cached) return cached;

  const entries = parseEntries(question);
  const map = new Map<string, ParsedEntry>();

  // Canonical names keep their listed tier; aliases fill only unclaimed keys.
  for (const entry of entries) {
    const canonical = entry.keys[0];
    if (canonical && !map.has(canonical)) map.set(canonical, entry);
  }
  for (const entry of entries) {
    for (const alias of entry.keys.slice(1)) {
      if (!map.has(alias)) map.set(alias, entry);
    }
  }

  // The fruit's other names (English ones included) fill whatever the listed aliases left unclaimed, and feed the derived
  // shortcuts below ("Sand-Sand", "Sand Sand Fruit"...) like a listed alias would.
  const variantSource = new Map<ParsedEntry, ParsedEntry>();
  if (fruitAliasQuestions.has(question)) {
    const names = getFruitNames();
    for (const entry of entries) {
      const extra = entry.keys
        .filter((k) => isFruitKey(k) || k === "smile")
        .flatMap((k) => names.get(k) ?? [])
        .filter((k) => !entry.keys.includes(k));
      if (!extra.length) continue;
      for (const k of extra) if (!map.has(k)) map.set(k, entry);
      variantSource.set(entry, { ...entry, keys: [...entry.keys, ...new Set(extra)] });
    }
  }

  // Pass 2: Derived convenience aliases (only added when unambiguous across the whole question).
  const candidates = new Map<string, ParsedEntry | null>();
  for (const entry of entries) {
    for (const variant of [...deriveVariants(question.matchAs ?? question.id, variantSource.get(entry) ?? entry), ...reviewedVariants(question, entry, map)]) {
      if (map.has(variant)) continue;
      const existing = candidates.get(variant);
      if (existing === undefined) {
        candidates.set(variant, entry);
      } else if (existing !== entry) {
        candidates.set(variant, null); // ambiguous -> skip
      }
    }
  }

  for (const [variant, entry] of candidates) {
    if (entry && !map.has(variant)) {
      map.set(variant, entry);
    }
  }

  // Pass 3: a bare Devil Fruit family name ("Ryu Ryu no Mi", "Dragon-Dragon Fruit") counts as the
  // least niche model listed for it, when the family isn't an answer of its own.
  for (const entry of entries) {
    for (const key of entry.keys) {
      const { family } = fruitParts(key);
      if (!family || !/ (no mi|fruit)$/.test(family)) continue;
      const short = fruitFamilyShort(family);
      for (const f of [family, short, `${short} no mi`, `${short} fruit`]) {
        if (f.length >= 4 && !map.has(f)) map.set(f, entry);
      }
    }
  }

  indexCache.set(question, map);
  return map;
}

/** Builds a question's answer and spell-check indexes ahead of the first guess. */
export function warmQuestion(question: Question): void {
  getFuzzyKeys(question);
  getKnownNames();
}

export function checkGuess(question: Question, guess: string): ParsedEntry | null {
  const key = normalize(guess);
  if (!key) return null;
  // Amounts must retain their decimal point. Other categories can ignore punctuation.
  if (question.id === "daily-jan01-05") {
    const value = guess.trim().toLowerCase().replace(/\s*(?:berries|berry|beli|belly|berrys|beris)$/i, "").trim();
    const amount = value.match(/^((?:\d{1,3}(?:[, ]\d{3})+|\d+)(?:\.\d+)?)\s*(m|mm|mil|million|b|bil|billion)?$/);
    if (amount) {
      const scale = !amount[2] ? 1 : amount[2].startsWith("b") ? 1e9 : 1e6;
      const total = Number(amount[1].replace(/[, ]/g, "")) * scale;
      return getIndex(question).get(String(total)) ?? null;
    }
    if (/\d/.test(value) && !/^1\s+billion\s+500\s+million$/.test(value)) return null;
  }
  if (question.id === "daily-jan01-02" && /^(?:hito hito no mi|human human fruit)$/.test(key)) return null;
  if (question.id === "daily-jan01-07" && key === "kurozumi") return null;
  return getIndex(question).get(key) ?? null;
}

/** The fewest letters that are accepted for one of a question's answers. */
export function shortestAccepted(question: Question, name: string): number | null {
  const entry = checkGuess(question, name);
  if (!entry) return null;
  let best = Infinity;
  for (const [key, e] of getIndex(question)) if (e === entry) best = Math.min(best, compact(key).length);
  return Number.isFinite(best) ? best : null;
}

export function totalAnswers(question: Question): number {
  return parseEntries(question).length;
}

export function tierCounts(question: Question): Record<Tier, number> {
  const counts = {
    common: 0,
    uncommon: 0,
    rare: 0,
    epic: 0,
    luffillion: 0,
    ...(question.tiers["fake-luffillion"]?.length ? { "fake-luffillion": 0 } : {}),
  } as Record<Tier, number>;
  for (const entry of parseEntries(question)) {
    counts[entry.tier]++;
  }
  return counts;
}

// ---------- Auto-correct: find the closest answer to a near-miss ----------
function levenshtein(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur: number[] = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      // swapped neighbours count as one typo ("zoor" -> "zoro")
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

function allowedDistance(len: number): number {
  if (len <= 2) return 0;
  if (len <= 4) return 1;
  if (len <= 7) return 2;
  if (len <= 12) return 3;
  return 4;
}

const compact = (s: string) => s.replace(/ /g, "");

// Sound-alike skeleton so common misspellings collapse to the same key:
// "Rayleigh"/"Raleigh", "Kaido"/"Kaidou", "Shirahoshi"/"Shirahosi", "Zorro"/"Zoro", "Chopper"/"Choper".
function phonetic(s: string): string {
  let p = compact(s);
  p = p
    .replace(/ph/g, "f")
    .replace(/ck/g, "k")
    .replace(/q/g, "k")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/c/g, "k")
    .replace(/x/g, "ks")
    .replace(/z/g, "s")
    .replace(/y/g, "i")
    .replace(/w/g, "u")
    .replace(/v/g, "b")
    .replace(/gh/g, "")
    .replace(/(?!^)h/g, "")
    .replace(/ou|oo|uu/g, "u")
    .replace(/ee|ie|ei|ii/g, "i")
    .replace(/ai|ay/g, "ai")
    .replace(/([a-z])\1+/g, "$1");
  // trailing vowels are often dropped/added ("Enel"/"Eneru", "Kaidou")
  return p.replace(/([^aeiou])[aeiou]$/, "$1");
}

interface FuzzyKey {
  entry: ParsedEntry;
  raw: string;
  words: string[];
  ph: string;
  tokens: { tok: string; ph: string }[];
}

const fuzzyCache = new WeakMap<Question, FuzzyKey[]>();

function getFuzzyKeys(question: Question): FuzzyKey[] {
  const cached = fuzzyCache.get(question);
  if (cached) return cached;
  const out: FuzzyKey[] = [];
  for (const [candidate, entry] of getIndex(question)) {
    const raw = compact(candidate);
    if (raw.length < 3) continue;
    out.push({
      entry,
      raw,
      words: candidate.split(" "),
      ph: phonetic(candidate),
      tokens: candidate
        .split(" ")
        .filter((w) => w.length >= 5 && !["model", "fruit", "pirates", "island", "kingdom"].includes(w))
        .map((tok) => ({ tok, ph: phonetic(tok) })),
    });
  }
  fuzzyCache.set(question, out);
  return out;
}

// Returns the display name of the closest answer if the guess looks like a misspelling.
export function suggestGuess(question: Question, guess: string): string | null {
  const key = normalize(guess);
  if (key.length < 3) return null;
  const ck = compact(key);
  const pk = phonetic(key);
  const tierRank: Record<Tier, number> = { common: 0, uncommon: 1, rare: 2, epic: 3, luffillion: 4, "fake-luffillion": 1 };
  let best: { entry: ParsedEntry; score: number } | null = null;

  const consider = (entry: ParsedEntry, score: number) => {
    // Prefer lower edit score; on ties prefer the more famous (lower tier) answer.
    if (!best || score < best.score || (score === best.score && tierRank[entry.tier] < tierRank[best.entry.tier])) {
      best = { entry, score };
    }
  };

  for (const fk of getFuzzyKeys(question)) {
    if (fk.raw === ck) return fk.entry.name; // only spacing/punctuation differs
    if (fk.ph === pk && pk.length >= 3) {
      consider(fk.entry, 0.5); // sounds the same
      continue;
    }
    const max = allowedDistance(Math.min(fk.raw.length, ck.length));
    if (max > 0) {
      // Short guesses must at least start with the same letter to avoid wild guesses.
      if (ck.length <= 4 && fk.raw[0] !== ck[0]) continue;
      const d = levenshtein(ck, fk.raw, max);
      if (d <= max) consider(fk.entry, d);
      const pmax = Math.max(1, max - 1);
      const pd = levenshtein(pk, fk.ph, pmax);
      if (pd <= pmax) consider(fk.entry, pd + 0.25);
    }
    // Misspelled single word of a longer name ("Doflamigo", "Katakri", "Neferteri").
    if (ck.length >= 5 && !key.includes(" ")) {
      for (const { tok, ph: tokPh } of fk.tokens) {
        const tmax = tok.length <= 7 ? 1 : 2;
        const td = levenshtein(ck, tok, tmax);
        if (td <= tmax) consider(fk.entry, td + 0.6);
        else if (tokPh === pk) consider(fk.entry, 0.9);
      }
    }
  }
  const found = best as { entry: ParsedEntry; score: number } | null;
  return found ? found.entry.name : null;
}

// ---------- Slight misspellings count as the answer ----------
/** How many typos still count, by the length of the real answer. Anything looser is only a "did you mean?". */
function slightDistance(len: number): number {
  if (len < 4) return 0;
  if (len <= 7) return 1;
  if (len <= 12) return 2;
  return 3;
}

const digits = (s: string) => s.replace(/\D+/g, " ").trim();

/** Every name in the game with every other spelling listed beside it, so a real name is never taken for a typo. */
interface KnownNames {
  same: Map<string, Set<string>>;
  byLength: Map<number, string[]>;
}
let knownNames: KnownNames | null = null;
function getKnownNames(): KnownNames {
  if (knownNames) return knownNames;
  const same = new Map<string, Set<string>>();
  for (const q of QUESTION_BANK) {
    for (const entry of parseEntries(q)) {
      const keys = entry.keys.map(compact);
      for (const key of keys) {
        const set = same.get(key) ?? new Set<string>();
        for (const other of keys) set.add(other);
        same.set(key, set);
      }
    }
  }
  const byLength = new Map<number, string[]>();
  for (const key of same.keys()) byLength.set(key.length, [...(byLength.get(key.length) ?? []), key]);
  return (knownNames = { same, byLength });
}

/** True when the typed text is, or is at least as close to, the name of something else in the game. */
function namesSomethingElse(typed: string, entry: ParsedEntry, distance: number): boolean {
  const { same, byLength } = getKnownNames();
  const own = new Set(entry.keys.map(compact));
  const isOwn = (key: string) => {
    if (own.has(key)) return true;
    for (const other of same.get(key) ?? []) if (own.has(other)) return true;
    return false;
  };
  for (let len = typed.length - distance; len <= typed.length + distance; len++) {
    for (const key of byLength.get(len) ?? []) {
      if (levenshtein(typed, key, distance) <= distance && !isOwn(key)) return true;
    }
  }
  return false;
}

/** The answer behind a slight misspelling ("Doflamigo", "Raleigh"), or null when the guess is further off than that. */
function slightMisspelling(question: Question, guess: string): ParsedEntry | null {
  const key = normalize(guess);
  const typed = compact(key);
  if (typed.length < 4) return null;
  const letterQuestion = /--starts-[a-z]$/.test(question.id);
  const sound = phonetic(key);
  const words = key.split(" ");
  let best: { entry: ParsedEntry; distance: number } | null = null;
  for (const fk of getFuzzyKeys(question)) {
    // "Mr. 5" and "Mr. 7" are one letter apart and two different people.
    if (digits(fk.raw) !== digits(typed)) continue;
    if ((letterQuestion || fk.raw.length <= 5) && fk.raw[0] !== typed[0]) continue;
    // One more letter is forgiven when the two still sound the same ("Kidd" for "Kid").
    const max = slightDistance(fk.raw.length) + (sound.length >= 3 && sound === fk.ph ? 1 : 0);
    if (!max) continue;
    const distance = levenshtein(typed, fk.raw, max);
    if (distance > max) continue;
    // Every word has to be close by itself: "Akainu and Kizaru" is not a typo of "Akainu and Aokiji".
    if (words.length === fk.words.length && words.length > 1 &&
      words.some((word, i) => word !== fk.words[i] && levenshtein(word, fk.words[i], 2) > Math.max(1, slightDistance(fk.words[i].length)))) continue;
    if (!best || distance < best.distance ||
      (distance === best.distance && fk.entry.points < best.entry.points)) best = { entry: fk.entry, distance };
  }
  if (!best || (best.distance > 0 && namesSomethingElse(typed, best.entry, best.distance))) return null;
  return best.entry;
}

// Keep real names and terms from being autocorrected into unrelated January 2 answers.
const jan02Excluded: Record<string, readonly string[]> = {
  "daily-jan02-01": ["coup de burst"],
  "daily-jan02-02": ["boronoa boro"],
  "daily-jan02-03": ["charles", "miho", "morkin", "ropponmatsu", "teru"],
  "daily-jan02-04": ["ellio", "roule"],
  "daily-jan02-05": ["boronoa boro", "drayke"],
  "daily-jan02-06": ["boronoa boro", "clapper", "drayke", "hamburg", "kamonegi", "miho", "pigman", "scarlett", "vinsmoke sora"],
  "daily-jan02-07": ["boar"],
};

/** What a player's typed guess counts as: an exact answer, or a slight misspelling of one. */
export function acceptGuess(question: Question, guess: string): ParsedEntry | null {
  if (question.id.startsWith("daily-jan02-") && jan02Excluded[question.id]?.includes(normalize(guess))) return null;
  const exact = checkGuess(question, guess);
  if (exact || question.id === "daily-jan01-05") return exact;
  if (question.id === "daily-jan01-02" && /^(?:hito hito no mi|human human fruit)$/.test(normalize(guess))) return null;
  if (question.id === "daily-jan01-03" && normalize(guess) === "roule") return null;
  if (question.id === "daily-jan01-07" && /^(?:pigman|kamonegi|kurozumi)$/.test(normalize(guess))) return null;
  return slightMisspelling(question, guess);
}
