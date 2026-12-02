# Asset provenance and scope

The project artwork (Santa, Princess Elsa, Mrs. Claus, Comet, the North Pole scenery, seasonal decorations, phone logo and sharing art) was AI-generated for this project. Runtime exports and available masters are included. No competitor app bundle or downloaded competitor media is included.

Generated artwork is supplied for this example; the MIT code license does not guarantee exclusive copyright or suitability as someone else's brand. Replace it as appropriate for your product.

Fraunces and Nunito Sans fonts retain their SIL Open Font License files in `public/fonts/`. Those licenses apply to fonts separately from the MIT code license.

The Agora logo is a third-party trademark used for attribution. The MIT license does not grant trademark rights or imply endorsement. Review applicable brand usage rules before changing its use.

The LiveAvatar Santa preview image is intentionally excluded. The waiting view uses the project's generated portrait. Live avatar streams and ElevenLabs voices require your own provider access and applicable usage rights; public IDs in source are configuration examples, not licensed media included in this repository.

Optional export scripts operate on local masters: `uv run scripts/export-images.py`, `uv run scripts/export-launch.py`, and `node scripts/export-home-images.mjs`. Normal builds use the committed runtime assets and do not require Python or an image-generation service.

## README screenshots

`docs/images/call-santa-claus.png` is the owner-supplied capture of a live Santa video call on a phone, added on 2026-11-30. It documents the product UI and does not grant rights to reuse the provider character as an avatar asset.

`docs/images/santa-voice-call.webp` captures a connected Santa voice call in the local open-source example on 2026-12-01. The app had received Santa’s speech when the screenshot was taken. The capture uses a 357 × 678 CSS-pixel mobile viewport and no personalization. Both screenshots are 714 × 1356 pixels.

`public/brand/og-image.jpg` is the separate social sharing image, exported from `public/brand/share-source.png`.

## Recipes catalog cover

`public/brand/recipe-cover.webp` reuses the project's original GPT Image sharing artwork. `node scripts/export-recipe-cover.mjs` exports a 1200px-wide WebP from `public/brand/og-image.jpg`, with a 150,000-byte limit. No new scene or third-party logo was generated. This illustration is retained as an alternative; the catalog submission uses the real-device cover below.

## Real-device Recipes cover

`public/brand/recipe-device-cover.webp` (1200 × 675) pairs the owner-supplied `docs/images/call-santa-claus.png` with a title layout. The complete screen is resized without retouching, generated UI or a replacement avatar. `docs/images/call-santa-claus.webp` is a 600px-wide copy for both tutorials.

Run `node scripts/export-recipe-device-cover.mjs` to reproduce both exports. The cover must remain below 150,000 bytes. The catalog references the cover's public raw URL and the original screenshot's GitHub source link. This documentation image does not grant rights to reuse the provider's character as an avatar asset.
