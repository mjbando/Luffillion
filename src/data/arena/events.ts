/** Everything the newer Davy Back events ask: who sails with whom, what happened first, and names to unscramble. */

/** "Crew|member;member". Nobody is listed under two crews, and crews that share a past are never dealt together. */
const CREWS = `Straw Hats|Luffy;Zoro;Nami;Usopp;Sanji;Chopper;Robin;Franky;Brook
Heart Pirates|Law;Bepo;Shachi;Penguin;Jean Bart;Ikkaku;Clione
Kid Pirates|Kid;Killer;Heat;Wire
Red Hair Pirates|Shanks;Benn Beckman;Lucky Roux;Yasopp;Limejuice;Hongo;Building Snake;Rockstar;Howling Gab
Whitebeard Pirates|Marco;Jozu;Vista;Thatch;Haruta;Namur;Rakuyo;Fossa;Atmos;Curiel;Kingdew;Blamenco
Beasts Pirates|Kaido;King;Queen;Jack;Ulti;Page One;Who's-Who;Black Maria;Sasaki;Holdem;Speed;Babanuki
Big Mom Pirates|Big Mom;Katakuri;Smoothie;Cracker;Perospero;Brulee;Oven;Daifuku;Pekoms;Tamago;Streusen;Flampe
Blackbeard Pirates|Burgess;Shiryu;Van Augur;Laffitte;Doc Q;Catarina Devon;Avalo Pizarro;Vasco Shot;Sanjuan Wolf
Donquixote Pirates|Doflamingo;Trebol;Diamante;Pica;Sugar;Baby 5;Senor Pink;Dellinger;Lao G;Machvise;Gladius;Buffalo;Jora
Roger Pirates|Roger;Rayleigh;Scopper Gaban;Crocus
Marines|Garp;Sengoku;Akainu;Kizaru;Fujitora;Ryokugyu;Smoker;Tashigi;Koby;Helmeppo;Tsuru;Momonga;Hina
CP9|Lucci;Kaku;Kalifa;Blueno;Jabra;Kumadori;Fukurou;Spandam
Baroque Works|Crocodile;Mr. 1;Miss Doublefinger;Bon Clay;Mr. 3;Miss Goldenweek;Mr. 4;Merry Christmas;Mr. 5;Miss Valentine;Miss Monday
Arlong Pirates|Arlong;Hatchan;Kuroobi;Chew
New Fish-Man Pirates|Hody Jones;Dosun;Zeo;Daruma;Ikaros Much;Hyouzou
Revolutionaries|Dragon;Sabo;Koala;Hack;Ivankov;Inazuma;Karasu;Morley;Lindbergh;Belo Betty
Kuja Pirates|Hancock;Sandersonia;Marigold;Marguerite;Sweet Pea;Aphelandra;Salome
Red Scabbards|Kin'emon;Kanjuro;Raizo;Kikunojo;Denjiro;Ashura Doji;Kawamatsu;Inuarashi;Nekomamushi
Foxy Pirates|Foxy;Porche;Hamburg;Pickles;Big Pan;Capote
Thriller Bark Pirates|Moria;Perona;Hogback;Absalom;Cindry;Oars
God's Army|Enel;Ohm;Satori;Gedatsu;Shura
Black Cat Pirates|Kuro;Jango;Sham;Buchi
Krieg Pirates|Don Krieg;Gin;Pearl`;
const APART = ["Heart Pirates+Donquixote Pirates", "Straw Hats+Baroque Works", "Straw Hats+Arlong Pirates", "Straw Hats+Revolutionaries", "Straw Hats+Red Hair Pirates", "Black Cat Pirates+Marines", "Blackbeard Pirates+Whitebeard Pirates", "Roger Pirates+Red Hair Pirates", "Red Scabbards+Roger Pirates", "Red Scabbards+Beasts Pirates", "Red Scabbards+Whitebeard Pirates", "Beasts Pirates+Big Mom Pirates", "Marines+Revolutionaries", "New Fish-Man Pirates+Arlong Pirates", "Baroque Works+Marines"].map((x) => x.split("+"));
export interface Haul { ask: string; bins: readonly (readonly [string, readonly string[]])[] }
const bins = (s: string) => s.split("\n").map((l) => { const [n, m] = l.split("|"); return [n, m.split(";")] as const; });
const crews = bins(CREWS);
/** Three crews that nobody could mix up by being right. */
export function crewHaul(R: () => number): Haul {
  const L: (typeof crews)[number][] = []; const all = crews.map((c) => [R(), c] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  for (const c of all) if (L.length < 3 && L.every((d) => !APART.some((p) => p.includes(c[0]) && p.includes(d[0])))) L.push(c);
  return { ask: "Whose crew is this?", bins: L };
}
export const HAULS: readonly Haul[] = [
  { ask: "What kind of Devil Fruit?", bins: bins("Logia|Flame-Flame;Smoke-Smoke;Sand-Sand;Ice-Ice;Rumble-Rumble;Glint-Glint;Magma-Magma;Swamp-Swamp;Gas-Gas;Snow-Snow;Woods-Woods\nParamecia|Chop-Chop;Barrier-Barrier;String-String;Op-Op;Love-Love;Flower-Flower;Door-Door;Wax-Wax;Bomb-Bomb;Tremor-Tremor;Slow-Slow;Shadow-Shadow;Paw-Paw\nZoan|Leopard;Giraffe;Phoenix;Mammoth;Falcon;Jackal;Bison;Azure Dragon;Brachiosaurus;Turtle") },
  { ask: "Where on the map is it?", bins: bins("East Blue|Foosha Village;Loguetown;Baratie;Cocoyasi Village;Orange Town;Syrup Village;Shells Town\nParadise|Alabasta;Water 7;Little Garden;Drum Island;Jaya;Enies Lobby;Whisky Peak;Amazon Lily\nNew World|Dressrosa;Wano;Whole Cake Island;Zou;Punk Hazard;Egghead;Elbaph;Hachinosu") },
  { ask: "What race are they?", bins: bins("Mink|Carrot;Wanda;Pedro;Pekoms;Bepo;Nekomamushi;Inuarashi\nGiant|Dorry;Brogy;Oimo;Kashii;Hajrudin;Saul;Loki;Jarul\nFish-Man or Mermaid|Jinbe;Arlong;Hatchan;Shirahoshi;Camie;Neptune;Hody Jones;Otohime") },
  { ask: "Whose attack is it?", bins: bins("Luffy|Red Hawk;Elephant Gun;King Kong Gun;Jet Gatling;Bajrang Gun;Gum-Gum Bazooka;Red Roc\nZoro|Oni Giri;Tora Gari;Shishi Sonson;Dai Shinkan;Sanzen Sekai;Asura\nSanji|Diable Jambe;Mouton Shot;Ifrit Jambe;Concasse;Collier Shoot;Veau Shot") },
  { ask: "Whose attack is it?", bins: bins("Nami|Thunderbolt Tempo;Mirage Tempo;Cyclone Tempo;Zeus Breeze Tempo\nUsopp|Exploding Star;Firebird Star;Usopp Hammer;Impact Wolf;Tabasco Star\nFranky|Radical Beam;Strong Right;Weapons Left;Coup de Vent;General Cannon") },
  { ask: "Whose ship is it?", bins: bins("Straw Hats|Going Merry;Thousand Sunny;Mini Merry\nEmperors|Moby Dick;Red Force;Queen Mama Chanter;Saber of Xebec\nOther captains|Polar Tang;Victoria Punk;Big Top;Thriller Bark;Oro Jackson;Sexy Foxy") },
];

/** The story in order. Two of these are only ever put side by side when they are well apart. */
export const STORY: readonly string[] = `Luffy meets Koby
Zoro joins the crew
Luffy fights Buggy in Orange Town
Usopp joins the crew
The crew gets the Going Merry
Zoro loses to Mihawk
Sanji joins the crew
Luffy beats Arlong
Lightning saves Luffy in Loguetown
The crew meets Laboon
The Whisky Peak party
Dorry and Brogy duel
Chopper joins the crew
Zoro beats Mr. 1
Luffy beats Crocodile
Robin joins the crew
Bellamy laughs at Luffy
The Merry flies to the sky
Luffy beats Enel
The Davy Back Fight with Foxy
Aokiji freezes Robin
Usopp fights Luffy
Luffy first shows Gear 2
The Straw Hats burn the World Government flag
Luffy beats Lucci
The Going Merry's funeral
Moria steals Luffy's shadow
Brook joins the crew
Luffy punches a Celestial Dragon
Kuma sends the crew flying
Luffy lands on Amazon Lily
Luffy breaks into Impel Down
Ace dies
Luffy rings the Ox Bell
The crew reunites after two years
Luffy beats Hody Jones
Luffy teams up with Law
Caesar is captured
Sabo gets the Flame-Flame Fruit
Luffy first shows Gear 4
Luffy beats Doflamingo
The crew reaches Zou
Luffy and Sanji fight
Big Mom's tea party
Luffy beats Katakuri
The Reverie begins
Luffy arrives in Wano
Luffy is locked up in Udon
The raid on Onigashima
Zoro beats King
Luffy first shows Gear 5
Luffy beats Kaido
Buggy becomes an Emperor
The crew reaches Egghead
Shanks crushes Kid
Garp fights at Hachinosu
Saturn arrives at Egghead
Vegapunk's message to the world
The crew reaches Elbaph
Robin meets Saul again`.split("\n");

/** "WORD|clue". Only the word itself counts. */
export const WORDS: readonly (readonly [string, string])[] = `ZORO|Pirate;NAMI|Pirate;USOPP|Pirate;SANJI|Pirate;CHOPPER|Pirate;ROBIN|Pirate;FRANKY|Pirate;BROOK|Pirate;JINBE|Pirate;LUFFY|Pirate;SHANKS|Pirate;BUGGY|Pirate;ALVIDA|Pirate;ARLONG|Pirate;CROCODILE|Pirate;MIHAWK|Pirate;HANCOCK|Pirate;MORIA|Pirate;PERONA|Pirate;MARCO|Pirate;KATAKURI|Pirate;YAMATO|Samurai at heart;KAIDO|Pirate;QUEEN|Pirate;KILLER|Pirate;HAWKINS|Pirate;BONNEY|Pirate;UROUGE|Pirate;BELLAMY|Pirate;CAVENDISH|Pirate;BARTOLOMEO|Pirate;REBECCA|Fighter;KYROS|Fighter;DOFLAMINGO|Pirate;TREBOL|Pirate;DIAMANTE|Pirate;SUGAR|Pirate;RAYLEIGH|Pirate;CROCUS|Doctor;WHITEBEARD|Pirate;BLACKBEARD|Pirate;SMOKER|Marine;TASHIGI|Marine;KOBY|Marine;HELMEPPO|Marine;SENGOKU|Marine;AKAINU|Marine;AOKIJI|Ice man;KIZARU|Marine;FUJITORA|Marine;SENTOMARU|Marine side;MAGELLAN|Warden;HANNYABAL|Jailer;IVANKOV|Revolutionary;INAZUMA|Revolutionary;DRAGON|Revolutionary;SABO|Revolutionary;KOALA|Revolutionary;VIVI|Princess;KAROO|Animal;SHIRAHOSHI|Princess;NEPTUNE|King;COBRA|King;CARROT|Mink;WANDA|Mink;PEDRO|Mink;BEPO|Mink;LABOON|Whale;ZUNESHA|Giant animal;HATTORI|Animal;ENEL|God of Skypiea;WYPER|Warrior;VEGAPUNK|Scientist;CAESAR|Scientist;HOGBACK|Doctor;KUREHA|Doctor;HIRILUK|Doctor;KALIFA|Secret agent;LUCCI|Secret agent;SPANDAM|Secret agent;MOMONOSUKE|Samurai;DENJIRO|Samurai;KAWAMATSU|Samurai;OROCHI|Shogun;HIYORI|From Wano;ALABASTA|Place;DRESSROSA|Place;SKYPIEA|Place;LOGUETOWN|Place;BARATIE|Restaurant;OHARA|Place;ELBAPH|Place;EGGHEAD|Place;WANO|Place;ONIGASHIMA|Place;MARINEFORD|Place;SABAODY|Place;RAINBASE|Town;ALUBARNA|Town;FOOSHA|Village;COCOYASI|Village;JAYA|Place;HACHINOSU|Place;BALTIGO|Place;WEATHERIA|Place;RUSUKAINA|Place;PLUTON|Ancient Weapon;POSEIDON|Ancient Weapon;URANUS|Ancient Weapon;PONEGLYPH|Thing;SHUSUI|Sword;ENMA|Sword;GRYPHON|Sword;DURANDAL|Sword;ROKUSHIKI|Fighting style;SANTORYU|Fighting style;SERAPHIM|Clone;PACIFISTA|Robot;SEASTONE|Material;LUNARIAN|Race;BUCCANEER|Race`.split(";").map((s) => s.split("|") as [string, string]);
