import type { PlaceId } from "./places";
/** The Lost Voyage: sixty levels through twenty real places of One Piece that were never a stop last season, from Luffy's home village to the kingdom the world forgot. */
export const NEED = 7, HEARTS = 3, COUNT = 60;
/** Each time you finish, the next voyage gives you less time. */
export const secondsFor = (voyage: number) => Math.max(14, 28 - (voyage - 1) * 4), stormFor = (voyage: number) => Math.max(50, 90 - (voyage - 1) * 10);
/** What a wrong answer takes off the clock. */
export const WRONG_SECONDS = 3;
/** A skipped question costs a heart. A storm has no hearts, so there it costs this much of the one clock. */
export const SKIP_SECONDS = 10;
/** What drifts through the air there. */
export type Air = "petal" | "spray" | "ember" | "bubble" | "dust" | "mote";
export interface Realm { name: string; relic: string; sea: [string, string]; kind: "water" | "space"; song: string; stops: [PlaceId, string, Air][]; foes: [string, string][] }
export const REALMS: readonly Realm[] = [
  { name: "East Blue", relic: "Straw hat", sea: ["#1470b4", "#58c8dc"], song: "m2", kind: "water", stops: [["foosha", "Foosha Village", "mote"], ["shimotsuki", "Shimotsuki Village", "petal"]], foes: [["higuma", "Higuma"], ["alvida", "Alvida"], ["morgan", "Captain Morgan"], ["kuro", "Kuro"], ["don-krieg", "Don Krieg"], ["arlong", "Arlong"]] },
  { name: "The Grand Line", relic: "Strange fruit", sea: ["#14609c", "#4cb4cc"], song: "m3", kind: "water", stops: [["reverse", "Reverse Mountain", "spray"], ["capes", "Twin Cape", "spray"]], foes: [["mr-9", "Mr. 9"], ["miss-valentine", "Miss Valentine"], ["mr-5", "Mr. 5"], ["mr-3", "Mr. 3"], ["daz-bones", "Daz Bones"], ["crocodile", "Crocodile"]] },
  { name: "Two Years Apart", relic: "Wind knot", sea: ["#24508c", "#5c9cc4"], song: "m2", kind: "water", stops: [["weatheria", "Weatheria", "mote"], ["kuraigana", "Kuraigana Island", "dust"]], foes: [["caribou", "Caribou"], ["demaro-black", "Demaro Black"], ["sentomaru", "Sentomaru"], ["perona", "Perona"], ["rayleigh", "Rayleigh"], ["mihawk-strongest", "Mihawk"]] },
  { name: "The Revolution", relic: "Rebel flag", sea: ["#3468a8", "#88c4d8"], song: "m3", kind: "water", stops: [["momoiro", "Momoiro Island", "petal"], ["baltigo", "Baltigo", "dust"]], foes: [["bon-clay", "Bon Clay"], ["inazuma", "Inazuma"], ["ivankov", "Ivankov"], ["jewelry-bonney", "Bonney"], ["sabo", "Sabo"], ["dragon-full", "Dragon"]] },
  { name: "The Emperors' Sea", relic: "Pirate skull", sea: ["#3c2c6c", "#7c68ac"], song: "m2", kind: "water", stops: [["karaibari", "Karai Bari Island", "mote"], ["hachinosu", "Hachinosu", "ember"]], foes: [["cabaji", "Cabaji"], ["mohji", "Mohji"], ["buggy", "Buggy"], ["gecko-moria", "Gecko Moria"], ["shiryu", "Shiryu"], ["blackbeard-full", "Blackbeard"]] },
  { name: "The Red Line", relic: "Royal crown", sea: ["#1c74b8", "#7cd0e4"], song: "m4", kind: "water", stops: [["redport", "Red Port", "spray"], ["marygeoise", "Mary Geoise", "petal"]], foes: [["wapol", "Wapol"], ["ryokugyu", "Ryokugyu"], ["fujitora", "Fujitora"], ["sengoku", "Sengoku"], ["rob-lucci-awakened", "Rob Lucci"], ["saint-garling", "Garling"]] },
  { name: "Ohara", relic: "Forbidden book", sea: ["#2c3c68", "#8c6470"], song: "m4", kind: "water", stops: [["ohara", "Ohara", "mote"], ["buster", "The Burning of Ohara", "ember"]], foes: [["fukuro", "Fukuro"], ["kumadori", "Kumadori"], ["jabra", "Jabra"], ["kaku", "Kaku"], ["aokiji", "Aokiji"], ["akainu", "Akainu"]] },
  { name: "God Valley", relic: "Broken blade", sea: ["#241c40", "#7c3450"], song: "m5", kind: "water", stops: [["godvalley", "God Valley", "mote"], ["incident", "God Valley Incident", "ember"]], foes: [["prime-garp", "Garp"], ["prime-rayleigh", "Rayleigh"], ["big-mom-full", "Big Mom"], ["whitebeard-quake", "Whitebeard"], ["roger-prime", "Roger"], ["rocks-d-xebec", "Rocks"]] },
  { name: "The Moon", relic: "Moon gear", sea: ["#080a1c", "#20204c"], song: "m4", kind: "space", stops: [["fairyvearth", "Fairy Vearth", "dust"], ["birka", "Moon City", "mote"]], foes: [["satori", "Satori"], ["gedatsu", "Gedatsu"], ["ohm", "Ohm"], ["wyper", "Wyper"], ["urouge", "Urouge"], ["enel", "Enel"]] },
  { name: "The Void Century", relic: "The first dawn", sea: ["#3c3c90", "#e0a49c"], song: "m5", kind: "water", stops: [["seaforest", "The Sea Forest", "bubble"], ["ancient", "The Ancient Kingdom", "mote"]], foes: [["saint-ju-peter", "Ju Peter"], ["saint-mars", "Mars"], ["saint-warcury", "Warcury"], ["saint-saturn", "Saturn"], ["imu", "Imu"], ["joy-boy", "Joy Boy"]] },
];
export interface Level { no: number; realm: number; boss: boolean; /** One clock for all seven answers, and no hearts. */ storm: boolean; foe: readonly [string, string] }
export const LEVELS: readonly Level[] = REALMS.flatMap((r, i) => r.foes.map((foe, j) => ({ no: i * 6 + j + 1, realm: i, boss: j === 5, storm: j === 3, foe })));
export interface Stop { place: PlaceId; name: string; air: Air; realm: number; from: number; to: number }
export const STOPS: readonly Stop[] = REALMS.flatMap((r, i) => r.stops.map(([place, name, air], j) => ({ place, name, air, realm: i, from: i * 6 + j * 3 + 1, to: i * 6 + j * 3 + 3 })));
export const stopOf = (n: number) => STOPS[Math.floor((n - 1) / 3)];
