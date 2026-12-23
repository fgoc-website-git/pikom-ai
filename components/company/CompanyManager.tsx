"use client";
import Link from "next/link";
import { useState } from "react";
import { useStore, roleLabel, isSuper, canManageCompany, canEditCompany, settingsOf, COMPANY_ROLES, eventCounts, type Org, type CompanyProfile, type Role } from "@/lib/store";
import { CAPABILITIES, COMPANY_CATEGORIES, INDUSTRIES_SERVED, STATES, EMPLOYEES, MEMBER_TYPES } from "@/lib/options";
import { slugify } from "@/lib/directory";
import { Field, Area, SelectOther, MultiOther, ErrorBox, SeatDots, Avatar, fmtDate, Tip, ask, UploadField, SettingsGroup, SettingRow, Stepper, Switch } from "@/components/ui";
import { TIP } from "@/lib/help";

type Toast = (s: string) => void;
type Err = { code: string; msg: string } | null;
const SR = { position: "absolute" as const, width: 1, height: 1, overflow: "hidden" };

export const ROLE_HELP: Record<string, string> = {
  main: "Manages seats, edits the company profile, posts jobs and tenders.",
  member: "Full member access: directory, contacts, apply, respond, events. Doesn't post.",
};

/* ---------------- People & seats ---------------- */
export function CompanyPeople({ org, toast }: { org: Org; toast: Toast }) {
  const { db, me, orgUsers, removeUser, setCompanyRole, addUserAsAdmin } = useStore();
  const MAX_COMPANY_ADMINS = settingsOf(db).maxAdmins;
  const users = orgUsers(org.id);
  const manage = canManageCompany(me, org.id);
  const admins = users.filter(u => u.role === "main").length;
  const [add, setAdd] = useState({ email: "", name: "", role: "member" as Role });
  const [err, setErr] = useState<Err>(null);
  const seatsLeft = org.seatLimit - users.length;
  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="card row between" style={{ gap: 16 }}>
        <div className="stack" style={{ gap: 6 }}>
          <span className="small muted" style={{ fontWeight: 600 }}>{org.domain ? `@${org.domain}` : "Email domain not set yet"}</span>
          <SeatDots used={users.length} limit={org.seatLimit} />
        </div>
        <div className="stack small muted" style={{ gap: 4, maxWidth: 520 }}>
          <span>Up to {org.seatLimit} people. {MAX_COMPANY_ADMINS} company admins at most <Tip text={TIP.companyAdmin} />; everyone else is a member.</span>
          {org.domain && <span>Anyone with an @{org.domain} email can join until the seats are used.</span>}
        </div>
      </div>
      {err && <ErrorBox code={err.code} msg={err.msg} />}
      <div className="table-wrap"><table>
        <thead><tr><th>Person</th><th>Role <Tip text={TIP.companyRoles} /></th><th>Activity</th>{manage && <th><span style={SR}>Actions</span></th>}</tr></thead>
        <tbody>{users.length === 0 ? <tr><td colSpan={4} className="muted">Nobody has registered from this company yet.</td></tr> : users.map(u => (
          <tr key={u.id}>
            <td><div className="row" style={{ flexWrap: "nowrap", gap: 10 }}><Avatar name={u.name} round /><div style={{ minWidth: 0 }}><b>{u.name}</b>{u.staff && <span className="badge dark" style={{ marginLeft: 6 }}>{u.staff === "super" ? "Super admin" : "PIKOM admin"}</span>}<div className="small muted">{u.jobTitle || "—"}</div><div className="small" style={{ wordBreak: "break-all" }}>{u.email}</div></div></div></td>
            <td style={{ minWidth: 190 }}>
              {manage ? <label><span style={SR}>Role for {u.name}</span>
                <select className="select" value={u.role} onChange={e => { setErr(null); const r = setCompanyRole(u.id, e.target.value as Role); if (!r.ok) setErr(r); else toast(r.msg || "Role updated"); }}>
                  {COMPANY_ROLES.map(r => <option key={r} value={r} disabled={r === "main" && u.role !== "main" && admins >= MAX_COMPANY_ADMINS}>{roleLabel(r)}</option>)}
                </select></label>
                : <span className={`badge ${u.role === "main" ? "blue" : ""}`}>{roleLabel(u.role)}</span>}
            </td>
            <td className="small"><div>Joined {fmtDate(u.createdOn)}</div><div className="muted">{u.pending ? <span className="badge orange">Invited · password not set</span> : <>Last sign-in {u.lastSignIn || "—"}</>}</div></td>
            {manage && <td>{u.id !== me!.id && !(u.staff && !isSuper(me)) && <button className="btn sm danger" onClick={async () => { if (await ask(`Remove ${u.name}?`, { detail: "They lose access and the seat is freed." })) { setErr(null); removeUser(u.id); } }}>Remove</button>}</td>}
          </tr>))}
        </tbody>
      </table></div>
      {manage && (seatsLeft > 0 ? (
        <form className="card stack" style={{ gap: 12 }} onSubmit={e => { e.preventDefault(); setErr(null); const r = addUserAsAdmin(org.id, add.email, add.name, add.role); if (!r.ok) return setErr(r); toast(r.msg || "Added"); setAdd({ email: "", name: "", role: "member" }); }}>
          <h3 className="h3">Add a colleague <span className="small muted" style={{ fontWeight: 400 }}>· {seatsLeft} seat{seatsLeft === 1 ? "" : "s"} left</span></h3>
          <div className="form-grid">
            <Field label="Work email" type="email" required placeholder={`name@${org.domain || "company.com.my"}`} value={add.email} onChange={e => setAdd({ ...add, email: e.target.value })} />
            <Field label="Name" value={add.name} onChange={e => setAdd({ ...add, name: e.target.value })} />
            <label className="field"><span className="lbl">Role<Tip text={TIP.companyRoles} /></span><select className="select" value={add.role} onChange={e => setAdd({ ...add, role: e.target.value as Role })}>{COMPANY_ROLES.map(r => <option key={r} value={r} disabled={r === "main" && admins >= MAX_COMPANY_ADMINS}>{roleLabel(r)}</option>)}</select><span className="hint">{ROLE_HELP[add.role]}</span></label>
          </div>
          <div><button className="btn primary" disabled={!org.domain}>Add colleague</button>{!org.domain && <span className="small muted" style={{ marginLeft: 10 }}>Set the email domain first.</span>}</div>
          <p className="small muted">They then go to <b>Create account</b> with this email and choose their own password.</p>
        </form>
      ) : <div className="alert warn">All {org.seatLimit} seats are used. Remove someone to add a colleague. For more seats, contact PIKOM.</div>)}
      <div className="card stack" style={{ gap: 6 }}>
        <h3 className="h3" style={{ fontSize: 15 }}>Company roles</h3>
        {COMPANY_ROLES.map(r => <p key={r} className="small"><b>{roleLabel(r)}</b> — {ROLE_HELP[r]}</p>)}
      </div>
    </div>
  );
}

