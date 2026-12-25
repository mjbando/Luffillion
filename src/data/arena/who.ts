/** Who ate it: [fruit in English, sprite, pirate]. One fruit, one pirate. */
export const EATERS_MORE: readonly (readonly [string, string, string])[] = `Bomb-Bomb|mr-5|Mr. 5
Kilo-Kilo|miss-valentine|Miss Valentine
Wax-Wax|mr-3|Mr. 3
Dice-Dice|daz-bones|Mr. 1
Clone-Clone|bon-clay|Bon Clay
Munch-Munch|wapol|Wapol
Slip-Slip|alvida|Alvida
Mole-Mole|miss-merry-christmas|Merry Christmas
Door-Door|blueno|Blueno
Bubble-Bubble|kalifa|Kalifa
Shadow-Shadow|gecko-moria|Moria
Swim-Swim|senor-pink|Senor Pink
Ripple-Ripple|diamante|Diamante
Stick-Stick|trebol|Trebol
Stone-Stone|pica|Pica
Arms-Arms|baby-5|Baby 5
Spring-Spring|bellamy|Bellamy
Mark-Mark|vander-decken|Vander Decken
Swamp-Swamp|caribou|Caribou
Gas-Gas|caesar-clown|Caesar
Snow-Snow|monet|Monet
Snip-Snip|inazuma|Inazuma
Clear-Clear|shiryu|Shiryu
Mirror-Mirror|charlotte-brulee|Brulee
Magnet-Magnet|kid-awakened|Kid
Leopard|rob-lucci-awakened|Lucci
Azure Dragon|kaido-hybrid|Kaido
Soul-Soul|big-mom-full|Big Mom
Dark-Dark|blackbeard-full|Blackbeard
Brush-Brush|kanjuro|Kanjuro
Wash-Wash|tsuru|Tsuru
Woods-Woods|ryokugyu|Ryokugyu
Human-Human|chopper|Chopper
Turtle|pekoms|Pekoms
Egg-Egg|tamago|Tamago
Sun God Nika|luffy-gear-5-bajrang|Luffy`.split("\n").map((s) => s.split("|") as [string, string, string]);

