"use client";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

/** Pill + glide: in tab bars and the main menu, one pill sits behind the active item and glides
 *  to whichever item you hover or pick. Runs on every `.tabs` and `.mainnav` on the page. */
export function PillGlide() {
  const path = usePathname();
  useEffect(() => {
    const SEL = ".tabs, .mainnav";
    const activeOf = (c: HTMLElement) => c.querySelector<HTMLElement>('[aria-selected="true"], a.on');
    const place = (c: HTMLElement, el: HTMLElement | null) => {
      if (!el || el.offsetParent === null) { c.style.setProperty("--pill-o", "0"); return; }
      c.style.setProperty("--pill-x", `${el.offsetLeft}px`);
      c.style.setProperty("--pill-y", `${el.offsetTop}px`);
      c.style.setProperty("--pill-w", `${el.offsetWidth}px`);
      c.style.setProperty("--pill-h", `${el.offsetHeight}px`);
      c.style.setProperty("--pill-o", "1");
    };
    const wired = new WeakSet<HTMLElement>();
    const setup = () => document.querySelectorAll<HTMLElement>(SEL).forEach(c => {
      if (!c.classList.contains("glide")) c.classList.add("glide");
      place(c, activeOf(c));
      if (wired.has(c)) return; wired.add(c);
      c.addEventListener("mouseover", e => { const t = (e.target as HTMLElement).closest<HTMLElement>("a, button, [role=tab]"); if (t && c.contains(t)) place(c, t); });
      c.addEventListener("mouseleave", () => place(c, activeOf(c)));
      // Turn on the slide only after the first placement, so the pill doesn't fly in on page load.
      requestAnimationFrame(() => { if (!c.classList.contains("glide-on")) c.classList.add("glide-on"); });
    });
    setup();
    let raf = 0;
    const mo = new MutationObserver(recs => {
      if (recs.every(r => r.type === "attributes" && (r.target as HTMLElement).matches?.(SEL))) return; // our own changes
      cancelAnimationFrame(raf); raf = requestAnimationFrame(setup);
    });
    mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-selected", "class"] });
    window.addEventListener("resize", setup);
    return () => { cancelAnimationFrame(raf); mo.disconnect(); window.removeEventListener("resize", setup); };
  }, [path]);
  return null;
}

/** Scroll reveal stagger: sections and cards below the fold rise in as you scroll, one after another. */
export function ScrollReveal() {
  const path = usePathname();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { (e.target as HTMLElement).classList.add("sr-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    const seen = new WeakSet<Element>();
    const scan = () => {
      const groups = document.querySelectorAll<HTMLElement>("main .grid, main .grid2, main .grid3");
      const fold = window.innerHeight;
      const mark = (el: HTMLElement, i: number) => {
        if (seen.has(el)) return; seen.add(el);
        if (el.closest(".handoff, .modal, .menu-list") || el.getBoundingClientRect().top < fold) return;
        el.style.setProperty("--sr-i", String(i % 6)); el.classList.add("sr"); io.observe(el);
      };
      groups.forEach(g => Array.from(g.children).forEach((c, i) => mark(c as HTMLElement, i)));
      document.querySelectorAll<HTMLElement>("main section.section").forEach(s => mark(s, 0));
    };
    scan();
    const mo = new MutationObserver(() => requestAnimationFrame(scan));
    const main = document.querySelector("main"); if (main) mo.observe(main, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, [path]);
  return null;
}

/** Filter reflow (FLIP): when a filtered list changes, cards that stay slide to their new spot and new ones fade in.
 *  Pass a key that changes when the filter changes. */
export function useFlip<T extends HTMLElement>(dep: unknown) {
  const ref = useRef<T>(null);
  const prev = useRef(new Map<string, DOMRect>());
  useLayoutEffect(() => {
    const box = ref.current; if (!box) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = new Map<string, DOMRect>();
    Array.from(box.children).forEach(c => {
      const el = c as HTMLElement; const k = el.dataset.flip; if (!k) return;
      const r = el.getBoundingClientRect(); next.set(k, r);
      if (reduce || !el.animate || prev.current.size === 0) return;
      const old = prev.current.get(k);
      if (old) { const dx = old.left - r.left, dy = old.top - r.top; if (dx || dy) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.2,.9,.3,1)" }); }
      else el.animate([{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "ease-out" });
    });
    prev.current = next;
  }, [dep]);
  return ref;
}
