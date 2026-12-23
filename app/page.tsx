"use client";
import { pubDate } from "@/lib/content";
import { PIKOM_JOIN_URL } from "@/lib/options";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useStore, today, canPostJob, settingsOf, rfpStatus, promotedEvent } from "@/lib/store";
import { companies, catLabel } from "@/lib/directory";
import { Avatar, fmtDate } from "@/components/ui";
import { EventCard } from "@/components/EventCard";
import { Carousel } from "@/components/Carousel";
import { AboutBlocks } from "@/components/About";
import { FeaturedEvent } from "@/components/EventPromo";

export default function Home() {
  const { db, me, full, ready } = useStore();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [where, setWhere] = useState("members");
  const all = companies(db);
  const carousel = [...all].sort((a, b) => Number(!!b.logo) - Number(!!a.logo) || a.name.localeCompare(b.name));
  const jobs = db.jobs.filter(j => !j.hidden).sort((a, b) => b.postedOn.localeCompare(a.postedOn)).slice(0, 4);
  const liveRfps = db.rfps.filter(r => !r.hidden).sort((a, b) => Number(rfpStatus(a) !== "Open") - Number(rfpStatus(b) !== "Open") || (rfpStatus(a) === "Open" ? a.closes.localeCompare(b.closes) : b.closes.localeCompare(a.closes)));
  const rfps = liveRfps.slice(0, 4);
  const promo = promotedEvent(db, today());
  const events = db.events.filter(e => e.status === "Published" && e.date >= today() && e.id !== promo?.id).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const featured = db.content.filter(c => c.published).sort((a, b) => Number(b.featured) - Number(a.featured) || b.date.localeCompare(a.date)).slice(0, 12);

  return (
    <>
      <section className="hero"><div className="wrap" style={{ paddingTop: 64, paddingBottom: 56, display: "grid", gap: 40, gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", alignItems: "center" }}>
        <div className="stack" style={{ gap: 20 }}>
          <span className="eyebrow" style={{ color: "#93C5FD" }}>Malaysia's AI industry network · by PIKOM</span>
          <h1 className="display" style={{ color: "#fff", maxWidth: 620 }}>Find verified AI partners, talent and opportunities.</h1>
          <p className="lead">AI Xchange is where PIKOM members share information, find partners and grow together.</p>
          <form role="search" className="hero-search" onSubmit={e => { e.preventDefault(); router.push(`/${where}?q=${encodeURIComponent(q)}`); }}>
            <label htmlFor="where" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>Search in</label>
            <select id="where" value={where} onChange={e => setWhere(e.target.value)}><option value="members">Members</option><option value="opportunities">Opportunities</option></select>
            <label htmlFor="q" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>Search</label>
            <input id="q" value={q} onChange={e => setQ(e.target.value)} placeholder="Computer vision, Bahasa LLM, fraud detection…" />
            <button className="btn primary sm" style={{ minHeight: 38, padding: "0 16px" }}>Search</button>
          </form>
          <div className="row" style={{ gap: 10 }}>
            {full ? <>{canPostJob(me) ? <Link className="btn accent" href="/opportunities?tab=jobs&post=1">Post a job</Link> : <Link className="btn accent" href="/opportunities?tab=jobs">Browse jobs</Link>}<Link className="btn ghost-dark" href="/opportunities">Find opportunities</Link></>
              : <><a className="btn accent" href={PIKOM_JOIN_URL} target="_blank" rel="noreferrer">Become a PIKOM member</a>{!me && <Link className="btn ghost-dark" href="/register">Already a member? Activate access</Link>}</>}
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1, background: "#1E3A5F", border: "1px solid #1E3A5F", borderRadius: 14, overflow: "hidden", maxWidth: 460, justifySelf: "end", width: "100%" }}>
          {[[settingsOf(db).memberCompaniesStat, "PIKOM member companies worldwide"], [String(db.orgs.filter(o => !o.unlisted).length), "Companies on AI Xchange"], [String(db.orgs.filter(o => o.type === "CIO Member").length), "CIO Members"], [String(db.rfps.filter(r => rfpStatus(r) === "Open").length + db.jobs.filter(j => !j.hidden).length), "Open opportunities"]].map(([n, l]) => (
            <div key={l} className="stack" style={{ gap: 2, background: "#0E2647", padding: "22px 22px" }}><span style={{ fontFamily: "Manrope, Inter, system-ui, sans-serif", fontSize: 30, fontWeight: 800 }}>{n}</span><span className="small" style={{ color: "#94A3B8" }}>{l}</span></div>))}
        </div>
      </div></section>

      <div className="wrap" style={{ paddingTop: 32 }}><FeaturedEvent /></div>

      {!full && (
        <section className="wrap section">
          <div className="section-head"><div><h2 className="h2">How access works</h2><p>Membership is handled by PIKOM. There's no payment on this site.</p></div></div>
          <div className="grid2">
            <div className="card stack" style={{ gap: 8 }}><span className="badge green" style={{ alignSelf: "flex-start" }}>Full access</span><h3 className="h3">PIKOM members</h3>
              <p className="muted" style={{ fontSize: 14 }}>Once PIKOM whitelists your company domain, up to 5 colleagues activate with their work email. Individual members use the email PIKOM has on record. See every member's details and contacts, RFPs, jobs and members-only events.</p>
              <Link className="btn primary sm" style={{ alignSelf: "flex-start" }} href="/register">Activate access</Link></div>
            <div className="card stack" style={{ gap: 8 }}><span className="badge" style={{ alignSelf: "flex-start" }}>Limited</span><h3 className="h3">Free guest account</h3>
              <p className="muted" style={{ fontSize: 14 }}>Anyone can sign up. Read policy and insights, see which companies are members and browse listings. Details, contacts and applying are for members.</p>
              <Link className="btn sm" style={{ alignSelf: "flex-start" }} href="/register">Create a free account</Link></div>
          </div>
        </section>)}

      <AboutBlocks compact />

      <section className="wrap section">
        <div className="section-head"><div><h2 className="h2">Upcoming events</h2></div><Link href="/events" className="more">All events →</Link></div>
        <div className="grid">{events.map(e => <EventCard key={e.id} e={e} />)}</div>
      </section>

      <section className="wrap section" style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
        <div className="card" style={{ flex: "999 1 520px", minWidth: 0 }}>
          <div className="row between" style={{ marginBottom: 8 }}><h2 className="h2" style={{ fontSize: 18 }}>AI tenders & RFPs</h2><Link href="/opportunities" className="more">View all →</Link></div>
          <div className="list">{rfps.map(r => (
            <div key={r.id} className="row between" style={{ padding: "12px 0" }}>
              <div className="stack" style={{ gap: 2, flex: "1 1 280px", minWidth: 0 }}><span style={{ fontWeight: 600 }}>{r.title}</span><span className="small muted">{r.buyer} · {rfpStatus(r) === "Open" ? `closes ${fmtDate(r.closes)}` : `closed ${fmtDate(r.closes)}`}</span></div>
              {rfpStatus(r) === "Open" ? <span className="badge green">Open</span> : <span className="badge">Closed</span>}
            </div>))}</div>
        </div>
        <div className="card" style={{ flex: "1 1 360px", minWidth: 0 }}>
          <div className="row between" style={{ marginBottom: 8 }}><h2 className="h2" style={{ fontSize: 18 }}>Latest AI jobs</h2><Link href="/opportunities?tab=jobs" className="more">All jobs →</Link></div>
          <div className="list">{jobs.map(j => (
            <Link key={j.id} href="/opportunities?tab=jobs" style={{ display: "flex", flexDirection: "column", gap: 2, padding: "12px 0", color: "var(--ink)" }}>
              <span style={{ fontWeight: 600 }}>{j.title}</span><span className="small muted">{j.company} · {j.location} · {j.mode}</span>
            </Link>))}{jobs.length === 0 && <p className="small muted" style={{ padding: "12px 0" }}>No jobs posted yet. Company admins at PIKOM member companies can post AI roles here.</p>}</div>
        </div>
      </section>

      <Carousel title="Insights & policy" sub="Policy updates, PIKOM research and white papers, and industry news." moreHref="/insights" moreLabel="All insights" label="insights">
        {!ready ? Array.from({ length: 4 }, (_, i) => <div key={`sk${i}`} className="card sk-card mc-card" aria-hidden="true"><div className="sk sk-img" /><div className="sk sk-line w60" /><div className="sk sk-line" /><div className="sk sk-line w80" /></div>) : featured.map(c => (
          <Link role="listitem" key={c.id} href={c.slides?.length ? `/insights/${c.id}` : c.fileUrl || `/insights?tab=${c.kind}`} target={c.fileUrl && !c.slides?.length ? "_blank" : undefined} rel={c.fileUrl ? "noreferrer" : undefined} className="card stack mc-card" style={{ gap: 8, color: "var(--ink)" }}>
            {c.image && <span className="mc-cover"><img src={c.image} alt="" /></span>}
            <span className="small muted" style={{ fontWeight: 600 }}>{c.kind === "policy" ? "Policy & governance" : c.kind === "research" ? "Research / White Papers" : "News"} · {pubDate(c)}</span>
            <h3 className="h3">{c.title}</h3>{c.policyStatus && <span className="badge orange" style={{ alignSelf: "flex-start" }}>{c.policyStatus}</span>}
            <p className="small muted mc-about">{c.summary}</p>
            <span className="small muted" style={{ marginTop: "auto" }}>{c.source}{c.slides?.length ? " · Slides" : c.fileUrl ? " · PDF" : ""}</span>
          </Link>))}
      </Carousel>

      <Carousel title="Our members" sub="Verified PIKOM member companies on AI Xchange." moreHref="/members" moreLabel="All members" label="member companies">
        {!ready ? Array.from({ length: 4 }, (_, i) => <div key={`sk${i}`} className="card sk-card mc-card" aria-hidden="true"><div className="sk sk-img" /><div className="sk sk-line w60" /><div className="sk sk-line" /><div className="sk sk-line w80" /></div>) : carousel.map(c => (
          <Link role="listitem" key={c.org.id} href={`/members/${c.slug}`} className="card stack mc-card" style={{ gap: 10, color: "var(--ink)" }}>
            <div className="mc-logo">{c.logo ? <img src={c.logo} alt={`${c.name} logo`} loading="lazy" /> : <Avatar name={c.name} lg />}</div><div className="stack" style={{ gap: 2 }}><span style={{ fontWeight: 600, lineHeight: 1.3 }}>{c.name}</span><span className="verified">✓ Verified member</span></div>
            <p className="small muted mc-about">{c.tagline}</p>
            {c.categories.length > 0 && <span className="badge" style={{ alignSelf: "flex-start", marginTop: "auto" }} title={c.categories.join(", ")}>{catLabel(c.categories)}</span>}
          </Link>))}
      </Carousel>
    </>
  );
}
