"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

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
