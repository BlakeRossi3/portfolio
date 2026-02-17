// ─────────────────────────────────────────────────────────────────────────────
// client.js  –  single-page portfolio state machine
//
// Responsibilities:
//   1. Lenis smooth scroll
//   2. Initial card stagger reveal + CTA scroll-reveal
//   3. Expand / collapse project detail (GSAP-driven)
//   4. Adaptive header state swap + colour tint
//   5. Spotlight cursor glow on cards
//   6. Keyboard nav (Enter / Space / Escape) + focus trap + focus restore
// ─────────────────────────────────────────────────────────────────────────────

import Lenis from "@studio-freight/lenis";
import { gsap } from "gsap";
import { initScrollStack } from "./scroll-stack.js";

// ═══════════════════════════════════════════════════════════
// 1.  LENIS SMOOTH SCROLL
// ═══════════════════════════════════════════════════════════
const lenis = new Lenis({ lerp: 0.08, smoothWheel: true, smoothTouch: false });
(function loop(t) { lenis.raf(t); requestAnimationFrame(loop); })(0);

// ═══════════════════════════════════════════════════════════
// 2.  DOM REFERENCES  (cached once; DOM is static after hydration)
// ═══════════════════════════════════════════════════════════
const app             = document.getElementById("app");
const headerDefault   = document.getElementById("header-default");
const headerBack      = document.getElementById("header-back-btn");
const cardGrid        = document.getElementById("card-grid");
const cards           = document.querySelectorAll(".card");
const contactCta      = document.getElementById("contact-cta");
const scrollIndicator = document.getElementById("scroll-indicator");
const pageGradient    = document.getElementById("page-gradient");

// ═══════════════════════════════════════════════════════════
// 3.  STATE
// ═══════════════════════════════════════════════════════════
/** Currently-expanded project slug, or null when the grid is showing */
let activeProject = null;

/** Scroll-stack instance (initialized after initial reveal) */
let scrollStack = null;

// ═══════════════════════════════════════════════════════════
// 4.  SCROLL-DOWN INDICATOR FADE
// ═══════════════════════════════════════════════════════════
if (scrollIndicator) {
  const fadeDistance = window.innerHeight * 0.7;
  function updateIndicator() {
    const t = Math.min(1, window.scrollY / fadeDistance);
    scrollIndicator.style.opacity = String(1 - t);
  }
  window.addEventListener("scroll", updateIndicator, { passive: true });
  updateIndicator();
}

// ═══════════════════════════════════════════════════════════
// 5.  INITIAL REVEAL ANIMATIONS  (cards + CTA)
// ═══════════════════════════════════════════════════════════
(function initReveals() {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Staggered card entrance
  if (!reduced && cards.length) {
    gsap.fromTo(
      cards,
      { opacity: 0, y: 28, filter: "blur(4px)" },
      {
        opacity: 1, y: 0, filter: "blur(0px)", duration: 0.6, ease: "power3.out", stagger: 0.09, delay: 0.25,
        onComplete: () => {
          const stackEl = document.getElementById("scroll-stack");
          if (stackEl) {
            scrollStack = initScrollStack({
              container: stackEl,
              itemScale: 0.04,
              itemStackDistance: 12,
              blurAmount: 1.5,
              onActiveChange: (index, item) => {
                if (!pageGradient) return;
                if (index < 0) {
                  gsap.to(pageGradient, { opacity: 0, duration: 0.8, ease: "power2.out" });
                  return;
                }
                const color = item?.dataset?.color;
                if (color) {
                  gsap.to(pageGradient, {
                    backgroundColor: color,
                    opacity: 0.25,
                    duration: 1,
                    ease: "power2.inOut",
                  });
                }
              },
            });
          }
        },
      }
    );
  }

  // Contact CTA reveals on scroll
  if (contactCta && !reduced) {
    gsap.set(contactCta, { opacity: 0, y: 24 });
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          gsap.to(e.target, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" });
          obs.unobserve(e.target);
        });
      },
      { threshold: 0.2 }
    );
    obs.observe(contactCta);
  }
})();

