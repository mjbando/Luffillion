# Adventure answer audit — in progress

This is not a completed verification. The Adventure bank includes the legacy
single-answer facts and newly added easy facts and multi-answer boss questions.
`adventure-answer-inventory.tsv` lists each prompt and its currently accepted
entries. It is a checklist, not evidence that the entries are exhaustive or correct.

## Boss questions: preliminary source leads

- `boss-east-blue-crew`: The One Piece Wiki manga overview describes the four
  crewmates Luffy recruited in East Blue before the Grand Line:
  https://onepiece.fandom.com/wiki/One_Piece_(Manga). Luffy is their captain.
  The accepted set is Luffy, Zoro, Nami, Usopp, and Sanji.
- `boss-monster-trio`: The One Piece Wiki identifies Luffy, Zoro, and Sanji:
  https://onepiece.fandom.com/wiki/Straw_Hat_Pirates.

- `boss-sworn-brothers`: Luffy, Ace, and Sabo share cups in the wiki's
  Chapter 585 summary: https://onepiece.fandom.com/wiki/Chapter_585.
- `boss-marineford-admirals`: Akainu, Aokiji, and Kizaru held the rank in
  https://onepiece.fandom.com/wiki/Chapter_319 and at the war according to
  https://onepiece.fandom.com/wiki/Admiral.

These are secondary-source leads only. Original manga/SBS text has not been
inspected for these entries. The earlier four boss IDs remain readable for
saved attempts; only arc-specific questions are offered to new attempts.

## Easier arc-specific selection (in progress)

New regular attempts draw seven different facts from a hand-picked pool for the
level's arc. Some are repeated across levels in a long arc to avoid selecting
obscure facts just to fill space. Legacy fact IDs remain available to saved runs.
Each boss now has two arc-specific prompts; retries switch between them. Earlier
boss IDs remain available for existing attempts and history.

