# Pictures for Hotwire Bay 2

Generated pictures show the county where the game has no camera: from eye level. The game itself stays drawn in code.

## The style (picked by the user, 2026-12-06)

Style B of the style test, as Codex drew it (`style-test/codex-b-diorama-photo.png`): a photographed tabletop
diorama of thick, fibrous handmade paper, in the game's palette, in warm low light. The test compared four styles
from Codex and Gemini (`style-test/index.html`).

Every request is five parts in this order: what the picture is for, the scene, the style, the colours, the frame.
Only the scene changes.

**For:** This is a picture for Hotwire Bay 2, a light-hearted top-down open-world driving game whose whole world is
made of cut coloured paper. It will be the picture side of a postcard from the game's county, shown about 500 pixels
wide, and also the first frame of a short animated clip.

**Style:** Style: a photograph of a real handmade tabletop diorama built from thick handmade coloured paper and card,
like a set for a stop-motion film, taken from eye level with a real camera. Buildings, cars, people, boats, trees and
rocks are small folded, cut and glued paper models with real depth. The paper is thick and fibrous, with soft fibres
showing along its cut and torn edges. Water is sheets of blue paper with small white cut-paper waves. The sky is a
flat sheet of pale blue paper with two or three cream paper clouds and a yellow paper sun disc stuck on it. Warm low
sunlight from one side casts real, crisp shadows. A few out-of-focus paper leaves or blades of grass at the edges of
the frame in the foreground. A slightly shallow depth of field with the main subject sharp. Charming and handmade,
not a computer rendering.

**Colours:** Colours, all flat and a little warm: cobalt blue water (#36a1d1) with deeper blue (#18539b) further out,
ochre sand and pavements (#e9bd57), green grass (#78a44b), dark slate roads (#354553) with a yellow centre line, cream
white (#f4ecd8), dark navy for the darkest parts (#1e3549), a yellow accent (#ffdc56) and a warm red accent (#be352a).

**Frame:** Wide 16:9 landscape picture with the main subject in the middle three quarters, so that it can be cropped
to 3:2. No text, no letters, no numbers, no logos, no border, no frame: every sign and board is blank or striped.

## Rules

- A county is made from its seed, so a picture shows a kind of place every county has, never this county's map or
  names. Names and all other text stay in the game's HTML.
- A picture shows only what the game has, or the game gets the thing (the user, 2026-12-06). Models add what a place
  usually has (a plane at an airstrip, a crowd at a race), so every scene names what is there, lists what must not
  be, and carries the `only` paragraph of `wanted-images.tsv`. Check each picture against the game before it ships.
- The player picks their own look, so no picture shows the player's face. People are small, generic or seen from behind.
- Codex makes the stills (`wanted-images.tsv`, one batch of up to 8 per call). Two sources draw one style
  differently, so pictures seen side by side come from one source.
- Gemini makes clips, from a still as the start frame (`wanted-media.tsv`).
- The originals stay here, out of the build. The user looks at every picture before it ships.
- A road that must join something (a bridge, a junction) is seen straight along its centre line. Seen from the side
  of the road, five takes of the toll booth joined the bridge to one lane and left the other at the water, however
  the scene was worded, and an edit of one by Gemini kept the paper exactly and the fault too. Check where every road
  goes before a picture is shown.
- The county drives on the right and drivers sit on the left (the user saw left-hand traffic in many pictures,
  2026-12-06). Every scene with a road carries the `right` sentences of `wanted-images.tsv` and says which lane each
  car is in. Check the lane of every car.