// ═══════════════════════════════════════════════════════════
// 6.  EXPAND PROJECT
// ═══════════════════════════════════════════════════════════
function expandProject(slug) {
  if (activeProject === slug) return;
  activeProject = slug;
  if (app) app.dataset.state = "expanded";

  const detail = document.getElementById(`detail-${slug}`);
  const tint   = document.querySelector(`.header-tint[data-tint="${slug}"]`);
  if (!detail) return;

  // Lock page scroll while the detail overlay is open
  document.body.style.overflow = "hidden";
  lenis.stop(); // release wheel/touch events so the detail panel scrolls natively
  scrollStack?.pause();

  // ── cards & grid out ──
  gsap.to(cards, { opacity: 0, y: -18, scale: 0.97, duration: 0.32, ease: "power2.in", stagger: 0.035 });
  gsap.to(cardGrid, {
    opacity: 0, y: -32, duration: 0.42, ease: "power2.in",
    onComplete: () => { if (cardGrid) cardGrid.style.display = "none"; },
  });
  if (contactCta) gsap.to(contactCta, { opacity: 0, duration: 0.2, onComplete: () => { contactCta.style.display = "none"; } });

  // ── header: hide default text, show back button ──
  if (headerDefault) {
    gsap.to(headerDefault, {
      opacity: 0, y: -8, duration: 0.25, ease: "power2.in",
      onComplete: () => { headerDefault.classList.remove("header-state--active"); },
    });
  }

  // Back button slides in
  if (headerBack) {
    gsap.to(headerBack, {
      opacity: 1, x: 0, duration: 0.3, ease: "power3.out", delay: 0.22,
      onStart: () => { headerBack.style.pointerEvents = "auto"; },
    });
  }

  // Colour tint: hide all, then fade in the active one
  document.querySelectorAll(".header-tint").forEach((t) => gsap.to(t, { opacity: 0, duration: 0.35 }));
  if (tint) gsap.to(tint, { opacity: 0.08, duration: 0.7, delay: 0.1 });

  // ── detail panel in ──
  detail.classList.add("detail--visible");

  const gallery = detail.querySelector(".detail__gallery, .detail__no-gallery");
  const content = detail.querySelector(".detail__content");
  const close   = detail.querySelector(".detail__close");
  const targets = [close, gallery, content].filter(Boolean);

  // Set initial hidden state for animated children
  gsap.set(targets, { opacity: 0, y: 28 });

  // Stagger them in
  gsap.to(close,   { opacity: 1, y: 0, duration: 0.35, ease: "power3.out", delay: 0.15 });
  gsap.to(gallery, { opacity: 1, y: 0, duration: 0.5,  ease: "power3.out", delay: 0.26 });
  gsap.to(content, { opacity: 1, y: 0, duration: 0.5,  ease: "power3.out", delay: 0.38 });

  // Individual gallery images scale in with stagger
  const imgWraps = detail.querySelectorAll(".detail__img-wrap");
  if (imgWraps.length) {
    gsap.set(imgWraps, { opacity: 0, scale: 0.94 });
    gsap.to(imgWraps, { opacity: 1, scale: 1, duration: 0.45, ease: "power3.out", stagger: 0.07, delay: 0.32 });
  }

  // Reset detail scroll to top so it starts from the header
  detail.scrollTop = 0;

  // Move focus to close button for keyboard users
  setTimeout(() => close?.focus(), 460);
}

