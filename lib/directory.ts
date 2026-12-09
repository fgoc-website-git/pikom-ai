import type { DB, Org } from "./store";

export interface Company { slug: string; name: string; category: string; categories: string[]; tagline: string; capabilities: string[]; logo?: string; org: Org; people: number; }
export const slugify = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, "").replace(/sdn\.?|bhd\.?|berhad/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const shortName = (s: string) => s.replace(/ Sdn\. Bhd\.?$| Sdn Bhd$| \(M\)/g, "").trim();

/** A company can have several PIKOM categories, stored comma-separated (e.g. "AI, Software Development"). */
export const splitCats = (s: string) => (s || "").split(/[,;]/).map(x => x.trim()).filter(Boolean);
/** Short label: first category, plus how many more. */
export const catLabel = (cats: string[]) => cats.length ? cats[0] + (cats.length > 1 ? ` +${cats.length - 1}` : "") : "";

/** The member directory = every company the secretariat has whitelisted. */
export function companies(db: DB): Company[] {
  return db.orgs.filter(o => !o.unlisted).map(o => ({
    slug: slugify(o.name), name: shortName(o.name), org: o, category: o.profile.category, categories: splitCats(o.profile.category), tagline: o.profile.about || "Profile being completed.",
    capabilities: o.profile.capabilities, logo: o.profile.logo, people: db.users.filter(u => u.orgId === o.id).length,
  })).sort((a, b) => b.people - a.people || a.name.localeCompare(b.name));
}
