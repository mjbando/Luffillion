# Answer accuracy review

When a player reports a rejected answer, reproduce it against the specific question and mode first. Check whether the answer is already listed under another spelling and preserve its canonical name, rarity and points. Review corrections across Daily/Archive, Ranked, Adventure and Uncharted; these use the shared `checkGuess` matcher, but their question lists and tiers differ.

For each proposed addition, verify the identity and the question's actual scope against a published primary source (chapter, official volume/SBS, or official reference). Record the source and publication date with lore changes. Treat fan translations or secondary reporting as leads, not confirmation; do not add future, leaked, unverified or ambiguous information as established fact. Prefer question-specific aliases. Shared aliases must be narrowly reviewed, anchored to an already-listed identity, and not bypass letter restrictions or turn a character into a weapon. Preserve frozen legacy question sets and avoid changing historical tiers or duplicating an existing answer.

Add positive and negative regression tests, including same-name collisions, absent answers, canonical name/points, rarity, and filtered or time-specific categories. Run `npx tsx scripts/test-answer-equivalence.ts`, the applicable mode-specific tests, typecheck and lint. Repeat the reproduce → source-check → fix → test → review loop for each report. This is a manual maintenance process; it does not monitor or update the game automatically.

## Rayleigh sword correction (local draft)

At the user’s request, the sword bank and December 4 draft display **Kazemachi**, accepting “Rayleigh’s sword” as a description. A [Volume 116 overview](https://onepiece.fandom.com/wiki/Volume_116) and [fan SBS discussion](https://www.reddit.com/r/OnePiece/comments/1ybge65/one_piece_volume_116_sbs_megathread/) are secondary leads for that name; the official volume has not been directly inspected. Existing frozen November snapshots retain their original display and tiers. Check the official SBS before considering the lore source fully verified.
