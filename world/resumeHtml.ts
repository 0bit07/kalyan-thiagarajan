// Renders the quick-read résumé as a static HTML page from the same data the 3D room uses.
// Built into /resume/index.html by the Vite plugin in vite.config.ts: no JavaScript, loads
// instantly, readable by search engines and printable.
import { ACCOLADES, ARSENAL, EDUCATION, EXPERIENCE, PROFILE, PROJECTS, STATS } from './data';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function renderResumeHtml() {
  const p = PROFILE;
  const exp = EXPERIENCE.map(
    (e) => `
    <article class="job">
      <header>
        <div>
          <h3>${esc(e.role)}</h3>
          <p class="org">${esc(e.company)} · ${esc(e.org)}</p>
        </div>
        <p class="when">${esc(e.period)}<br /><span>${esc(e.location)}</span></p>
      </header>
      <ul>${e.points.map(([k, v]) => `<li><b>${esc(k)}.</b> ${esc(v)}</li>`).join('')}</ul>
    </article>`,
  ).join('');
  const projects = PROJECTS.map(
    (pr) => `
    <article class="proj">
      <h3>${esc(pr.name)} <span>· ${esc(pr.kind)}</span></h3>
      <p>${esc(pr.text)}</p>
      <p class="stack">${pr.stack.map(esc).join(' · ')}</p>
    </article>`,
  ).join('');
  const skills = ARSENAL.map((a) => `<div class="skill"><h4>${esc(a.name)}</h4><p>${a.items.map(esc).join(' · ')}</p></div>`).join('');
  const awards = ACCOLADES.map(
    (a) => `<li><span class="tier">${esc(a.tier)}</span><div><b>${esc(a.title)}</b> <span class="muted">· ${esc(a.when)}</span><br />${esc(a.text)}</div></li>`,
  ).join('');
  const stats = STATS.map((s) => `<div class="stat"><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(p.name)} · Résumé · Backend Engineer</title>
<meta name="description" content="${esc(p.name)}: Backend Engineer working in Java, Python and distributed systems. Software Developer at ManageEngine (Zoho Corporation), Chennai." />
<link rel="canonical" href="/resume/" />
<meta name="theme-color" content="#14110F" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
<style>
  :root { --ink:#1B1513; --muted:#6B625C; --line:#E4D9C8; --paper:#FBF6EE; --red:#E0453A; }
  * { box-sizing: border-box; }
  body { margin:0; background:#14110F; color:var(--ink); font:400 15px/1.6 Poppins, system-ui, sans-serif; }
  .bar { position:sticky; top:0; z-index:2; display:flex; justify-content:space-between; align-items:center; gap:12px; padding:12px 24px; background:#14110F; color:#F3E9D6; }
  .bar a { color:inherit; text-decoration:none; font-weight:600; font-size:14px; }
  .bar .room { padding:8px 16px; border:1px solid rgba(243,233,214,.25); border-radius:999px; }
  .bar .pdf { padding:8px 16px; background:#F3E9D6; color:var(--ink); border-radius:999px; }
  .bar nav { display:flex; gap:10px; }
  main { max-width:900px; margin:24px auto 64px; padding:48px 56px; background:var(--paper); border-radius:18px; }
  h1 { margin:0; font-size:40px; line-height:1.1; font-weight:800; letter-spacing:-.02em; }
  .role { margin:6px 0 0; font-size:18px; font-weight:600; color:var(--red); }
  .meta { margin:10px 0 0; color:var(--muted); font-size:14px; }
  .meta a { color:var(--ink); }
  .summary { margin:24px 0; font-size:16px; }
  .stats { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; margin:0 0 8px; }
  .stat { padding:12px 14px; border:1px solid var(--line); border-radius:12px; background:#fff; }
  .stat b { display:block; font-size:22px; }
  .stat span { color:var(--muted); font-size:12px; }
  h2 { margin:36px 0 12px; padding-bottom:6px; border-bottom:2px solid var(--ink); font-size:13px; letter-spacing:.16em; text-transform:uppercase; }
  h3 { margin:0; font-size:17px; }
  .job header { display:flex; justify-content:space-between; gap:16px; }
  .org { margin:2px 0 0; color:var(--muted); }
  .when { margin:0; text-align:right; font-weight:600; font-size:14px; white-space:nowrap; }
  .when span { font-weight:400; color:var(--muted); }
  ul { margin:10px 0 0; padding-left:18px; }
  li { margin:4px 0; }
  .proj { margin:0 0 16px; }
  .proj h3 span { font-weight:500; color:var(--muted); font-size:14px; }
  .proj p { margin:4px 0 0; }
  .stack { color:var(--muted); font-size:13px; }
  .skills { display:grid; grid-template-columns:1fr 1fr; gap:12px 24px; }
  .skill h4 { margin:0; font-size:14px; }
  .skill p { margin:2px 0 0; color:var(--muted); font-size:14px; }
  .awards { list-style:none; padding:0; }
  .awards li { display:flex; gap:12px; margin:0 0 12px; }
  .tier { flex:0 0 96px; font-size:11px; font-weight:700; letter-spacing:.1em; color:var(--red); padding-top:3px; }
  .muted { color:var(--muted); }
  @media (max-width:700px) {
    main { margin:0; padding:28px 20px; border-radius:0; }
    h1 { font-size:30px; }
    .stats, .skills { grid-template-columns:1fr 1fr; }
    .job header { flex-direction:column; gap:4px; }
    .when { text-align:left; }
    .bar { padding:10px 16px; }
    .bar .room { display:none; }
  }
  @media print {
    body { background:#fff; }
    .bar { display:none; }
    main { margin:0; padding:0; max-width:none; background:#fff; }
  }
</style>
</head>
<body>
<div class="bar">
  <a href="/">← THE DEN</a>
  <nav>
    <a class="room" href="/">Explore the 3D room</a>
    <a class="pdf" href="${esc(p.resume)}" download>Download PDF</a>
  </nav>
</div>
<main>
  <h1>${esc(p.name)}</h1>
  <p class="role">Backend Engineer · Java, Python &amp; distributed systems</p>
  <p class="meta">${esc(p.location)} · ${esc(p.relocation)}<br />
    <a href="mailto:${esc(p.email)}">${esc(p.email)}</a> ·
    <a href="${esc(p.linkedin)}" rel="noopener">LinkedIn</a> ·
    <a href="${esc(p.github)}" rel="noopener">GitHub</a></p>
  <p class="summary">${esc(p.summary)}</p>
  <div class="stats">${stats}</div>

  <h2>Experience</h2>
  ${exp}

  <h2>Projects</h2>
  ${projects}

  <h2>Skills</h2>
  <div class="skills">${skills}</div>

  <h2>Recognition</h2>
  <ul class="awards">${awards}</ul>

  <h2>Education</h2>
  <p><b>${esc(EDUCATION.degree)}</b><br />${esc(EDUCATION.school)} · ${esc(EDUCATION.year)}</p>
</main>
</body>
</html>`;
}
