# Adventure answer audit — in progress

This is not a completed verification. The Adventure bank currently contains 823
single-answer facts (including aliases) and four new multi-answer boss questions.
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
inspected for either item. The boss pool is deliberately small (two questions in early sagas, four from level 60 onward)
while a larger, checked pool is assembled; a retry is guaranteed to switch to
another question, but questions will repeat across bosses.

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