The wiki's arc summaries are preliminary secondary-source leads for the new
boss questions, not an exhaustive or primary-source audit:
[Loguetown](https://onepiece.fandom.com/wiki/Loguetown_Arc),
[Alabasta](https://onepiece.fandom.com/wiki/Arabasta_Arc),
[Skypiea](https://onepiece.fandom.com/wiki/Skypiea_Arc),
[Enies Lobby](https://onepiece.fandom.com/wiki/Enies_Lobby_Arc),
[Thriller Bark](https://onepiece.fandom.com/wiki/Thriller_Bark_Arc),
[Marineford](https://onepiece.fandom.com/wiki/Marineford_Arc),
[Fish-Man Island](https://onepiece.fandom.com/wiki/Fish-Man_Island_Arc),
[Dressrosa](https://onepiece.fandom.com/wiki/Dressrosa_Arc), and
[Whole Cake Island](https://onepiece.fandom.com/wiki/Whole_Cake_Island_Arc).

Level 100 avoids future-story speculation. The wiki's
[Chapter 967](https://onepiece.fandom.com/wiki/Chapter_967) summary describes
Roger, Rayleigh and Oden reaching Laugh Tale. Its
[Chapter 818](https://onepiece.fandom.com/wiki/Chapter_818) summary describes
the known Road Poneglyph locations when Robin learns about them on Zou: one on
Zou, one with Kaido, one with Big Mom, and the fourth lost. Direct panel and
alias review is still needed. The level-100 Road Poneglyph question is scoped to
that point in the story.

## Remaining work

For each regular fact, check the exact wording against the original manga and
relevant SBS/Vivre Card, record the source and chapter, list all qualifying
answers (not just aliases of one answer), check aliases for false matches, and
run targeted matching tests. Mark an entry verified only once its evidence and
wording have been reviewed. Do not imply that a mechanically generated list is
an exhaustive lore audit. No existing regular facts were marked verified here.

Rebuild the inventory with `npx tsx scripts/adventure-answer-inventory.ts` after
the bank changes. Preserve any manual evidence notes separately before rebuilding.

## Romance Dawn: preliminary chapter-summary checks

These are wiki summaries, not a direct inspection of the original panels. They
are useful leads, not a completed exhaustive answer audit.

- `adv-romance-dawn-core-0`: [Chapter 1](https://onepiece.fandom.com/wiki/Chapter_1)
  describes Shanks giving the hat to young Luffy before departing. Wording now
  identifies that particular scene, rather than every later return of the hat.
- `adv-romance-dawn-core-1`: [Chapter 5](https://onepiece.fandom.com/wiki/Chapter_5)
  describes Zoro joining Luffy. The wiki's crew recruitment overview identifies
  him as the first recruit.
- `adv-romance-dawn-core-2` and `adv-romance-dawn-lore-2`: [Chapter 2](https://onepiece.fandom.com/wiki/Chapter_2)
  describes Koby serving Alvida and aspiring to join the Marines. The first
  question now specifies Alvida's servant rather than any boy with that dream.
- `adv-romance-dawn-core-3`: [Chapter 4](https://onepiece.fandom.com/wiki/Chapter_4)
  identifies Marine Captain Axe-Hand Morgan; wording now specifies Shells Town.
- `adv-romance-dawn-deep-2`: [Chapter 3](https://onepiece.fandom.com/wiki/Chapter_3)
  identifies Rika as the girl offering Zoro rice balls.
- `adv-romance-dawn-lore-1` and `adv-romance-dawn-deep-3`: [Chapter 3](https://onepiece.fandom.com/wiki/Chapter_3)
  identifies Helmeppo as Morgan's son; [Chapter 4](https://onepiece.fandom.com/wiki/Chapter_4)
  identifies Ririka as Rika's mother.

Direct panel inspection and review of alternate translations/aliases remain
outstanding for all of these. Do not label them completely verified yet.

## Targeted answer review: corrections, not a completed audit

The current fixed assignments contain 294 distinct regular question IDs and 20
boss prompts. The whole legacy bank remains available for saved runs. This pass
found examples of missing aliases and overly broad wording; the counts do not
mean all questions or all possible spellings have been verified. The matching
regression test checks the examples below and exercises the listed aliases, but
cannot prove lore completeness.

- `adv-impel-down-lore-2`: Crocodile was not the only Alabasta-era villain in
  the breakout; Mr. 1, Mr. 2 and Mr. 3 also joined it. The question now asks
  specifically for the former Warlord who led Baroque Works. Secondary source:
  [Baroque Works](https://onepiece.fandom.com/wiki/Baroque_Works).
- `adv-return-sabaody-core-3`: Duval and Hatchan also protected the Sunny, so
  the question now specifies the Warlord programmed to protect it until a Straw
  Hat returned. [Fish-Man Island arc](https://onepiece.fandom.com/wiki/Fish-Man_Island_Arc)
  describes their roles and Kuma's program.
- `adv-amazon-lily-core-3`: Marguerite, Sweet Pea and Aphelandra found and
  helped Luffy together. The question now identifies Marguerite by the clothes
  she makes and her rescue of Luffy from the sea. [Marguerite](https://onepiece.fandom.com/wiki/Marguerite).
- `adv-fishman-island-lore-8`: other Mermaid Cafe workers also befriended the
  Straw Hats; the question now identifies Camie by their earlier Sabaody meeting.
  [Ishilly](https://onepiece.fandom.com/wiki/Ishilly) and
  [Camie](https://onepiece.fandom.com/wiki/Camie).
- `adv-little-garden-core-3`: Little Garden also has prehistoric animals beyond
  dinosaurs. The prompt now asks for the group containing the named examples.
  [Animal species](https://onepiece.fandom.com/wiki/Animal_Species/Arabasta_Saga).
- `adv-syrup-village-core-2`: the prompt now asks for Kuro's butler alias,
  avoiding the tautological reading of “Who is secretly Captain Kuro?”
  [Kuro](https://onepiece.fandom.com/wiki/Kuro). The Usopp slingshot question
  now asks for the weapon used to fire projectiles, not the projectile itself.
- `adv-egghead-lore-3`: specifies the Elder who travelled with Kizaru; the other
  Elders later reached Egghead too. [Jaygarcia Saturn](https://onepiece.fandom.com/wiki/Jaygarcia_Saturn).
- `adv-arlong-park-lore-0`: added Coco Village and Coconut Village, identified as
  alternate translation names by [Cocoyasi Village](https://onepiece.fandom.com/wiki/Cocoyasi_Village).
  The price question now accepts common number formatting and “beli”.
- `adv-long-ring-lore-2` and `adv-punk-hazard-lore-0`: added both orders and
  mixed familiar names for each pair. [Chapter 312](https://onepiece.fandom.com/wiki/Chapter_312)
  identifies Zoro and Sanji; [Punk Hazard](https://onepiece.fandom.com/wiki/Punk_Hazard)
  identifies Akainu/Sakazuki and Aokiji/Kuzan.
- `adv-alabasta-core-13`, `adv-impel-down-core-2` and `boss-alabasta-agents`:
  added Bon Kurei and relevant Mr. 2 combinations. [Baroque Works](https://onepiece.fandom.com/wiki/Baroque_Works).
- `adv-thriller-bark-core-2` and `boss-thriller-shadows`: added Oz, Odz and Ohz,
  alternate renderings discussed by [Oars](https://onepiece.fandom.com/wiki/Oars).
- `adv-orange-town-easy-2` now asks for Buggy's fruit instead of relying on an
  open-ended description of how his body can separate. [Bara Bara no Mi](https://onepiece.fandom.com/wiki/Bara_Bara_no_Mi).
  `adv-baratie-easy-0` now uses a ship-or-land choice rather than a free-form
  description of a restaurant ship. [Baratie](https://onepiece.fandom.com/wiki/Baratie).

These references are secondary source leads, not original-panel verification.
Additional answer possibilities, alternate translations, old saved-question
wording, and all remaining regular and boss entries still require review.
