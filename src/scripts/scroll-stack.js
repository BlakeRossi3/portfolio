// ─────────────────────────────────────────────────────────────────────────────
// scroll-stack.js  –  vanilla scroll-stacking card effect
//
// Cards use `position: sticky` to pin at a viewport offset. This module
// applies progressive scale + blur transforms based on how many cards have
// stacked above each card, creating a depth illusion.
//
// Reads window.scrollY each frame — integrates automatically with the
// existing Lenis smooth-scroll instance (Lenis v1 updates scrollY natively).
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @param {Object} opts
 * @param {HTMLElement}  opts.container          – wrapper element (.scroll-stack)
 * @param {string}      [opts.itemSelector='.scroll-stack-item']
 * @param {number}      [opts.itemScale=0.04]    – scale decrement per stacked card
 * @param {number}      [opts.itemStackDistance=12] – vertical gap between stacked cards (px)
 * @param {number}      [opts.blurAmount=0]      – blur increment per buried card (px)
 * @returns {{ pause: () => void, resume: () => void, destroy: () => void }}
 */
export function initScrollStack({
  container,
  itemSelector = ".scroll-stack-item",
  itemScale = 0.04,
  itemStackDistance = 12,
  blurAmount = 0,
  onActiveChange,
}) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const items = Array.from(container.querySelectorAll(itemSelector));
  if (!items.length) return { pause() {}, resume() {}, destroy() {} };

  let rafId = null;
  let running = true;

  // Cache each item's "natural" offset from the top of the document.
  // When a sticky element is not yet stuck, its offsetTop relative to the
  // offsetParent gives us the scroll position where it begins to stick.
  let itemTops = [];
  let viewportH = window.innerHeight;

  // Set --card-h on each item so CSS `calc(50vh - var(--card-h)/2)` centres it
  function setCardHeights() {
    items.forEach((el) => {
      el.style.setProperty("--card-h", `${el.offsetHeight}px`);
    });
  }

  let stickyTops = []; // per-item sticky top (may differ if heights differ)

  function cacheMeasurements() {
    viewportH = window.innerHeight;
    // Temporarily remove transforms so measurements are clean
    items.forEach((el) => {
      el.style.transform = "";
      el.style.filter = "";
    });
    // Force a reflow so the layout is recalculated
    void container.offsetHeight;

    setCardHeights();

    // Re-read computed sticky top per item (after --card-h is set)
    stickyTops = items.map((el) => parseFloat(getComputedStyle(el).top) || 0);

    itemTops = items.map((el) => {
      // Walk up offsetParents to get absolute document offset
      let top = 0;
      let node = el;
      while (node) {
        top += node.offsetTop;
        node = node.offsetParent;
      }
      return top;
    });
  }

  cacheMeasurements();
  let lastActiveIdx = -1;

  function tick() {
    if (!running) return;

    const scrollY = window.scrollY;

    // For each card, determine how many later cards have also reached their
    // sticky point (i.e., are stacking on top of this card).
    items.forEach((el, i) => {
      // The scroll position where this card starts sticking
      const stickPoint = itemTops[i] - stickyTops[i];

      // Count how many cards after this one are also stuck
      let depth = 0;
      for (let j = i + 1; j < items.length; j++) {
        const jStickPoint = itemTops[j] - stickyTops[j];
        if (scrollY >= jStickPoint) {
          depth++;
        } else {
          break;
        }
      }

      if (reduced || depth === 0) {
        // No transform needed — card is on top or reduced motion
        if (el._ssDepth !== 0) {
          el.style.transform = "";
          el.style.filter = "";
          el._ssDepth = 0;
        }
        return;
      }

      // Only update DOM if depth changed (avoid thrashing)
      if (el._ssDepth === depth) return;
      el._ssDepth = depth;

      const scale = 1 - depth * itemScale;
      const yOffset = depth * itemStackDistance;

      el.style.transform = `scale(${scale}) translateY(-${yOffset}px)`;

      if (blurAmount > 0) {
        el.style.filter = `blur(${depth * blurAmount}px)`;
      }
    });

    // Determine the frontmost (topmost visible) card and notify
    // Trigger slightly early so the color shifts before the card fully sticks
    if (onActiveChange) {
      const earlyOffset = viewportH * 0.35;
      let activeIdx = -1;
      for (let i = items.length - 1; i >= 0; i--) {
        if (scrollY >= itemTops[i] - stickyTops[i] - earlyOffset) {
          activeIdx = i;
          break;
        }
      }
      if (activeIdx !== lastActiveIdx) {
        lastActiveIdx = activeIdx;
        onActiveChange(activeIdx, activeIdx >= 0 ? items[activeIdx] : null);
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  // Start the loop
  rafId = requestAnimationFrame(tick);

  // Recache on resize
  const ro = new ResizeObserver(() => {
    cacheMeasurements();
    // Reset depth cache so transforms reapply
    items.forEach((el) => { el._ssDepth = -1; });
  });
  ro.observe(container);

  return {
    pause() {
      running = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    resume() {
      if (running) return;
      running = true;
      // Reset depth cache so next tick reapplies transforms from current scroll
      items.forEach((el) => { el._ssDepth = -1; });
      rafId = requestAnimationFrame(tick);
    },
    destroy() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      items.forEach((el) => {
        el.style.transform = "";
        el.style.filter = "";
        delete el._ssDepth;
      });
    },
  };
}