// ═══════════════════════════════════════════════════════════
// 7.  CLOSE / RETURN TO GRID
// ═══════════════════════════════════════════════════════════
function closeProject() {
  if (!activeProject) return;
  const prevSlug  = activeProject;
  activeProject   = null;
  if (app) app.dataset.state = "grid";

  const detail = document.getElementById(`detail-${prevSlug}`);

  // Unlock page scroll
  document.body.style.overflow = "";
  lenis.start();

  // ── detail out ──
  if (detail) {
    const gallery = detail.querySelector(".detail__gallery, .detail__no-gallery");
    const content = detail.querySelector(".detail__content");
    const close   = detail.querySelector(".detail__close");

    gsap.to([close, content, gallery].filter(Boolean), {
      opacity: 0, y: -14, duration: 0.24, ease: "power2.in", stagger: 0.04,
      onComplete: () => { detail.classList.remove("detail--visible"); },
    });
  }

  // Back button out
  if (headerBack) {
    gsap.to(headerBack, {
      opacity: 0, x: -10, duration: 0.18, ease: "power2.in",
      onComplete: () => { headerBack.style.pointerEvents = "none"; },
    });
  }

  // Default header back in
  if (headerDefault) {
    headerDefault.classList.add("header-state--active");
    gsap.fromTo(headerDefault, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", delay: 0.16 });
  }

  // All tints off
  document.querySelectorAll(".header-tint").forEach((t) => gsap.to(t, { opacity: 0, duration: 0.5 }));

  // ── grid back ──
  // Small delay so the detail exit finishes first, then grid slides back in
  setTimeout(() => {
    if (cardGrid) {
      cardGrid.style.display = "";
      gsap.fromTo(cardGrid, { opacity: 0, y: 32 }, { opacity: 1, y: 0, duration: 0.42, ease: "power3.out", delay: 0.06 });
    }
    if (contactCta) {
      contactCta.style.display = "";
      gsap.fromTo(contactCta, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", delay: 0.18 });
    }
    gsap.fromTo(
      cards,
      { opacity: 0, y: 18, scale: 0.97 },
      {
        opacity: 1, y: 0, scale: 1, duration: 0.4, ease: "power3.out", stagger: 0.06, delay: 0.1,
        onComplete: () => { scrollStack?.resume(); },
      }
    );
  }, 200);

  // Return focus to the card that was opened
  setTimeout(() => {
    document.querySelector(`[data-card="${prevSlug}"]`)?.focus();
  }, 380);
}

// ═══════════════════════════════════════════════════════════
// 8.  EVENT LISTENERS
// ═══════════════════════════════════════════════════════════

// Prevent Lenis from intercepting wheel events inside detail panels
// so native overflow-y scroll works with touchpad / mouse wheel
document.querySelectorAll(".detail").forEach((d) => {
  d.addEventListener("wheel", (e) => e.stopPropagation(), { passive: true });
});

// Card click + keyboard activation
cards.forEach((card) => {
  card.addEventListener("click", () => expandProject(card.dataset.card));
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      expandProject(card.dataset.card);
    }
  });
});

// All elements with data-action="close" (header back btn + each detail close btn)
document.querySelectorAll("[data-action='close']").forEach((btn) => {
  btn.addEventListener("click", closeProject);
});

// Escape key closes the active detail
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && activeProject) closeProject();
});

// ─── focus trap while a detail is open ─────────────────────────────────────
document.addEventListener("keydown", (e) => {
  if (e.key !== "Tab" || !activeProject) return;

  const detail = document.getElementById(`detail-${activeProject}`);
  if (!detail) return;

  // Gather every focusable element: the back button in the header + everything in the detail
  const focusable = [
    headerBack,
    ...detail.querySelectorAll("button, a, [tabindex]"),
  ].filter(Boolean);

  const first = focusable[0];
  const last  = focusable[focusable.length - 1];

  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
});

// ═══════════════════════════════════════════════════════════
// 9.  SPOTLIGHT CURSOR GLOW
// ═══════════════════════════════════════════════════════════
(function initSpotlight() {
  const attached = new WeakSet();

  function attach(el) {
    if (!el || attached.has(el)) return;

    function onMove(e) {
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--spot-x", Math.round(((e.clientX - rect.left) / rect.width) * 100) + "%");
      el.style.setProperty("--spot-y", Math.round(((e.clientY - rect.top)  / rect.height) * 100) + "%");
      el.style.setProperty("--r", "30%");
    }

    el.addEventListener("pointerenter", () => {
      el.classList.add("has-spotlight");
      el.addEventListener("pointermove", onMove);
    });
    el.addEventListener("pointerleave", () => {
      el.classList.remove("has-spotlight");
      el.removeEventListener("pointermove", onMove);
      el.style.removeProperty("--r");
    });

    attached.add(el);
  }

  document.querySelectorAll("[data-spotlight]").forEach(attach);
})();
