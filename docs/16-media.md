# 16 — Using photos, cutouts and decorations

Everything in this guide runs in the browser. Images are decoded in this tab and stored in
the project file; **nothing leaves the device**. The optional AI copywriter never receives an
image, only the text you explicitly send it.

---

## 1. Open the Media panel

1. Open `#/build` and add screenshots (or choose **Try a sample**).
2. Select a panel in the filmstrip. Media settings belong to the selected panel.
3. Open **Style → Media**. The Media panel is the first block in Style.

One project-level library is shared by every panel; the backdrop and cutout settings are
per panel. The same photo can be used on several panels without uploading it twice.

## 2. Uploading a backdrop or cutout

- **Backdrop photo** accepts PNG, JPEG or WebP up to 12 MB. It is scaled to 2048 px on the
  long edge and re-encoded as JPEG.
- **Cutout PNG** accepts the same formats but keeps transparency, so the transparent
  background survives. The app does **not** remove backgrounds automatically; prepare the
  cutout in an image editor first.
- The first upload in a browser shows a one-line rights confirmation. Accept it to add the
  image. The acknowledgement is stored in this browser only; it is not written into the
  project file.
- Up to 20 images per project. Use the **Use** button on a library card to apply it to the
  selected panel, or **Delete** to remove it from the library and from every panel that
  referenced it. The project JSON grows with embedded images, so a few large photos make a
  large project file.

## 3. Backdrop treatment

Once applied, the Backdrop fieldset offers:

| Control | Effect |
|---|---|
| Fit | Cover the canvas or contain the whole image |
| Scale | 0.5–3× the fit size |
| Horizontal / vertical offset | Move the crop by ±50% of the canvas |
| Rotation | ±15° |
| Opacity | 10–100% over the background beneath |
| Blur | 0–40 design pixels |
| Scrim | 0–70% bottom-heavy dark gradient for headline contrast |
| Duotone | Map shadows and highlights to two colours |

**Duotone** is a luminance map, not a coloured overlay: pick a shadow colour and a highlight
colour, and the photo is redrawn between them. **Scrim** darkens the lower part of the photo
so white type stays readable. Both are previewed live and included in every export size.

## 4. Cutout placement

- **Behind the device** is the default. It reads as a subject standing behind the phone.
- **In front of the device** paints the cutout over the app UI. Use it deliberately; it can
  cover content.
- Anchor left, centre or right; width 20–120% of the canvas; vertical offset; horizontal
  flip; ±20° rotation; optional soft shadow. The cutout is anchored to the bottom edge, so
  it stands on the canvas rather than floating in the middle.
- A cutout always sits under the type, badge and logo, whichever placement you choose.

## 5. Type treatments

**Style → Media → Type treatment** affects the selected panel's primary headline:

- **Highlight slab** follows each wrapped line, so a two-line headline gets two slabs rather
  than one oversized rectangle.
- **Outline** is a stroke of 1–12 design pixels.
- **Gradient fill** uses two colours in the same hue family; the renderer harmonises them if
  a hand-edited project drifts.
- **Emphasis** paints one case-insensitive substring (for example, one word) in a chosen
  colour.
- **Rotation** turns the headline block by ±15°.

Limits: this is a headline treatment, not a full text-style system. Subheads, badges and
sticker labels keep the template typography. A treatment applies to one panel; copy it by
setting it again on another panel.

## 6. Stickers

The sticker picker offers 24 vector glyphs. Each added sticker has its own position (0–1 on
each axis), size (3–40% of canvas width), rotation (±180°), colour and an optional **sticker
style** paper outline plus shadow. A panel can carry up to 8. Stickers sit above the device
and below the headline, so they decorate without hiding the message.

## 7. Proof badges

**Proof badge** draws a laurel, star row, ribbon or shield with a value and a label. Both are
typed by you: the renderer never invents a rating, award, download count or review. If either
field is empty the badge disappears. Position is top-left, top-right or bottom-left; use the
inverted check box when the badge sits on a dark ground.

## 8. Seamless panorama

1. Upload a **wide** photo (for example 4200×2868) to the same Media library.
2. In **Media → Seamless set**, tick **Share one backdrop across the set** and choose the
   photo under **Panorama photo**.
3. Every panel in order receives one vertical slice of the same photo. The slices tile the
   source exactly; a small overlap is drawn outside the canvas edge to hide seams.
4. Turn the checkbox off to return to each panel's own backdrop. A missing panorama also
   falls back silently, so the set never has a gap.

Limits: each panel gets an equal slice of the same crop, so choose a photo that is wide
enough for the number of panels and keep the subject away from the slice boundaries. There is
no per-slice focal-point control, and the panorama affects backgrounds only — not devices,
type or stickers.

## 9. Privacy and project files

- Decoding, downscaling, duotone, rendering and export are local canvas work.
- Media is embedded in the project JSON, so saving and reopening a project restores the
  images without a network request.
- The AI button sends headline text only, and only when you press it; images are never sent.
- Clearing site data removes the library from the browser. Download the project file if you
  want to keep it.

## 10. What this build does not do

- No stock-photo library: bring your own licensed images.
- No automatic background removal.
- No multi-image collage on one panel beyond the template's own composition.
- No per-panel panorama focal point or slice reordering.
