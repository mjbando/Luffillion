/**
 * Season II's animated captains. None of them can be found in an ordinary chest: Zunesha, Emet and Beast
 * Luffy are on the Season II pass, three celestials come from Celestial Chests, and Imu and Loki from the weekly raids.
 */
export const SEASON2_CHARACTERS = [
  { id: "zunesha", name: "Zunesha", shortName: "Zunesha", epithet: "The Walking Isle", achievementId: null, grade: "Epic", color: "#d393ff", detail: "An elephant that has walked the sea for a thousand years, with a country on its back.", how: "pass" },
  { id: "emet", name: "Emet", shortName: "Emet", epithet: "Joy Boy’s Final Gift", achievementId: null, grade: "Mythic", color: "#ff9393", detail: "The iron giant of the Void Century, still keeping a promise nobody else remembers.", how: "pass" },
  { id: "beast-luffy", name: "Beast Luffy", shortName: "Beast Luffy", epithet: "Heaven’s Judgment", achievementId: null, grade: "Celestial", color: "#89faff", detail: "The last reward of The Lost History, the Season II pass.", how: "pass" },
  { id: "celestial-king-harald", name: "King Harald", shortName: "King Harald", epithet: "Celestial captain", achievementId: null, grade: "Celestial", color: "#89faff", detail: "One of three captains hidden in Celestial Chests.", how: "chest" },
  { id: "celestial-kong", name: "Kong", shortName: "Kong", epithet: "Celestial captain", achievementId: null, grade: "Celestial", color: "#89faff", detail: "One of three captains hidden in Celestial Chests.", how: "chest" },
  { id: "celestial-ryuma", name: "Ryuma", shortName: "Ryuma", epithet: "Celestial captain", achievementId: null, grade: "Celestial", color: "#89faff", detail: "One of three captains hidden in Celestial Chests.", how: "chest" },
  { id: "celestial-imu", name: "Imu", shortName: "Imu", epithet: "Sovereign of the World", achievementId: null, grade: "Celestial", color: "#89faff", detail: "Won by defeating Imu in the weekly raid. Never found in a chest.", how: "raid" },
  { id: "celestial-loki", name: "Loki", shortName: "Loki", epithet: "The Accursed Prince", achievementId: null, grade: "Celestial", color: "#89faff", detail: "Won by defeating Loki in the weekly raid. Never found in a chest.", how: "raid" },
] as const;
export type Season2CharacterId = (typeof SEASON2_CHARACTERS)[number]["id"];
export type Season2Character = (typeof SEASON2_CHARACTERS)[number];
const BY_ID = new Map<string, Season2Character>(SEASON2_CHARACTERS.map((c) => [c.id, c]));
export const season2Character = (id: unknown): Season2Character | undefined => (typeof id === "string" ? BY_ID.get(id) : undefined);
export const isSeason2CharacterId = (id: unknown): id is Season2CharacterId => !!season2Character(id);

/** The three a Celestial Chest can hold, each as likely as the others. */
export const CELESTIAL_POOL = SEASON2_CHARACTERS.filter((c) => c.how === "chest").map((c) => c.id);
/** Only ever won in the weekly raid. */
export const RAID_CELESTIAL = "celestial-imu";
/** Every raid celestial, and who has to be beaten for them. */
export const RAID_CELESTIALS: Readonly<Record<string, string>> = { "celestial-imu": "Imu", "celestial-loki": "Loki" };
export const CELESTIAL_CHEST_PRICE = 10_000;
/** Opening one of these can also turn up a Celestial Chest. Chances out of 1,000. */
export const CELESTIAL_BONUS: Readonly<Record<string, number>> = { legendary: 1, mythic: 10 };