/* ---------------- Company profile ---------------- */
export function CompanyProfileForm({ org, toast }: { org: Org; toast: Toast }) {
  const { me, updateOrgProfile } = useStore();
  const [p, setP] = useState<CompanyProfile>(org.profile);
  const canEdit = canEditCompany(me, org.id);
  if (!canEdit) return (
    <div className="card stack" style={{ gap: 14 }}>
      <div className="alert info">Company admins edit this profile. This is how other members see it.</div>
      <dl className="kv">
        <dt>Company</dt><dd>{org.name}</dd><dt>Category</dt><dd>{p.category || "—"}</dd><dt>About</dt><dd>{p.about || "—"}</dd>
        <dt>Capabilities</dt><dd>{p.capabilities.join(", ") || "—"}</dd><dt>Industries served</dt><dd>{p.industries.join(", ") || "—"}</dd>
        <dt>Website</dt><dd>{p.website || "—"}</dd><dt>Location</dt><dd>{p.state || "—"}</dd><dt>Size</dt><dd>{p.employees || "—"}</dd>
      </dl>
      <Link className="btn" style={{ alignSelf: "flex-start" }} href={`/members/${slugify(org.name)}`}>View public profile</Link>
    </div>
  );
  const done = [p.about, p.website, p.category, p.capabilities.length, p.industries.length, p.state, p.employees].filter(Boolean).length;
  return (
    <form className="card stack" style={{ gap: 18 }} onSubmit={e => { e.preventDefault(); updateOrgProfile(org.id, p); toast("Company profile saved"); }}>
      <div className="row between">
        <div className="stack" style={{ gap: 6, minWidth: 240 }}><span className="small" style={{ fontWeight: 600 }}>Profile {Math.round(done / 7 * 100)}% complete</span><div className="bar" style={{ width: 240 }}><i style={{ width: `${done / 7 * 100}%`, background: "var(--green)" }} /></div></div>
        <Link href={`/members/${slugify(org.name)}`}>View public profile</Link>
      </div>
      <div className="form-grid">
        <Field label="Company name" value={org.name} readOnly hint="As registered with PIKOM. Contact PIKOM to change." />
        <UploadField label="Company logo" kind="logo" orgId={org.id} value={p.logo} onChange={url => setP({ ...p, logo: url || undefined })} hint="Square works best" />
        <Field label="Website" type="url" value={p.website} onChange={e => setP({ ...p, website: e.target.value })} />
        <SelectOther label="Main category" options={COMPANY_CATEGORIES} value={p.category} onChange={v => setP({ ...p, category: v })} />
        <SelectOther label="Headquarters" options={STATES} value={p.state} onChange={v => setP({ ...p, state: v })} />
        <SelectOther label="Number of employees" options={EMPLOYEES} value={p.employees} onChange={v => setP({ ...p, employees: v })} />
        <Field label="General enquiries phone" type="tel" value={p.phone} onChange={e => setP({ ...p, phone: e.target.value })} />
        <Field label="Company LinkedIn page" type="url" placeholder="https://www.linkedin.com/company/…" value={p.linkedin} onChange={e => setP({ ...p, linkedin: e.target.value })} />
      </div>
      <Area label="What does your company do? (shown in the directory)" maxLength={500} value={p.about} onChange={e => setP({ ...p, about: e.target.value })} hint={`${p.about.length}/500`} />
      <MultiOther legend="AI capabilities" max={5} options={CAPABILITIES} value={p.capabilities} onChange={v => setP({ ...p, capabilities: v })} />
      <MultiOther legend="Industries you serve" options={INDUSTRIES_SERVED} value={p.industries} onChange={v => setP({ ...p, industries: v })} />
      <div><button className="btn primary">Save company profile</button></div>
    </form>
  );
}

