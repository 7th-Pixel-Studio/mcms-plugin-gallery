# Gallery and lightbox for MCMS

Image galleries and a lightbox for sites built with
[django-mcms](https://github.com/7th-Pixel-Studio/django-mcms):

- Three layouts: a **grid** of equal tiles, **masonry** columns, and
  **justified** rows of equal height.
- Click or tap an image to see it large, with its **caption**, "3 of 12",
  previous and next (arrow keys and swipe work too).
- **Any single image** can open in the lightbox as well.
- The lightbox shows the largest copy MCMS made of a library image.
- The layouts are CSS, so they work without JavaScript.

Needs django-mcms 0.3.0 or later.

## Install

In the admin, **MCMS Plugins › Plugin store**, install **Gallery and
lightbox** and tick **Active**. Or, from a ZIP of this repository: **MCMS
Plugins › Plugins › Upload**.

## Templates

| Template | What it is |
| --- | --- |
| **Gallery (grid)** | Six images with captions, in 4:3 tiles |
| **Gallery (masonry)** | Eight images in columns |
| **Gallery (justified)** | Eight images in rows 220 pixels high |
| **Image with lightbox** | One image that opens larger |

Replace the placeholder images with your own (select an Image and choose a
file), and give each one alt text.

## How it is made

Give an element (a **Stack**, say) the **Plugin** `gallery`. Every image
inside it is part of the gallery. Put each image in a **Figure** with a
**Figcaption** to give it a caption; otherwise the lightbox shows its alt
text.

### Options

Options are `key=value` pairs separated by `;`.

| Option | Meaning |
| --- | --- |
| `layout` | `grid` (default), `masonry` or `justified` |
| `size` | Grid: smallest tile width; masonry: column width (`14rem`, `240`). Phones always get at least two columns |
| `ratio` | Grid: the tiles' shape, `4/3`, `16/9` (default `1/1`). Images are cropped to it, around their focal point |
| `height` | Justified: row height in pixels (default 220; at most 40% of the screen's width on phones) |
| `lightbox` | `no`: lay out only |

### A single image

Give an Image (or a Link around it) the **Plugin** `gallery:lightbox`.

### Without JavaScript

Put an Image inside a **Link** to its file: visitors without JavaScript
then open the file, and with JavaScript the lightbox shows that file.

## Settings

**MCMS Plugins › Plugin settings › Add**, choose the site and `gallery`:

| Setting | Default | Meaning |
| --- | --- | --- |
| Captions in the lightbox | on | The figure's caption, or the alt text |
| Counter | `{n} of {total}` | Translate it here |
| Close, Previous, Next, Open image, Lightbox name | Close, Previous image, Next image, Open image, Image viewer | What screen readers say; translate them here |
| Lightbox background | empty | Empty: near black |

## Accessibility

- Images open with a click, **Enter** or **Space** (an image without a Link
  becomes a button named "Open image: ‹alt text›").
- The lightbox is a modal dialog: the page behind it cannot be reached,
  focus starts on **Close** (then **Tab** reaches previous and next), and
  it returns to the image when the lightbox closes (**Escape**, **Close**,
  or a click beside the image).
- **←** and **→** move between images.

## Styling

Galleries have `data-mcms-gallery="grid"`, `"masonry"` or `"justified"`;
the tile gap is `--mcms-gallery-gap`. The lightbox is `dialog.mcms-lightbox`
with `.mcms-lightbox__image`, `.mcms-lightbox__caption`,
`.mcms-lightbox__arrow` and `.mcms-lightbox__close`.

## Licence

BSD 3-Clause; see [LICENSE](LICENSE).
