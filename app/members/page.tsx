"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { companies, catLabel } from "@/lib/directory";
import { Avatar, Locked } from "@/components/ui";
import { PageHero, SearchIcon } from "@/components/PageHero";

export default function Members() {
  const { db, full } = useStore();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [type, setType] = useState("");
  const PAGE = 24;
  const [shown, setShown] = useState(PAGE);
  useEffect(() => { const p = new URLSearchParams(window.location.search); if (p.get("q")) setQ(p.get("q")!); }, []);
  const all = companies(db);
  // Category chips come from the members' own PIKOM categories, most common first.
  const counts = new Map<string, number>(); all.forEach(c => c.categories.forEach(k => counts.set(k, (counts.get(k) || 0) + 1)));
  const cats = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k]) => k);
  const types = [...new Set(all.map(c => c.org.type))].filter(t => t !== "CIO Member").sort();
  const list = all
    .filter(c => cat === "All" || c.categories.includes(cat))
    .filter(c => !type || c.org.type === type)
    .filter(c => !q || (c.name + " " + c.tagline + " " + c.capabilities.join(" ") + " " + c.category + " " + c.org.profile.industries.join(" ")).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHero title="Members" lead="Every PIKOM member company on AI Xchange. Companies appear here as soon as the secretariat whitelists them." />
      <section className="wrap" style={{ paddingTop: 28 }}>
        {!full && <div style={{ marginBottom: 16 }}><Locked what="company details, people and contact information" /></div>}
        <div className="toolbar">
          <label className="search"><span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>Search members</span><SearchIcon /><input className="input" placeholder="Search company, category or capability" value={q} onChange={e => { setQ(e.target.value); setShown(PAGE); }} /></label>
          <select className="select" aria-label="Category" value={cat} onChange={e => { setCat(e.target.value); setShown(PAGE); }}>
            <option value="All">All categories ({all.length})</option>
            {cats.map(c => <option key={c} value={c}>{c} ({counts.get(c)})</option>)}
          </select>
          <select className="select" aria-label="Membership type" value={type} onChange={e => { setType(e.target.value); setShown(PAGE); }}>
            <option value="">All membership types</option>
            {types.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <p className="count" style={{ marginBottom: 12 }}>{list.length} member compan{list.length === 1 ? "y" : "ies"}</p>
        <div className="grid">
          {list.slice(0, shown).map(c => (
            <Link key={c.org.id} href={`/members/${c.slug}`} className="card stack" style={{ gap: 10, color: "var(--ink)" }}>
              <div className="mc-logo">{c.logo ? <img src={c.logo} alt={`${c.name} logo`} loading="lazy" /> : <Avatar name={c.name} lg />}</div>
              <div className="stack" style={{ gap: 2 }}><span style={{ fontWeight: 600, lineHeight: 1.3 }}>{c.name}</span><span className="verified">✓ Verified member</span></div>
              {full && <p className="small muted" style={{ fontSize: 14 }}>{c.tagline}</p>}
              <div className="row" style={{ gap: 6, marginTop: "auto" }}>
                {c.categories.length > 0 && <span className="badge" title={c.categories.join(", ")}>{catLabel(c.categories)}</span>}
                {full && c.people > 0 && <span className="badge blue">{c.people} on AI Xchange</span>}
              </div>
            </Link>))}
        </div>
        {list.length > shown && <div className="row" style={{ justifyContent: "center", marginTop: 20 }}><button className="btn" onClick={() => setShown(n => n + PAGE)}>Show more ({list.length - shown} more)</button></div>}
      </section>
    </>
  );
}
