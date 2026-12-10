# December 10, 2026 Daily Voyage — Answer Audit

Isolated day-specific pools (`daily-dec10-01`..`daily-dec10-07`, 293 verified scoring entries) in `src/data/bank/curated/dec10.json`, wired into `DAILY_SCHEDULE["2026-12-10"]` and verified by `scripts/test-daily-dec10.ts`. Neither `ORIGINAL_QUESTIONS` nor `RANKED_QUESTIONS` is modified.

## Scope & Boundary Audit

1. **Q1 (`daily-dec10-01`, 46 entries, `matchAs: "characters"`) — Name a character who appears in the Loguetown Arc.**
   - Covers every named character appearing in Manga Chapters 96–100 (including Chapter 96's bounty-reaction scenes) and Anime Episodes 45 & 48–53 (`Monkey D. Luffy` through `Hanger`).
   - Excludes retconned Dressrosa spectator `Bartolomeo`, `Boodle`, and post-Loguetown Chapter 0 execution flashback cameos (`Crocodile`, `Donquixote Doflamingo`, `Gecko Moria`).

2. **Q2 (`daily-dec10-02`, 52 entries, `matchAs: "locations"`) — Name a kingdom in One Piece.**
   - Strictly official kingdoms and monarchies (`王国`) across the story, Levely, cover stories, flashbacks, Elbaph (`Warland Kingdom|Elbaph`), the Void Century (`Great Kingdom|Ancient Kingdom`), *Film: Red* (`Elegia`), and Kuraigana (`Shikkearu Kingdom|Muggy Kingdom`).
   - Excludes shogunates (`Wano Country`), dukedoms (`Mokomo Dukedom`), non-kingdom countries/cities (`Kano Country`, `Flevance`, `Water 7`, `Mary Geoise`), and non-kingdom islands (`Skypiea`, `Hachinosu`).

3. **Q3 (`daily-dec10-03`, 71 entries, `matchAs: "characters"`) — Name a character who fights with a gun.**
   - Every verified pistol, rifle, musket, shotgun, gatling gun, cannon, and bazooka wielder (`Yasopp`, `Benn Beckman`, `Van Augur`, `Lucky Roux`, `Blackbeard`, `Doflamingo`, `Capone Bege`, `Vito`, `Gotti`, `Franky`, `Eustass Kid`, `Izou`, `Baby 5`, `Don Krieg`, `Queen`, `Gin`, `Absalom`, `Gladius`, `Rosinante`, `Charlotte Pudding`, `Nekomamushi`, `Caribou`, `Curiel`, `Wyper`, `Braham`, `Bell-mere`, `Igaram`, `Mr. 5`, `Lilith`, `Hibari`, `Lindbergh`, `Gol D. Roger`, `Viola`, `Laffitte`, `Tamago`, `Charlotte Mont-d'Or`, `Babanuki`, `Daifugo`, `Scotch`, `Rock`, `York`, `Ginny`, `Daddy Masterson`, `Wapol`, `Lassoo`, `Mr. 4`, `Mr. 7`, `Miss Father's Day`, `Genbo`, `Raki`, `Nero`, `Tilestone`, `Peepley Lulu`, `Spandam`, `Spandine`, `Saint Charlos`, `Saint Rosward`, `Saint Shalria`, `Demaro Black`, `Duval`, `Bluejam`, `Mont Blanc Cricket`, `Zambai`, `Rindo`, `Koza`, `Byrnndi World`, `Patty`, `Nezumi`, `Shiki`, `Zephyr`, and Luffillion `Gill Bastar`).
   - Removed legacy false positives (`Atlas`, `Scratchmen Apoo`, `Vinsmoke Judge`, `Brannew`, `Morgan`, `Higuma`, `Pekoms`, `Pell`, `Trebol`, `Pacifista`).

4. **Q4 (`daily-dec10-04`, 15 entries, `matchAs: "characters"`) — Name a character who has a grandparent alive in the story.**
   - Strictly grandchildren whose grandfather or grandmother appears alive in the story (`Monkey D. Luffy`, `Portgas D. Ace`, `Kozuki Momonosuke`, `Rebecca`, `Kozuki Hiyori`, `Sai`, `Chimney`, `Kujaku`, `Boo`, `Uta`, `Xiao`, `Tobio`, `Maya`, `Kodama`, and Luffillion `Capone Pez`).
   - Excludes grandparents themselves (`Garp`, `Sukiyaki`, `Riku Doldo III`, `Chinjao`, `Kokoro`, `Tsuru`, `Big Mom`, `Pound`) and characters whose grandparents died before the story (`Roronoa Zoro`, `Mont Blanc Cricket`, `Nefertari Vivi`).

5. **Q5 (`daily-dec10-05`, 21 entries, `matchAs: "characters"`) — Name a character missing an arm, hand, or leg.**
   - Every genuine amputee (`Shanks`, `Crocodile`, `Eustass Kid`, `Zeff`, `Kuzan`, `Kyros`, `Charlotte Perospero`, `Kikunojo`, `Inuarashi`, `Nekomamushi`, `Jozu`, `Basil Hawkins`, `Shiki`, `Jaguar D. Saul`, `Morgan`, `Queen`, `Gotti`, `Scotch`, `Little Oars Jr.`, `Zephyr`, and Luffillion `Gyro|Crab-Hand Gyro`).
   - Excludes reattached limbs (`Trafalgar Law`), Devil Fruit separation (`Buggy`), full-limbed cyborgs (`Franky`), and wing/eye injuries (`King`, `Zoro`, `Pedro`).

6. **Q6 (`daily-dec10-06`, 63 entries) — Name any food shown in Whole Cake Island.**
   - Complete inventory of Whole Cake cravings, Tea Party desserts, Seducing Woods pastries, edible Totto Land island/town foods, Sanji's bento & Pudding's basket dishes, Bege's banquet spread, Luffy's Ch. 826 Armored Stonefish, and Ch. 880's replacement Wedding Cake ingredients, with full singular/plural/transliterated aliases and Luffillion `Soybean Flour|Kinako|Roasted Soybean Powder`.

7. **Q7 (`daily-dec10-07`, 25 entries, `matchAs: "characters"`) — Name a character who has been enslaved.**
   - Every verified enslaved character across Mary Geoise, God Valley, Sabaody's Human Auctioning House, Tequila Wolf, Dressrosa's SMILE Factory, and *Film: Gold* (`Boa Hancock`, `Bartholomew Kuma`, `Fisher Tiger`, `Koala`, `Emporio Ivankov`, `Ginny`, `Boa Sandersonia`, `Boa Marigold`, `Silvers Rayleigh`, `Camie`, `Jean Bart`, `Nico Robin`, `Aladine`, `Stansen`, `Mansherry`, `Gild Tesoro`, `Stella`, `Devil Dias`, `Lacuba`, `Marie`, `Maujii`, `Baxcon`, `Daikon`, `Soran`, and Luffillion `Clapp`).
   - Excludes non-enslaved Sun Pirates (`Jinbe`, `Arlong`, `Hatchan`), slavers (`Saint Charlos`, `Disco`), and prison inmates (`Crocodile`).