/* ---------------- Posts (jobs + RFPs) ---------------- */
export function CompanyPosts({ org, toast }: { org: Org; toast: Toast }) {
  const { db, me, deleteJob, updateRfp } = useStore();
  const edit = canEditCompany(me, org.id);
  const jobs = db.jobs.filter(j => j.orgId === org.id);
  const rfps = db.rfps.filter(r => r.orgId === org.id);
  return (
    <div className="stack" style={{ gap: 12 }}>
      <div className="row between"><h2 className="h3">RFPs ({rfps.length})</h2>{edit && me!.orgId === org.id && <Link className="btn sm" href="/opportunities">+ Post an RFP</Link>}</div>
      {rfps.length === 0 ? <div className="empty">No RFPs posted.</div> : rfps.map(r => (
        <div key={r.id} className="card tight row between">
          <div className="stack" style={{ gap: 2 }}><b>{r.title}</b><span className="small muted">Closes {fmtDate(r.closes)} · posted by {r.postedBy || "—"}{r.hidden ? " · hidden by PIKOM" : ""}</span></div>
          {edit ? <label className="row small" style={{ gap: 8, flexWrap: "nowrap" }}>Status<select className="select" style={{ width: "auto" }} value={r.status} onChange={e => { updateRfp(r.id, { status: e.target.value as "Open" }); toast("RFP updated"); }}><option>Open</option><option>Closed</option><option>Awarded</option></select></label> : <span className="badge">{r.status}</span>}
        </div>))}
      <div className="row between" style={{ marginTop: 12 }}><h2 className="h3">Jobs ({jobs.length})</h2>{edit && me!.orgId === org.id && <Link className="btn sm accent" href="/opportunities?tab=jobs&post=1">+ Post a job</Link>}</div>
      {jobs.length === 0 ? <div className="empty">No job posts.</div> : jobs.map(j => (
        <div key={j.id} className="card tight row between">
          <div className="stack" style={{ gap: 2 }}><b>{j.title}</b><span className="small muted">{j.location} · {j.mode} · posted {fmtDate(j.postedOn)}{j.postedBy ? ` by ${j.postedBy}` : ""}{j.hidden ? " · hidden by PIKOM" : ""}</span></div>
          <div className="row">{j.linkedinUrl && <a className="btn sm" href={j.linkedinUrl} target="_blank" rel="noreferrer">LinkedIn post</a>}{edit && <button className="btn sm danger" onClick={async () => { if (await ask(`Close “${j.title}”?`, { ok: "Close post" })) deleteJob(j.id); }}>Close post</button>}</div>
        </div>))}
    </div>
  );
}

