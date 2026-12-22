/**
 * Gallery and lightbox for MCMS.
 *
 * An element with the plugin hook "gallery" lays out the images inside it
 * and opens them in a lightbox, as a set with previous and next:
 *
 *   layout=grid        equal tiles (default); ratio=4/3 sets their shape
 *   layout=masonry     columns, each image at its own height
 *   layout=justified   rows of equal height, filling the width
 *   size=14rem         smallest tile width (grid), column width (masonry)
 *   height=220         row height in pixels (justified)
 *   lightbox=no        lay out only, without the lightbox
 *
 * Any single image opens in the lightbox when it (or a Link around it) has
 * the plugin hook "gallery:lightbox". The lightbox shows the largest copy
 * of the image (a Link's address, or the largest in srcset), its caption
 * (the figure's caption, or the alt text) and "3 of 12".
 *
 * Without JavaScript the layout still works (it is CSS), and an image inside
 * a Link to its file opens that file.
 */
(() => {
  "use strict";

  const PLUGIN = "gallery";
  const IMAGE_FILE = /\.(avif|gif|jpe?g|png|svg|webp)(\?|#|$)/i;

  /** @type {Record<string, any>} */
  const mcms = window.MCMS || {};
  /** @type {Record<string, unknown>} */
  const settings = typeof mcms.pluginSettings === "function" ? mcms.pluginSettings(PLUGIN) : {};

  /**
   * @param {string} name
   * @param {string} fallback
   */
  const text = (name, fallback) => {
    const value = settings[name];
    return typeof value === "string" && value.trim() ? value.trim() : fallback;
  };

  const labels = {
    close: text("close_label", "Close"),
    previous: text("previous_label", "Previous image"),
    next: text("next_label", "Next image"),
    open: text("open_label", "Open image"),
    counter: text("counter_label", "{n} of {total}"),
    dialog: text("dialog_label", "Image viewer"),
  };
  const showCaptions = settings.captions !== false;

  /**
   * @param {string} value
   * @returns {Record<string, string>}
   */
  const parseOptions = (value) => {
    /** @type {Record<string, string>} */
    const options = {};
    value.split(/(?<!\\);/).forEach((part) => {
      const index = part.indexOf("=");
      if (index > 0) {
        options[part.slice(0, index).trim().toLowerCase()] = part
          .slice(index + 1)
          .replace(/\\;/g, ";")
          .trim();
      }
    });
    return options;
  };

  /** @param {Element} element */
  const optionsOf = (element) =>
    parseOptions(element.getAttribute("data-mcms-plugin-options") || "");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // --- Layout ----------------------------------------------------------------------------

  /**
   * A CSS length: a number is pixels; otherwise only simple lengths.
   *
   * @param {string | undefined} value
   */
  const length = (value) => {
    const trimmed = (value || "").trim();
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      return `${trimmed}px`;
    }
    return /^\d+(\.\d+)?(px|rem|em|vw|%)$/.test(trimmed) ? trimmed : "";
  };

  /**
   * Justified rows need each image's shape: from width and height (MCMS
   * writes them for library images), or once the image has loaded.
   *
   * @param {HTMLImageElement} image
   */
  const setRatio = (image) => {
    const tile = /** @type {HTMLElement} */ (tileOf(image));
    const apply = () => {
      const width = image.naturalWidth || Number(image.getAttribute("width"));
      const height = image.naturalHeight || Number(image.getAttribute("height"));
      if (width > 0 && height > 0) {
        tile.style.setProperty("--mcms-gallery-ratio", (width / height).toFixed(4));
      }
    };
    apply();
    if (!image.complete) {
      image.addEventListener("load", apply, { once: true });
    }
  };

  /**
   * The gallery's child that holds the image (a figure, a link, the image).
   *
   * @param {HTMLImageElement} image
   * @returns {Element}
   */
  const tileOf = (image) => {
    const gallery = image.closest('[data-mcms-plugin="gallery"]');
    let tile = /** @type {Element} */ (image);
    while (tile.parentElement && tile.parentElement !== gallery) {
      tile = tile.parentElement;
    }
    return tile;
  };

  /**
   * @param {HTMLElement} gallery
   * @param {Record<string, string>} options
   * @returns {HTMLImageElement[]}
   */
  const layOut = (gallery, options) => {
    const layout = ["grid", "masonry", "justified"].includes(options.layout || "")
      ? options.layout || "grid"
      : "grid";
    gallery.dataset.mcmsGallery = layout;
    const size = length(options.size);
    if (size) {
      gallery.style.setProperty("--mcms-gallery-size", size);
    }
    const height = length(options.height);
    if (height) {
      gallery.style.setProperty("--mcms-gallery-height", height);
    }
    const ratio = (options.ratio || "").trim();
    if (/^\d+(\.\d+)?\s*\/\s*\d+(\.\d+)?$/.test(ratio)) {
      gallery.style.setProperty("--mcms-gallery-tile-ratio", ratio);
    }
    const images = /** @type {HTMLImageElement[]} */ ([...gallery.querySelectorAll("img")]).filter(
      (image) => image.closest('[data-mcms-plugin="gallery"]') === gallery,
    );
    if (layout === "justified") {
      images.forEach(setRatio);
    }
    return images;
  };

  // --- Items -----------------------------------------------------------------------------

  /**
   * @typedef {object} Item
   * @property {HTMLImageElement} image
   * @property {string} full The address of the largest copy.
   * @property {string} caption
   * @property {string} alt
   */

  /**
   * @param {HTMLImageElement} image
   * @returns {Item}
   */
  const itemOf = (image) => {
    const link = image.closest("a[href]");
    let full = "";
    if (link instanceof HTMLAnchorElement && IMAGE_FILE.test(link.pathname)) {
      full = link.href;
    }
    if (!full && image.srcset) {
      let best = 0;
      image.srcset.split(",").forEach((candidate) => {
        const [url, descriptor] = candidate.trim().split(/\s+/);
        const width = Number.parseInt(descriptor || "", 10);
        if (url && Number.isFinite(width) && width > best) {
          best = width;
          full = new URL(url, document.baseURI).href;
        }
      });
    }
    if (!full) {
      full = image.currentSrc || image.src;
    }
    const figure = image.closest("figure");
    const figcaption = figure ? figure.querySelector("figcaption") : null;
    const alt = image.getAttribute("alt") || "";
    return {
      image,
      full,
      alt,
      caption: (figcaption && figcaption.textContent ? figcaption.textContent.trim() : "") || alt,
    };
  };

  // --- The lightbox ----------------------------------------------------------------------

  /** @type {{dialog: HTMLDialogElement, img: HTMLImageElement, caption: HTMLElement, counter: HTMLElement, previous: HTMLButtonElement, next: HTMLButtonElement} | null} */
  let box = null;
  /** @type {Item[]} */
  let items = [];
  let index = 0;
  /** @type {Element | null} */
  let opener = null;

  /**
   * @param {string} className
   * @param {string} label
   */
  const button = (className, label) => {
    const element = document.createElement("button");
    element.type = "button";
    element.className = className;
    element.setAttribute("aria-label", label);
    return element;
  };

  const build = () => {
    const dialog = document.createElement("dialog");
    dialog.className = "mcms-lightbox";
    dialog.setAttribute("aria-label", labels.dialog);
    const figure = document.createElement("figure");
    figure.className = "mcms-lightbox__figure";
    const img = document.createElement("img");
    img.className = "mcms-lightbox__image";
    img.decoding = "async";
    const caption = document.createElement("figcaption");
    caption.className = "mcms-lightbox__caption";
    const counter = document.createElement("span");
    counter.className = "mcms-lightbox__counter";
    const captionText = document.createElement("span");
    captionText.className = "mcms-lightbox__text";
    caption.append(captionText, counter);
    figure.append(img, caption);
    const close = button("mcms-lightbox__close", labels.close);
    close.autofocus = true; // Focus starts on Close, not on an arrow.
    const previous = button("mcms-lightbox__arrow mcms-lightbox__arrow--previous", labels.previous);
    const next = button("mcms-lightbox__arrow mcms-lightbox__arrow--next", labels.next);
    dialog.append(close, figure, previous, next); // Close first in the Tab order.
    document.body.append(dialog);

    close.addEventListener("click", () => dialog.close());
    previous.addEventListener("click", () => show(index - 1));
    next.addEventListener("click", () => show(index + 1));
    dialog.addEventListener("click", (event) => {
      // A click on the backdrop (not on the image or a button) closes it.
      if (event.target === dialog || event.target === figure) {
        dialog.close();
      }
    });
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        show(index + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        show(index - 1);
      }
    });
    dialog.addEventListener("close", () => {
      document.documentElement.classList.remove("mcms-lightbox-open");
      img.removeAttribute("src");
      if (opener instanceof HTMLElement && document.contains(opener)) {
        opener.focus();
      }
    });

    // Swipe left or right on touch screens.
    let startX = 0;
    let startY = 0;
    figure.addEventListener(
      "touchstart",
      (event) => {
        const touch = event.touches[0];
        if (touch) {
          startX = touch.clientX;
          startY = touch.clientY;
        }
      },
      { passive: true },
    );
    figure.addEventListener("touchend", (event) => {
      const touch = event.changedTouches[0];
      if (!touch) {
        return;
      }
      const dx = touch.clientX - startX;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(touch.clientY - startY)) {
        show(index + (dx < 0 ? 1 : -1));
      }
    });

    return { dialog, img, caption: captionText, counter, previous, next };
  };

  /** @param {number} position */
  const show = (position) => {
    if (!box || !items.length) {
      return;
    }
    index = (position + items.length) % items.length;
    const item = items[index];
    if (!item) {
      return;
    }
    box.img.classList.add("is-loading");
    box.img.onload = () => box && box.img.classList.remove("is-loading");
    box.img.src = item.full;
    box.img.alt = item.alt;
    box.caption.textContent = showCaptions ? item.caption : "";
    const several = items.length > 1;
    box.counter.textContent = several
      ? labels.counter.replace("{n}", String(index + 1)).replace("{total}", String(items.length))
      : "";
    box.previous.hidden = !several;
    box.next.hidden = !several;
    // Load the neighbours, so next and previous are instant.
    [index + 1, index - 1].forEach((neighbour) => {
      const other = items[(neighbour + items.length) % items.length];
      if (other && several) {
        new Image().src = other.full;
      }
    });
  };

  /**
   * @param {Item[]} set
   * @param {number} position
   * @param {Element} from
   */
  const openBox = (set, position, from) => {
    box = box || build();
    items = set;
    opener = from;
    box.dialog.classList.toggle("is-instant", reducedMotion.matches);
    show(position);
    document.documentElement.classList.add("mcms-lightbox-open");
    box.dialog.showModal();
  };

  /**
   * Make each image open the lightbox: through its Link, or the image itself
   * (focusable, a button for screen readers).
   *
   * @param {HTMLImageElement[]} images
   */
  const bindSet = (images) => {
    const set = images.map(itemOf);
    images.forEach((image, position) => {
      const link = image.closest("a[href]");
      const target = link || image;
      if (!link) {
        image.tabIndex = 0;
        image.setAttribute("role", "button");
        image.setAttribute("aria-label", `${labels.open}: ${image.alt || position + 1}`);
      }
      target.classList.add("mcms-lightbox-opener");
      target.addEventListener("click", (event) => {
        if (event instanceof MouseEvent && (event.ctrlKey || event.metaKey || event.shiftKey)) {
          return; // Let the browser open the link in a new tab.
        }
        event.preventDefault();
        openBox(set, position, target);
      });
      if (!link) {
        image.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openBox(set, position, image);
          }
        });
      }
    });
  };

  const start = () => {
    if (typeof HTMLDialogElement !== "function") {
      return; // Very old browsers: links still open the files.
    }
    document.querySelectorAll('[data-mcms-plugin="gallery"]').forEach((element) => {
      if (!(element instanceof HTMLElement) || element.dataset.mcmsGallery) {
        return;
      }
      const options = optionsOf(element);
      const images = layOut(element, options);
      if (
        images.length &&
        !["no", "off", "false"].includes((options.lightbox || "").toLowerCase())
      ) {
        bindSet(images);
      }
    });
    document.querySelectorAll('[data-mcms-plugin="gallery:lightbox"]').forEach((element) => {
      const image = element instanceof HTMLImageElement ? element : element.querySelector("img");
      if (image && !image.closest('[data-mcms-plugin="gallery"]')) {
        bindSet([image]);
      }
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
