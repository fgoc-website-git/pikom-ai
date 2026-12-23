import type { Content } from "./engine";
/** Where "view" goes: the slide viewer for presentations, otherwise the PDF itself (or the source write-up). */
export const viewHref = (c: Content) => c.slides?.length ? `/insights/${c.id}` : c.fileUrl || c.url;
/** Same-site PDFs download straight from the link; others go through /api/download so they save as a file. */
export const downloadHref = (c: Content) => !c.fileUrl ? "" : c.fileUrl.startsWith("/") ? c.fileUrl : `/api/download/${c.id}`;
/** Insights show month and year only, e.g. "October 2026" (a day in the label is dropped). */
export const pubDate = (c: Content) => {
  const l = (c.dateLabel || "").trim().replace(/^\d{1,2}\s+(?=[A-Za-z])/, "");
  if (l) return l;
  const d = new Date(c.date + "T00:00:00");
  return isNaN(+d) ? c.date : d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
};
