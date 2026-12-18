# Beast Luffy: isolated pose experiment

Status: **unsuccessful draft, not a finished character or three accepted concepts**. No unlock, data, production game art, Ranked behavior or animation was changed. The user's request still requires three genuinely distinct concepts, substantial refinement, a real-game size comparison and a full cinematic.

## What was tried

Based on the researched monochrome manga panels, this experiment drew a dark monkey-like figure with a curling tail, light hair and cloud forms, sharp teeth, shorts and a chest mark. It explored a centered stance, a lower crouch, and a raised-arm lightning pose. These were constructed from shared shapes with different joint positions; they are **pose variations of one draft, not three genuinely different designs**. The limited color palette is an interpretation, not an official palette.

The development-only `/preview-season2-beast` page (`SEASON2_ART_PREVIEW=1`) places these studies alongside actual `CharacterPortrait` Mythics at the game's nominal 64px, 88px, and 150px display sizes. It intercepts local `/api/` fetches while mounted. Draft data is embedded in the dev page, not published as a character. `scripts/season2/beast-concept-study.py` regenerates it (Pillow required); no asset was derived by copying manga panels.

## Inspection and iteration

- [First pass at 64px](season2-reference/beast-study-v1-64.png) and [150px](season2-reference/beast-study-v1-150.png): too dark and small relative to neighboring Mythics; face and tail largely disappear at 64px.
- [Second pass at 64px](season2-reference/beast-study-v2-64.png), [150px](season2-reference/beast-study-v2-150.png), and [mobile](season2-reference/beast-study-v2-mobile.png): tighter framing, a lighter body and a restrained separation outline improve visibility. It is still **not good enough**.
- The face reads as a generic grinning mask rather than the actual expressive manga design. The mitt-like hands do not look capable of grasping and throwing a bolt. The small lightning shape is a symbol, not a believable gripped weapon. Stiff limbs, repeated rounded shoulder shapes and blocky shorts make the figure feel like a simplified robot or ape rather than the specified Beast Luffy. At 64px, the face, tail and hands are still difficult to distinguish; the three silhouettes are not different enough. The existing roster's stronger character-specific detailing and expressive poses remain ahead of these studies.
- The storm pose is the most useful *staging idea* because its raised hand gives a starting point for a lightning grip; it is **not** selected or approved artwork. The three designs need to be redrawn as independent concepts, not merely recolored or posed again. A new drawing needs a clearly feral face, flowing asymmetrical hair/cloud shapes, articulated hands and anatomy, and a readable tail without depending on outline or particles.

## Testing and limits

The preview rendered at 390 and 1440 CSS-pixel viewport widths in both normal and reduced-motion modes with correct nominal portrait sizes, no horizontal document overflow, no page exceptions and no network `/api/` requests during the checks. TypeScript, targeted ESLint and `git diff --check` passed. These checks do **not** establish visual quality, production isolation under every browser lifecycle, actual Ranked integration, persistent large-size behavior or animation.

The references next need to be interpreted into genuinely different hand-drawn concepts, followed by game-sized comparison and visual revision. Do not present the present bitmap studies as a completed sprite, cinematic or feature.

## Native-grid iteration and real Ranked review

A later, separate experiment uses the game's native pixel-grid encoder: Vanguard, Predator and Storm are compared with real Mythics in the same gated study page. Evidence: [64px](season2-reference/beast-native-study-64.png), [150px](season2-reference/beast-native-study-150.png). The newer palette and larger silhouette read more clearly, and the tail and cloud framing are more apparent than in the procedural images. However, these studies reuse much of the same head and body construction and do **not** meet the requirement for three independently conceived designs. The small face and grasping hands remain weak; they still lack the expressiveness and detail of the reference and established roster. None is approved as final art.

The separate `/preview-season2-beast-ranked` route places each draft into the actual Ranked component through a review-only context and in-memory demo API. It does not register a character, provide ownership, or change the default portraits in normal gameplay. The static substitutions do not constitute the requested larger Beast character, persistent sizing, distinctive action poses, or a playable animation. The original and all three drafts were checked at 1440, 390 and 320px with normal and reduced motion. At 320px both the unmodified original and substituted battle overflow to 337px due to an existing answer-row layout; this is not hidden by the preview.

## Cinematic blocking, not implementation

The [desktop](season2-reference/beast-storyboard-blocking-1440.png) and [mobile](season2-reference/beast-storyboard-blocking-390.png) captures show a rough 14-panel, 11-second timing map: launch, three separate catches, windups and throws, a larger final weapon, impact and landing. The bolt endpoints generally meet the drawn hands and the aftermath now leaves a small ash trace rather than a standing opponent. Different recoil transforms distinguish the impacts. This only establishes rough staging: the simple figures are not usable character art, fingertips and grasp are not articulated, body rotation and opponent disintegration need designed in-between poses, the final weapon lacks convincing scale and depth, and the camera, storm, lighting and physical interaction are not animated. The second catch and third catch are short, and the action may read too fast once actually timed. It is not a recording, finisher, sound design, or evidence that any interaction works in game. Build and inspect a timed animatic and authored character parts before production integration, including contact and after-effects frame by frame. No copyrighted reference panels are used in these generated drawings.

The 14-panel route was rendered at 1440 and 390px without page errors or document overflow. TypeScript, targeted ESLint, isolated review browser tests, and `git diff --check` passed. This verifies only the development review tooling, not artistic or gameplay completion.