/* ---------------- Event sign-ups ---------------- */
export function CompanyEvents({ org }: { org: Org }) {
  const { db } = useStore();
  const people = db.users.filter(u => u.orgId === org.id);
  const rows = db.events.map(e => ({ e, who: e.registrations.filter(r => r.status !== "cancelled" && people.some(p => p.id === r.userId)).map(r => ({ r, u: people.find(p => p.id === r.userId)! })) })).filter(x => x.who.length);
  if (!rows.length) return <div className="empty">Nobody from {org.name} has registered for an event yet. <Link href="/events">See events</Link></div>;
  return (
    <div className="table-wrap"><table>
      <thead><tr><th>Event</th><th>Date</th><th>Who</th></tr></thead>
      <tbody>{rows.sort((a, b) => b.e.date.localeCompare(a.e.date)).map(({ e, who }) => (
        <tr key={e.id}><td><b>{e.title}</b><div className="small muted">{e.type} · {eventCounts(e).confirmed}{e.capacity ? ` / ${e.capacity}` : ""} registered{e.perCompany ? ` · max ${e.perCompany} per company` : ""}</div></td><td className="nw">{fmtDate(e.date)}</td>
          <td>{who.map(({ r, u }) => <div key={u.id} className="small">{u.name} <span className={`badge ${r.status === "confirmed" ? "green" : "orange"}`}>{r.status === "confirmed" ? "Confirmed" : "Waitlist"}</span></div>)}</td></tr>))}
      </tbody>
    </table></div>
  );
}

/* ---------------- Settings (super admin only) ---------------- */
export function CompanySettings({ org, toast, onRemoved }: { org: Org; toast: Toast; onRemoved: () => void }) {
  const { updateOrg, removeOrg, setMainHolder, orgUsers } = useStore();
  const [dom, setDom] = useState(org.domain);
  const [adminEmail, setAdminEmail] = useState(org.mainEmail);
  const [adminName, setAdminName] = useState(org.mainName || "");
  const [name, setName] = useState(org.name);
  const [type, setType] = useState(org.type);
  const [err, setErr] = useState<Err>(null);
  const n = orgUsers(org.id).length;
  const cio = org.type === "CIO Member";
  const save = (r: { ok: boolean; code?: string; msg?: string }, okMsg: string) => { if (!r.ok) { setErr(r as Err); return false; } setErr(null); toast(r.msg || okMsg); return true; };
  const reset = () => { setDom(org.domain); setAdminEmail(org.mainEmail); setAdminName(org.mainName || ""); setName(org.name); setType(org.type); };
  const domainText = org.domain ? <b>@{org.domain}</b> : org.sharedDomain && cio ? <span>Exact email only</span> : org.sharedDomain ? <span>Shares <b>@{org.sharedDomain}</b></span> : <span className="muted">Not set</span>;
  return (
    <div className="stack" style={{ gap: 18, maxWidth: 860 }}>
      {err && <ErrorBox code={err.code} msg={err.msg} />}
      <SettingsGroup title="Who can join" sub="How people from this company get access.">
        {!(cio && org.sharedDomain) && <SettingRow label="Email domain" desc={org.domain ? "Anyone with this email can join until the seats are used." : "Needed before anyone can register."} value={domainText}
          badge={!org.domain && !org.sharedDomain ? <span className="badge red pop-badge">Needed</span> : undefined} onCancel={reset}
          onSave={() => save(updateOrg(org.id, { domain: dom }), "Domain saved")}
          editor={<Field label="Company email domain" tip={TIP.domain} value={dom} onChange={e => setDom(e.target.value)} placeholder="company.com.my" hint={org.domain ? "Changing this does not move existing accounts." : undefined} />} />}
        <SettingRow label={cio ? "CIO (only this email can join)" : "Main account holder"} desc={cio ? "The CIO's seat is locked to this exact email." : "Becomes company admin when they sign up."}
          value={org.mainEmail ? <span className="set-person"><b>{org.mainName || org.mainEmail}</b>{org.mainName && <span className="small muted">{org.mainEmail}</span>}</span> : <span className="muted">Not set</span>}
          badge={!org.mainEmail ? <span className="badge orange pop-badge">Needed</span> : undefined} onCancel={reset}
          onSave={() => save(setMainHolder(org.id, adminEmail, adminName), "Saved")}
          editor={<div className="form-grid"><Field label="Full name" value={adminName} onChange={e => setAdminName(e.target.value)} placeholder="e.g. Johary Mustapha" />
            <Field label="Email" tip={TIP.firstAdmin} type="email" value={adminEmail} onChange={e => setAdminEmail(e.target.value)} placeholder={cio ? "name@company.com" : `name@${org.domain || org.sharedDomain || "company.com.my"}`} /></div>} />
        <SettingRow label="Seats" desc={`${n} in use. People who can sign in for this company.`}
          action={<Stepper label="seats" value={org.seatLimit} min={Math.max(1, n)} max={50} onChange={v => save(updateOrg(org.id, { seatLimit: v }), "Seats saved")} />} />
      </SettingsGroup>

      <SettingsGroup title="Membership" sub="How the company appears on AI Xchange.">
        <SettingRow label="Company name" value={<b>{org.name}</b>} onCancel={reset} onSave={() => save(updateOrg(org.id, { name: name.trim() }), "Company name saved")}
          editor={<Field label="Registered company name" value={name} onChange={e => setName(e.target.value)} />} />
        <SettingRow label="Membership type" value={<span className="badge">{org.type}</span>} onCancel={reset} onSave={() => save(updateOrg(org.id, { type }), "Membership type saved")}
          editor={<label className="field"><span className="lbl">Membership type</span><select className="select" value={type} onChange={e => setType(e.target.value as Org["type"])}>{MEMBER_TYPES.map(t => <option key={t}>{t}</option>)}</select></label>} />
        <SettingRow label="Show in member directory" desc="Listed on the Members page and counted on the home page. Turn off for PIKOM's own secretariat and CIO Members."
          action={<Switch label="Show in member directory" checked={!org.unlisted} onChange={v => save(updateOrg(org.id, { unlisted: !v }), v ? "Shown in member directory" : "Hidden from member directory")} />} />
        <SettingRow label="Access" desc={org.status === "active" ? "Members of this company can sign in." : "Paused: nobody from this company can sign in (e.g. renewal pending)."}
          badge={org.status !== "active" ? <span className="badge red pop-badge">Paused</span> : undefined}
          action={<Switch label="Company access" checked={org.status === "active"} onChange={async v => { if (!v && !(await ask(`Pause access for ${org.name}?`, { danger: false, ok: "Pause access", detail: "Nobody from this company can sign in until you turn it back on." }))) return; save(updateOrg(org.id, { status: v ? "active" : "suspended" }), v ? "Access restored" : "Access paused"); }} />} />
      </SettingsGroup>

      <SettingsGroup title="Danger zone" danger>
        <SettingRow label="Remove company" desc={`Removes it from the directory, deletes its ${n} account${n === 1 ? "" : "s"} and its job posts. Can be restored for 30 days.`}
          action={<button type="button" className="btn sm danger" onClick={async () => { if (await ask(`Remove ${org.name} from AI Xchange?`, { detail: `It leaves the directory and its ${n} account${n === 1 ? "" : "s"} and job posts are removed.` })) { removeOrg(org.id); onRemoved(); } }}>Remove</button>} />
      </SettingsGroup>
    </div>
  );
}