/** Whose move is it: "name|sprite|move;move". Every move belongs to one pirate only. */
export const MOVERS: readonly (readonly [string, string, readonly string[]])[] = `Luffy|luffy|Red Hawk;Elephant Gun;King Kong Gun;Jet Gatling;Bajrang Gun;Red Roc;Gum-Gum Bazooka;Gum-Gum Rocket;Black Mamba;Leo Bazooka;Gum-Gum Balloon;Star Gun
Zoro|zoro|Oni Giri;Tora Gari;Shishi Sonson;Santoryu Ogi: Sanzen Sekai;Asura: Ichibugin;Dai Shinkan;Hiryu: Kaen;King of Hell: Dragon Damnation;Ul-Tora Gari
Sanji|sanji|Diable Jambe;Mouton Shot;Ifrit Jambe;Concasse;Collier Shoot;Anti-Manner Kick Course;Hell Memories;Sky Walk;Veau Shot;Beef Burst
Nami|nami|Thunderbolt Tempo;Mirage Tempo;Zeus Breeze Tempo;Cyclone Tempo;Thunder Charge;Thunder Lance Tempo;Rain Tempo
Usopp|usopp|Exploding Star;Firebird Star;Usopp Hammer;Tabasco Star;Impact Wolf;Rotten Egg Star;Lead Star;Usopp Rubber Band
Chopper|chopper|Kokutei: Roseo;Heavy Gong;Monster Point;Kung Fu Point;Horn Point;Guard Point;Arm Point
Robin|robin|Clutch;Mil Fleur;Gigantesco Mano;Cien Fleur: Wing;Demonio Fleur;Spider Net;Dos Fleur: Grab
Franky|franky|Radical Beam;Strong Right;Weapons Left;Coup de Vent;Franky Boxing;General Cannon;Coup de Boo;Master Nail
Brook|brook|Soul Solid;Hanauta Sancho: Yahazu Giri;Aubade Coup Droit;Lullaby Parry;Swallow Bond en Avant;Soul Parade
Jinbe|jinbe-warlord|Five Thousand Brick Fist;Vagabond Drill;Shark Brick Fist;Spear Wave;Ocean Current Shoulder Throw;Demon Brick Fist
Ace|ace|Fire Fist;Flame Emperor;Firefly;Cross Fire;Fire Pillar;Heat Haze
Law|law|Shambles;Gamma Knife;Injection Shot;Counter Shock;Puncture Wille;Mes;K-Room;Radio Knife
Kid|kid-awakened|Punk Gibson;Damned Punk;Assign;Punk Rotten;Punk Vise;Repel
Doflamingo|doflamingo|Birdcage;Overheat;Parasite;Five Color Strings;Off-White;Bullet String;God Thread;Black Knight
Crocodile|crocodile|Desert Spada;Sables;Ground Secco;Desert Girasole;Barchan;Ground Death;Sables: Pesado
Enel|enel|El Thor;Raigo;Sango;Amaru;Kari;Vari;Deathpiea
Lucci|rob-lucci-awakened|Rokuogan;Shigan: Oren;Rankyaku: Gaicho;Six King Pistol
Kaku|kaku|Rankyaku: Amane Dachi;Bigan;Giraffe Cannon;Bigan: Kirimanjaro
Kaido|kaido-hybrid|Thunder Bagua;Bolo Breath;Ragnaraku;Flame Bagua;Destroyer of Death: Thunder Bagua
Big Mom|big-mom-full|Ikoku Sovereignty;Heavenly Fire;Soul Pocus;Mama Raid;Maser Cannon;Fulgora
Katakuri|katakuri|Buzz Cut Mochi;Mochi Thrust;Peerless Donuts;Willow Mochi;Flowing Mochi
Blackbeard|blackbeard-full|Black Hole;Liberation;Black Vortex;Dark Water
Akainu|akainu|Great Eruption;Meteor Volcano;Hellhound
Aokiji|aokiji|Ice Age;Ice Time;Ice Saber;Ice Ball;Ice Block: Pheasant Beak
Kizaru|kizaru|Yata no Kagami;Ama no Murakumo;Eight-Span Mirror;Yasakani no Magatama
Fujitora|fujitora|Gravity Blade: Raging Tiger;Hell's Path
Shanks|shanks-divine|Divine Departure
Garp|prime-garp|Galaxy Impact;Fist Bone Meteor;Fist of Love
Hancock|boa-hancock|Slave Arrow;Perfume Femur;Pistol Kiss;Mero Mero Mellow
Moria|gecko-moria|Shadow's Asgard;Doppelman;Brick Bat;Black Box;Horn-Shaped Shadow
Marco|marco|Phoenix Brand;Blue Flames of Resurrection;Crane Talon
Yamato|yamato|Namuji Hyoga;Himorogiri;Mirror Mountain;Narikabura
King|king|Imperial Flaming Wings;Tempura Udon;Great Flaming Dragon
Queen|queen|Black Coffee;Brachio Bomber;Ice Oni;Brachio Launcher
Sabo|sabo|Dragon Claw Fist;Flame Dragon King;Dragon's Breath
Magellan|magellan|Venom Demon;Hydra;Poison Cloud;Chloro Ball
Buggy|buggy|Muggy Ball;Buggy Ball;Chop-Chop Cannon;Chop-Chop Festival
Bartolomeo|bartolomeo|Barrier Crash;Barrierbility: Stairs;Barrier Ball
Cavendish|cavendish|Biken: Blue Bird
Ivankov|ivankov|Death Wink;Hell Wink;Newkama Kenpo;Emporio Face Growth
Mr. 3|mr-3|Candle Lock;Candle Wall;Candle Champion
Mr. 1|daz-bones|Spiral Hollow;Atomic Spurt;Spar Break;Sparkling Daisy
Bon Clay|bon-clay|Swan Arabesque;That Winter Sky Memoir;Bombardier Memoir
Arlong|arlong|Shark on Darts;Shark on Tooth;Tooth Gum
Kuro|kuro|Shakushi;Stealth Foot
Foxy|foxy|Slow-Slow Beam;Nine-Tails Rush;Gorilla Puncher
Smoker|smoker|White Blow;White Out;White Snake;White Launcher
Vergo|vergo|Demon Bamboo
Pica|pica|Charlestone
Trebol|trebol|Beta Beta Launcher;Beta Beta Chain
Perona|perona|Negative Hollow;Mini Hollow;Ghost Rap
Hawkins|basil-hawkins|Straw Man's Card
Apoo|scratchmen-apoo|Fighting Music;Scratch
Bonney|jewelry-bonney|Distorted Future;Age Shock
Hody|hody-jones|Shark Arrow
Kin'emon|kinemon|Foxfire Style
Oden|kozuki-oden|Togen Totsuka;Togen Shirataki;Gun Modoki
Jabra|jabra|Ten Finger Shigan;Iron Body Kenpo
Bellamy|bellamy|Spring Hopper;Spring Snipe
Cracker|charlotte-cracker|Roll Pretzel;Honey Pretzel
Oven|charlotte-oven|Heat Denassee
Perospero|charlotte-perospero|Candy Maiden;Candy Wall
Vista|vista|Rose Rondo
Mihawk|mihawk-strongest|World's Strongest Slash`.split("\n").map((s) => { const [n, id, m] = s.split("|"); return [n, id, m.split(";")] as const; });

