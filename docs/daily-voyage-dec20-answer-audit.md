# December 20 Daily Voyage answer audit

This is the local candidate inventory for the seven date-specific questions in `src/data/bank/curated/dec20.ts`. The prompts are deliberately scoped to avoid accepting every character who ever did something once. The answer pools below are cross-checked against the repository's existing curated inventories; they are not a chapter-by-chapter external canon citation sheet.

## Questions and accepted answer inventory

1. **One of the seven captains who received a piece of Luffy's Vivre Card:** Bartolomeo, Cavendish, Sai, Leo, Ideo, Hajrudin, Orlumbus. This is intentionally limited to the seven Grand Fleet captains, not every member of their crews. The same seven appear in the `q-straw-hat-fleet` inventory in `src/data/bank/curated/factions.ts`.
2. **A character who works or has worked as a shipwright:** Franky, Iceburg, Tom, Kaku, Lucci, Paulie, Den, Peepley Lulu, Tilestone, Stansen, Minatomo, Blueno, Kalifa, Gina. Baseline: the `shipwrights` ranked-pool inventory in `src/data/bank/ranked-pool/people.ts`; cross-checks: `q-galley-franky` in `src/data/bank/curated/factions.ts` and Stansen/Den/Minatomo in the local lore and character data. Lucci, Blueno, and Kalifa count only for their Water 7 undercover shipwright identities.
3. **A character known as a musician or singer:** Brook, Uta, Apoo, Queen, Big Mom, Bonk Punch, Monster. “Known as” excludes incidental singing. Red Hair Pirates’ Bonk Punch and Monster are retained as the musical duo.
4. **A character known for gunfighting or long-range shooting:** Usopp, Yasopp, Beckman, Van Augur, Bege, Krieg, Lucky Roux, Franky, Kid, Blackbeard, Izou, Baby 5, Doflamingo, Trebol, Gladius, Vito, Gotti, Daddy Masterson, Mr. 5, Miss Father's Day, Mr. 7, Pell, Curiel, Spandam, Morgan, Wapol, Higuma, Brannew, Apoo, Judge, Tamago, Pekoms, Queen, Babanuki, Pacifista, Caribou, Wyper, Genbo, Braham, York, Lilith, Atlas, Bian, Bellemere, Fullbody, Nezumi, Bluejam. This includes the full current `q-gun` inventory in `src/data/bank/curated/powers.ts`, plus Usopp (slingshot), Bian (Tontatta sniper), and named gunfighters omitted from that older pool. Aliases are retained in the character map.
5. **A character who is a cook, chef, or confectioner:** Sanji, Zeff, Pudding, Streusen, Thatch, Lucky Roux, Hachi, Chiffon, Patty, Carne, Wanze, Terracotta, Cosette, Goldberg. Baseline: the `cooks` ranked-pool inventory in `src/data/bank/ranked-pool/people.ts`; Goldberg is also identified as a cook in `src/data/adventure/lore-new-world.ts`.
6. **A character who is a hybrid of two One Piece races:** Kuma, Chimney, Dellinger, Smoothie, Praline, Pudding, Citron, Cinnamon, Big Pan, Wadatsumi. The prompt’s hint names the heritage categories to keep this about confirmed mixed ancestry, not appearance or speculation.
7. **A character who is a scientist or inventor:** Franky, Usopp, Vegapunk, Caesar, Judge, Queen, Hogback, Lindbergh, Lilith, Shaka, Edison, Pythagoras, Atlas, York, Bakkin, Haredas, Dr. Tsukimi, Chopper, Hiriluk, Wapol. Baseline: the `scientists` ranked-pool inventory in `src/data/bank/ranked-pool/people.ts`; the final three additions are included for their documented inventions/research.

## Rarity placement

Rarity follows answer obscurity: Common is broadly recognizable; Uncommon is for fans; Rare is a deep cut; Epic is a particularly obscure pick; and One in a Luffillion is reserved for the single nichest accepted answer. The Dec. 20 top-tier answers are now:

1. Orlumbus
2. Gina
3. Bonk Punch (Uta is now Common; Monster is Epic)
4. Daddy Masterson
5. Goldberg
6. Charlotte Cinnamon
7. Dr. Tsukimi

Well-known answers previously placed in the top tier (including Bartolomeo, Tom, Uta, Yasopp, Zeff, Kuma, and Franky) have been moved down to match their recognizability.

## Checks

`scripts/test-daily-dec20.ts` validates every listed candidate against the game's answer matcher, checks aliases for collisions, confirms one 100-point answer per question, verifies the scheduled IDs, and rejects prompts already used on earlier scheduled days. TypeScript typecheck also passes.

## Scope notes

- The shipwright question accepts named people identified as shipwrights, including undercover identities; it does not accept every member of a shipbuilding company by association.
- The gun question follows the repository's named gunfighter pool; other characters who used a weapon only incidentally are not automatically included.
- The cook and scientist questions are based on the repository's curated role inventories, with the noted local-source additions.