/* ---------------- Tabbed manager ---------------- */
type MTab = "people" | "profile" | "posts" | "events" | "settings";
export function CompanyManager({ org, toast, onRemoved, initial }: { org: Org; toast: Toast; onRemoved?: () => void; initial?: MTab }) {
  const { me } = useStore();
  const sup = isSuper(me), admin = canManageCompany(me, org.id), editor = canEditCompany(me, org.id);
  const tabs: [MTab, string][] = [
    ...(admin ? [["people", "People & seats"]] as [MTab, string][] : []),
    ["profile", "Company profile"],
    ...(editor ? [["posts", "Jobs & RFPs"]] as [MTab, string][] : []),
    ...(admin ? [["events", "Event sign-ups"]] as [MTab, string][] : []),
    ...(sup ? [["settings", "Domain & membership"]] as [MTab, string][] : []),
  ];
  const [tab, setTab] = useState<MTab>(tabs.some(t => t[0] === initial) ? initial! : tabs[0][0]);
  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="tabs" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" className="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === "people" && <CompanyPeople org={org} toast={toast} />}
      {tab === "profile" && <CompanyProfileForm key={org.id} org={org} toast={toast} />}
      {tab === "posts" && <CompanyPosts org={org} toast={toast} />}
      {tab === "events" && <CompanyEvents org={org} />}
      {tab === "settings" && <CompanySettings key={org.id + org.domain + org.mainEmail + (org.mainName || "")} org={org} toast={toast} onRemoved={onRemoved || (() => {})} />}
    </div>
  );
}