/** More pirates who can hide on the board: "sprite|name". */
export const SHADOWS_MORE: readonly (readonly [string, string])[] = `buggy|Buggy;alvida|Alvida;koby|Koby;helmeppo|Helmeppo;morgan|Morgan;higuma|Higuma;jango|Jango;fullbody|Fullbody;johnny|Johnny;yosaku|Yosaku;mohji|Mohji;cabaji|Cabaji;pearl|Pearl;gin|Gin;hatchan|Hatchan;chew|Chew;kuro|Kuro;wapol|Wapol;vivi|Vivi;karoo|Karoo;don-krieg|Don Krieg;arlong|Arlong;kuroobi|Kuroobi;hyouzou|Hyouzou;mr-3|Mr. 3;miss-goldenweek|Miss Goldenweek;mr-5|Mr. 5;miss-valentine|Miss Valentine;foxy|Foxy;porche|Porche;hamburg|Hamburg;bellamy|Bellamy;duval|Duval;perona|Perona;vander-decken|Vander Decken;hody-jones|Hody Jones;caribou|Caribou;caesar-clown|Caesar;brownbeard|Brownbeard;tashigi|Tashigi;bon-clay|Bon Clay;wyper|Wyper;ohm|Ohm;satori|Satori;gedatsu|Gedatsu;blueno|Blueno;kalifa|Kalifa;fukuro|Fukurou;kumadori|Kumadori;jabra|Jabra;sai|Sai;don-chinjao|Chinjao;baby-5|Baby 5;senor-pink|Senor Pink;diamante|Diamante;trebol|Trebol;pica|Pica;rebecca|Rebecca;kyros|Kyros;pekoms|Pekoms;tamago|Tamago;monet|Monet;gecko-moria|Moria;inazuma|Inazuma;shiryu|Shiryu;charlotte-daifuku|Daifuku;charlotte-brulee|Brulee;ashura-doji|Ashura Doji;kawamatsu|Kawamatsu;kanjuro|Kanjuro;sentomaru|Sentomaru;tsuru|Tsuru;edward-weevil|Edward Weevil;rob-lucci-awakened|Lucci;kid-awakened|Kid;vergo|Vergo;killer-onigashima|Killer;prime-garp|Garp;ryokugyu|Ryokugyu;mihawk-strongest|Mihawk;blackbeard-full|Blackbeard;big-mom-full|Big Mom;kaido-hybrid|Kaido;dragon-full|Dragon;roger-prime|Roger;rocks-d-xebec|Rocks;imu|Imu;saint-saturn|Saturn;saint-warcury|Warcury;saint-nusjuro|Nusjuro;saint-ju-peter|Ju Peter;saint-garling|Garling;sham|Sham;buchi|Buchi;chess|Chess;kuromarimo|Kuromarimo;daz-bones|Daz Bonez;mr-9|Mr. 9`.split(";").map((s) => s.split("|") as [string, string]);

/** Bounties the story states outright, in millions. */
export const BOUNTIES_MORE: readonly (readonly [string, string, number])[] = `kaido-hybrid|Kaido|4611.1;big-mom-full|Big Mom|4388;blackbeard-full|Blackbeard|3996;law|Law|3000;kid-awakened|Kid|3000;loki|Loki|2600;boa-hancock|Hancock|1659;don-chinjao|Chinjao|542;edward-weevil|Weevil|480;tamago|Tamago|429;capone-bege|Bege|350;pekoms|Pekoms|330;gecko-moria|Moria|320;jewelry-bonney|Bonney|320;charlotte-daifuku|Daifuku|300;caesar-clown|Caesar|300;caribou|Caribou|210;sai|Sai|210;killer-onigashima|Killer|200;bellamy|Bellamy|195;coribou|Coribou|190;diamante|Diamante|99;pica|Pica|99;brownbeard|Brownbeard|80;daz-bones|Mr. 1|75;bon-clay|Bon Clay|32;miss-goldenweek|Miss Goldenweek|29;demaro-black|Demaro Black|26;foxy|Foxy|24;mr-3|Mr. 3|24;arlong|Arlong|20;don-krieg|Don Krieg|17;kuro|Kuro|16;miss-merry-christmas|Merry Christmas|14;gin|Gin|12;mr-5|Mr. 5|10;jango|Jango|9;higuma|Higuma|8;hatchan|Hatchan|8;miss-valentine|Miss Valentine|7.5;alvida|Alvida|5;mr-4|Mr. 4|3.2;chopper|Chopper|0.001`.split(";").map((s) => { const [a, b, c] = s.split("|"); return [a, b, Number(c)] as const; });
