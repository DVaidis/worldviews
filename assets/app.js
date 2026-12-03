/* WorldViews site — renders content/hub.md (Google Doc exported as Markdown).
   © 2026 WorldViews Assessment Project. All rights reserved.
   Website coding assisted with Claude (Anthropic). Third-party components: THIRD-PARTY-NOTICES.md */
{
const CONTENT_URL = 'content/hub.md';
const CONFIG_URL = 'site.config.json';
const STATS_URL = 'content/stats.json';
const MEMBERS_URL = 'content/members.json';
const HUB = { name: 'Toulouse', lon: 1.44, lat: 43.6 };
const EMOJI = { calendar: '📅', dart: '🎯', pushpin: '📌', warning: '⚠️', link: '🔗' };
const MONTHS = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];

/* Approximate country centroids [lon, lat] — add a line here for any new country. */
const C = {
  'France':[2.3,46.6],'Germany':[10.4,51.1],'United States':[-98.5,39.8],'Russia':[45,56],'Türkiye':[35.2,39],
  'United Kingdom':[-2,53.5],'Japan':[138.5,36.5],'Austria':[14.5,47.5],'Indonesia':[113.9,-0.8],'India':[78.9,22],
  'New Zealand':[172,-41.5],'Serbia':[20.9,44],'Spain':[-3.7,40.3],'Netherlands':[5.3,52.1],'Czechia':[15.5,49.8],
  'Slovenia':[14.9,46.1],'Poland':[19.1,52],'Belgium':[4.5,50.5],'Italy':[12.6,42.8],'Portugal':[-8.2,39.4],
  'Switzerland':[8.2,46.8],'Sweden':[16,62],'Norway':[9,61],'Denmark':[9.5,56.3],'Finland':[25.7,62],'Ireland':[-8,53.4],
  'Greece':[21.8,39.1],'Hungary':[19.5,47.2],'Romania':[25,45.9],'Croatia':[15.2,45.1],'Slovakia':[19.7,48.7],
  'Bulgaria':[25.5,42.7],'Ukraine':[31.2,48.4],'Lithuania':[23.9,55.2],'Latvia':[24.6,56.9],'Estonia':[25,58.6],
  'Israel':[34.9,31],'Iran':[53.7,32.4],'Saudi Arabia':[45,23.9],'United Arab Emirates':[54,24],'Pakistan':[69.3,30.4],
  'Bangladesh':[90.4,23.7],'China':[104,35.9],'South Korea':[127.8,36],'Taiwan':[121,23.7],'Philippines':[121.8,12.9],
  'Vietnam':[108.3,14.1],'Thailand':[101,15.9],'Malaysia':[101.9,4.2],'Singapore':[103.8,1.35],'Australia':[134,-25.3],
  'Canada':[-106,56],'Mexico':[-102,23.6],'Brazil':[-51.9,-14.2],'Argentina':[-63.6,-38.4],'Chile':[-71.5,-35.7],
  'Colombia':[-74.3,4.6],'Peru':[-75,-9.2],'Ecuador':[-78.2,-1.8],'South Africa':[24.7,-29],'Nigeria':[8.7,9.1],
  'Kenya':[37.9,0],'Egypt':[30.8,26.8],'Morocco':[-7.1,31.8],'Ghana':[-1,7.9],'Ethiopia':[40.5,9.1],'Cameroon':[12.4,7.4],
  'Tunisia':[9.5,34],'Algeria':[2.6,28],'Kazakhstan':[66.9,48],'Georgia':[43.4,42.3],'Armenia':[45,40.1],'Lebanon':[35.9,33.9]
};
const ALIAS = { 'usa':'United States','us':'United States','united states of america':'United States','uk':'United Kingdom',
  'great britain':'United Kingdom','england':'United Kingdom','scotland':'United Kingdom','turkey':'Türkiye','turkiye':'Türkiye',
  'czech republic':'Czechia','new zeland':'New Zealand','russian federation':'Russia','holland':'Netherlands','korea':'South Korea' };

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const unesc = s => s.replace(/\\([!-\/:-@\[-`{-~])/g, '$1');
const plain = s => unesc(s).replace(/\*\*|__|\*/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim();
const md = s => marked.parse(s || '');
const slug = s => plain(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

/* ---------- 1. Clean Google Docs markdown ---------- */
function clean(t) {
  return t.replace(/\r/g, '')
    .replace(/!\[:([a-z_]+):\]\[image\d+\]/g, (m, n) => EMOJI[n] || '')
    .replace(/^\[\**[^\]\n]*\t\d+\**\]\(#[^)\n]*\)[ \t]*$/gm, '')   // Google table-of-contents lines
    .replace(/[ \t]*\{#[^}\n]*\}[ \t]*$/gm, '')                       // heading anchors {#...}
    .replace(/^(\s*[*-] )#{1,6} /gm, '$1')                            // headings inside bullets
    .replace(/^#{1,6}[ \t]*$/gm, '')                                  // empty headings
    .replace(/^Keywords:.*$/gm, '');                                  // editorial keywords
}

function split(text, level) {
  const h = '#'.repeat(level) + ' ', out = []; let cur = { title: '', body: [] };
  for (const line of text.split('\n')) {
    if (line.startsWith(h)) { out.push(cur); cur = { title: plain(line.slice(h.length)).replace(/:$/, ''), body: [] }; }
    else cur.body.push(line);
  }
  out.push(cur);
  return out.map(s => ({ title: s.title, body: s.body.join('\n').trim() })).filter(s => s.title || s.body);
}

function tables(text) {
  const blocks = [], lines = text.split('\n'); let i = 0;
  while (i < lines.length) {
    if (/^\s*\|/.test(lines[i])) {
      const rows = []; const start = i;
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = r => r.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim());
      const body = rows.filter(r => !/^\s*\|[\s:|-]+\|\s*$/.test(r)).map(cells);
      blocks.push({ head: body[0] || [], rows: body.slice(1), start, end: i, raw: rows.join('\n') });
    } else i++;
  }
  return blocks;
}

function fields(text) {
  const kv = [], rest = [];
  for (const line of text.split('\n')) {
    const m = line.match(/^\*\*([^*]+?):?\*\*\s*:?\s*(.*)$/);
    if (m && m[2] && !/^\d/.test(m[1])) kv.push([plain(m[1]).replace(/:$/, ''), m[2].trim()]);
    else rest.push(line);
  }
  return { kv, rest: rest.join('\n').trim() };
}

/* ---------- 2. Country helpers ---------- */
function countries(raw) {
  const s = plain(raw).toLowerCase();
  if (!s) return [];
  return s.split(/\s*(?:\/|,|;| and )\s*/).map(p => {
    if (/t[uü]rk/.test(p)) return 'Türkiye';
    if (ALIAS[p]) return ALIAS[p];
    return Object.keys(C).find(k => k.toLowerCase() === p) || p.replace(/\b\w/g, c => c.toUpperCase());
  });
}

/* ---------- 3. Renderers ---------- */
const nav = [];
function band(id, title, inner, cls = '') {
  if (title) nav.push([id, title]);
  return `<section class="band ${cls}" id="${id}"><div class="wrap">${title ? `<h2>${esc(title)}</h2>` : ''}${inner}</div></section>`;
}

function renderHot(body) {
  const tb = tables(body), qs = [];
  tb.forEach(t => { if (t.head.length === 1 && t.rows[0]) {
    const a = plain(t.rows[0][0]);
    if (a && a !== '-') qs.push(`<div class="q"><small>${esc(plain(t.head[0]))}</small><p>${md(unesc(t.rows[0][0])).replace(/<\/?p>/g,'')}</p></div>`);
  }});
  const stamp = (body.match(/Last update\s*([^*\n]+)/i) || [])[1];
  return { html: qs.length ? `<div class="hot">${qs.join('')}</div>` : '', stamp: stamp ? stamp.trim() : '' };
}

function monthIdx(s) { const m = s.toLowerCase().match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/g); return m ? m.map(x => MONTHS.indexOf(x.slice(0, 3))) : []; }

function renderTimeline(title, body) {
  const base = (title.match(/(\d{4})[.\-/](\d{1,2})/) || []);
  const Y = +base[1] || new Date().getFullYear(), M = (+base[2] || 1) - 1;
  const rows = body.split('\n').filter(l => /^\s*[*-]\s+/.test(l)).map(l => {
    const t = unesc(l.replace(/^\s*[*-]\s+/, '')); const k = t.indexOf(': ');
    if (k < 0) return null;
    const period = t.slice(0, k), label = t.slice(k + 2);
    const ms = monthIdx(period.split('(')[0]); if (!ms.length) return null;
    const s = ms[0], e = ms[ms.length - 1];
    const sy = s >= M - 1 ? Y : Y + 1, ey = sy + (e < s ? 1 : 0);
    const help = /coordinator required/i.test(label);
    return { period, label: label.replace(/\s*-\s*coordinator required/i, ''), help,
      start: new Date(sy, s, 1), end: new Date(ey, e + 1, 0), note: (period.match(/\((.*)\)/) || [])[1] };
  }).filter(Boolean);
  if (!rows.length) return `<div class="prose">${md(body)}</div>`;
  const t0 = new Date(Math.min(...rows.map(r => r.start))), t1 = new Date(Math.max(...rows.map(r => r.end)));
  const months = []; for (let d = new Date(t0); d <= t1; d.setMonth(d.getMonth() + 1)) months.push(new Date(d));
  const span = t1 - t0, pct = d => ((d - t0) / span * 100).toFixed(2), now = new Date();
  const head = `<div class="g-head"><div class="g-label">Phase</div><div class="g-months" style="grid-template-columns:repeat(${months.length},1fr)">${months.map(d => `<span>${d.toLocaleString('en', { month: 'short' })}${d.getMonth() === 0 || d === months[0] ? ' ' + String(d.getFullYear()).slice(2) : ''}</span>`).join('')}</div></div>`;
  const body2 = rows.map(r => {
    const st = now > r.end ? 'done' : now >= r.start ? 'ongoing' : 'upcoming';
    const pills = `<span class="pill ${st}">${st}</span>${r.help ? '<span class="pill help">coordinator wanted</span>' : ''}`;
    return `<div class="g-row ${st}"><div class="g-label">${esc(r.label)}${pills}<small>${esc(r.period.split('(')[0].trim())}${r.note ? ' · ' + esc(r.note) : ''}</small></div><div class="g-track">${now >= t0 && now <= t1 ? `<i class="g-today" style="left:${pct(now)}%" title="Today"></i>` : ''}<i class="g-bar" style="left:${pct(r.start)}%;width:${(pct(r.end) - pct(r.start)).toFixed(2)}%"></i></div></div>`;
  }).join('');
  return `<p class="muted">${esc(title)} · red line = today</p><div class="gantt">${head}${body2}</div>`;
}

function renderTasks(body) {
  const t = tables(body)[0]; if (!t) return `<div class="prose">${md(body)}</div>`;
  const head = t.head.map(h => plain(h.replace(/!\[[^\]]*\]\[[^\]]*\]/g, '')));
  const si = head.findIndex(h => /state|status/i.test(h));
  const cls = s => { s = s.toLowerCase(); return /done/.test(s) ? 'done' : /wip|progress/.test(s) ? 'wip' : /block/.test(s) ? 'blocked' : /wait/.test(s) ? 'wait' : 'todo'; };
  const states = [...new Set(t.rows.map(r => plain(r[si] || '')))].filter(Boolean);
  const rows = t.rows.map(r => `<tr data-s="${esc(plain(r[si] || ''))}">${r.map((c, i) => {
    let v = /^fichier$|^file$/i.test(plain(c)) ? '' : plain(c) === '-' ? '—' : md(unesc(c)).replace(/<\/?p>/g, '').trim();
    if (i === si) v = `<span class="state ${cls(plain(c))}">${esc(plain(c))}</span>`;
    return `<td>${v}</td>`; }).join('')}</tr>`).join('');
  return `<div class="filter" role="group" aria-label="Filter by state"><button aria-pressed="true" data-f="">All (${t.rows.length})</button>${states.map(s => `<button aria-pressed="false" data-f="${esc(s)}">${esc(s)} (${t.rows.filter(r => plain(r[si] || '') === s).length})</button>`).join('')}</div>
  <table class="stack tasks"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
}

function orcidLink(id) {
  if (!id) return '';
  return `<a class="orcid" href="https://orcid.org/${esc(id)}" aria-label="View ORCID record - ${esc(id)}"><img src="assets/orcid.svg" alt="ORCID iD" width="16" height="16" onerror="this.remove()">${esc(id)}</a>`;
}
function renderMembers(st, body, list) {
  const sorted = Object.entries(st.countries || {}).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const max = sorted.length ? sorted[0][1] : 1;
  const bars = sorted.map(([c, n]) => `<div><span>${esc(c)}</span><i style="width:${(n / max * 100).toFixed(1)}%"></i><em>${n}</em></div>`).join('');
  const tfs = Object.entries(st.taskforces || {}).map(([t, n]) => `<div class="stat"><b>${n}</b><span>${esc(t)} task force</span></div>`).join('');
  const intro = body.replace(/Current envisioned members of the task forces\.?/i, '').trim();
  const table = list.length
    ? `<div class="mfilter"><input id="msearch" type="search" placeholder="Search name, country, task force…" aria-label="Search collaborators"><span class="muted" id="mcount">${list.length} listed</span></div>
       <table class="stack members"><thead><tr><th>Name</th><th>Affiliation</th><th>Country</th><th>Task force</th><th>Role</th><th>ORCID</th></tr></thead><tbody>${list.map(p => `<tr><td><b>${esc(p.first)} ${esc(p.family)}</b></td><td>${esc(p.affiliation)}</td><td>${esc(p.country)}</td><td>${esc(p.taskforce)}</td><td>${esc(p.role)}</td><td>${orcidLink(p.orcid)}</td></tr>`).join('')}</tbody></table>`
    : `<p class="empty">The list of collaborators will appear here as collaborators agree to be listed publicly when signing the collaborator agreement.</p>`;
  return `${intro ? `<div class="prose">${md(intro)}</div>` : ''}<div class="tf-stats">${tfs}</div>
    <h3>Collaborators</h3>${table}
    <h3>Researchers by country</h3><div class="bars">${bars}</div>`;
}

function renderTaskforces(body, members) {
  return `<div class="cards">${split(body, 2).filter(s => s.title).map(s => {
    const f = fields(s.body), key = s.title.toLowerCase().slice(0, 6);
    const n = Object.entries(members.taskforces || {}).filter(([t]) => t.toLowerCase().startsWith(key)).reduce((a, [, v]) => a + v, 0);
    return `<article class="card"><h3>${esc(s.title)}${n ? `<small>${n} members</small>` : ''}</h3><dl class="kv">${f.kv.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${md(unesc(v)).replace(/<\/?p>/g, '')}</dd>`).join('')}</dl>${f.rest ? `<div class="prose">${md(f.rest)}</div>` : ''}</article>`;
  }).join('')}</div>`;
}

function renderAgreement(title, body) {
  const parts = split(body, 2);
  const intro = parts[0] && !parts[0].title ? parts.shift().body : '';
  return `<div class="prose">${md(intro)}</div>` + parts.map(p => {
    if (/at a glance/i.test(p.title)) {
      const items = p.body.split('\n').filter(l => /^\s*[*-]\s+/.test(l)).map(l => {
        const m = l.replace(/^\s*[*-]\s+/, '').match(/^\*\*([^*]+)\*\*\.?\s*(.*)$/);
        return m ? `<div><b>${esc(plain(m[1]))}</b><p>${md(unesc(m[2])).replace(/<\/?p>/g, '')}</p></div>` : '';
      }).join('');
      return `<h3>${esc(p.title)}</h3><div class="glance">${items}</div>`;
    }
    return `<details class="entry"><summary><span class="t">${esc(p.title)}</span></summary><div class="entry-body prose">${md(p.body)}</div></details>`;
  }).join('');
}

/* ---------- 4. Map ---------- */
/* ISO 3166-1 numeric codes (ids used by world-atlas) + Natural Earth names when they differ */
const ISO = { 'France':'250','Germany':'276','United States':'840','Russia':'643','Türkiye':'792','United Kingdom':'826','Japan':'392',
  'Austria':'040','Indonesia':'360','India':'356','New Zealand':'554','Serbia':'688','Spain':'724','Netherlands':'528','Czechia':'203',
  'Slovenia':'705','Poland':'616','Belgium':'056','Italy':'380','Portugal':'620','Switzerland':'756','Sweden':'752','Norway':'578',
  'Denmark':'208','Finland':'246','Ireland':'372','Greece':'300','Hungary':'348','Romania':'642','Croatia':'191','Slovakia':'703',
  'Bulgaria':'100','Ukraine':'804','Lithuania':'440','Latvia':'428','Estonia':'233','Israel':'376','Iran':'364','Saudi Arabia':'682',
  'United Arab Emirates':'784','Pakistan':'586','Bangladesh':'050','China':'156','South Korea':'410','Taiwan':'158','Philippines':'608',
  'Vietnam':'704','Thailand':'764','Malaysia':'458','Singapore':'702','Australia':'036','Canada':'124','Mexico':'484','Brazil':'076',
  'Argentina':'032','Chile':'152','Colombia':'170','Peru':'604','Ecuador':'218','South Africa':'710','Nigeria':'566','Kenya':'404',
  'Egypt':'818','Morocco':'504','Ghana':'288','Ethiopia':'231','Cameroon':'120','Tunisia':'788','Algeria':'012','Kazakhstan':'398',
  'Georgia':'268','Armenia':'051','Lebanon':'422' };
const NE_NAME = { 'United States':'united states of america', 'Türkiye':'turkey', 'Czechia':'czech rep.', 'South Korea':'south korea' };

function topoFeature(topo, obj) {
  const tr = topo.transform, arcs = topo.arcs.map(a => { let x = 0, y = 0; return a.map(([px, py]) => tr ? [(x += px) * tr.scale[0] + tr.translate[0], (y += py) * tr.scale[1] + tr.translate[1]] : [px, py]); });
  const ring = ids => { const pts = []; ids.forEach((i, k) => { let a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; if (k) a = a.slice(1); pts.push(...a); }); return pts; };
  const geom = g => g.type === 'Polygon' ? { type: 'Polygon', coordinates: g.arcs.map(ring) } : g.type === 'MultiPolygon' ? { type: 'MultiPolygon', coordinates: g.arcs.map(p => p.map(ring)) } : null;
  const gs = obj.type === 'GeometryCollection' ? obj.geometries : [obj];
  return { type: 'FeatureCollection', features: gs.map(g => ({ type: 'Feature', id: g.id, properties: g.properties || {}, geometry: geom(g) })).filter(f => f.geometry) };
}
let WORLD = null;
async function loadWorld() {
  for (const u of ['assets/countries-110m.json', 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json']) {
    try {
      const r = await fetch(u); if (!r.ok) continue; const t = await r.json(), fc = topoFeature(t, t.objects.countries);
      /* safety: a shape wound the wrong way would cover the whole globe; rewind it */
      fc.features.forEach(f => { if (d3.geoArea(f) > 2 * Math.PI) { const g = f.geometry; g.coordinates = g.type === 'Polygon' ? g.coordinates.map(r => r.slice().reverse()) : g.coordinates.map(p => p.map(r => r.slice().reverse())); } });
      return fc;
    }
    catch (e) { console.warn('World map not loaded from', u, e); }
  }
  return null;
}
function drawMap(svg, byCountry) {
  const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H) return;
  const proj = d3.geoNaturalEarth1().fitExtent([[6, 6], [W - 6, H - 6]], { type: 'Sphere' }), path = d3.geoPath(proj);
  const pts = Object.entries(byCountry).filter(([c]) => C[c]).map(([c, n]) => ({ c, n, ll: C[c] }));
  const ids = new Set(Object.keys(byCountry).map(c => ISO[c]).filter(Boolean));
  const names = new Set(Object.keys(byCountry).map(c => (NE_NAME[c] || c).toLowerCase()));
  const isOn = f => ids.has(String(f.id)) || names.has(String(f.properties.name || '').toLowerCase());
  const shapes = WORLD ? WORLD.features.map(f => `<path class="ctry${isOn(f) ? ' on' : ''}" d="${path(f)}"><title>${esc(f.properties.name || '')}</title></path>`).join('') : '';
  const r = n => 3 + Math.sqrt(n) * (W < 520 ? 1.8 : 2.6);
  const arcs = pts.filter(p => p.c !== 'France').map(p => `<path class="arc" d="${path({ type: 'LineString', coordinates: [[HUB.lon, HUB.lat], p.ll] })}"/>`).join('');
  const dots = pts.map(p => { const [x, y] = proj(p.ll); return `<circle class="dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r(p.n).toFixed(1)}"><title>${esc(p.c)}: ${p.n}</title></circle>`; }).join('');
  const [hx, hy] = proj([HUB.lon, HUB.lat]);
  const labels = W < 520 ? '' : pts.filter(p => !['France','Belgium','Netherlands','Austria','Czechia','Slovenia','Serbia','Germany','Poland','United Kingdom','Spain','Switzerland','Italy','Hungary','Slovakia','Croatia','Denmark'].includes(p.c)).map(p => { const [x, y] = proj(p.ll); return `<text class="lbl" x="${(x + r(p.n) + 4).toFixed(1)}" y="${(y + 4).toFixed(1)}">${esc(p.c)}</text>`; }).join('');
  svg.innerHTML = `<path class="sphere" d="${path({ type: 'Sphere' })}"/><path class="grat" d="${path(d3.geoGraticule10())}"/>${shapes}${arcs}${dots}<circle class="hub" cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="6"><title>Coordination: Toulouse</title></circle>${labels}`;
}

/* ---------- 5. Assemble ---------- */
async function main() {
  const [raw, cfg, members, list] = await Promise.all([
    fetch(CONTENT_URL).then(r => r.text()),
    fetch(CONFIG_URL).then(r => r.json()).catch(() => ({})),
    fetch(STATS_URL).then(r => r.json()).catch(() => ({ people: 0, countries: {}, taskforces: {} })),
    fetch(MEMBERS_URL).then(r => r.ok ? r.json() : []).catch(() => [])
  ]);
  const text = clean(raw), secs = split(text, 1).filter(s => s.title);
  const hidden = (cfg.hideSections || []).map(s => s.toLowerCase());
  const aStart = (cfg.archiveStart || 'ARCHIVES').toLowerCase(), aEnd = (cfg.archiveEnd || 'INFORMATION LOG').toLowerCase();

  let hero = { title: secs[0] ? secs[0].title : cfg.siteTitle, sub: '', body: '' }, i = 1;
  if (secs[0] && !secs[0].body && secs[1] && !/snapshot/i.test(secs[1].title)) { hero.sub = secs[1].title; hero.body = secs[1].body; i = 2; }
  else if (secs[0]) hero.body = secs[0].body;
  document.title = hero.title;

  const signBtns = (cfg.abcPdfUrl || cfg.signFormUrl) ? `<div class="btns sign">${cfg.abcPdfUrl ? `<a class="btn ghost" href="${esc(cfg.abcPdfUrl)}">Download the current agreement (PDF)</a>` : ''}${cfg.signFormUrl ? `<a class="btn primary" href="${esc(cfg.signFormUrl)}">Sign the agreement</a>` : ''}</div>` : '';
  const out = [], archive = []; let inArchive = false, hot = renderHot(hero.body);
  if (hot.html) out.push(band('news-now', 'Right now', hot.html + (hot.stamp ? `<p class="stamp">Last update ${esc(hot.stamp)}</p>` : '')));
  for (; i < secs.length; i++) {
    const s = secs[i], tl = s.title.toLowerCase(), id = slug(s.title);
    if (tl.includes(aStart)) { inArchive = true; continue; }
    if (inArchive && tl.includes(aEnd)) inArchive = false;
    if (inArchive) { archive.push(s); continue; }
    if (hidden.some(h => tl.startsWith(h))) continue;
    if (/^snapshot/.test(tl)) out.push(band('about', 'About the project', `<div class="prose" style="font-size:18px">${md(s.body)}</div>`));
    else if (/who leads/.test(tl)) out.push(band('leads', 'Who leads the project', `<div class="prose">${md(s.body)}</div>`));
    else if (/^goal/.test(tl)) out.push(band('goal', 'Goal', `<div class="prose">${md(s.body)}</div>`));
    else if (/^timeline/.test(tl)) out.push(band('timeline', 'Timeline', renderTimeline(s.title, s.body)));
    else if (/information log|newsletter/.test(tl)) { if (cfg.newsletterUrl) out.push(band('news', 'Newsletters', `<p>Project newsletters are collected in a separate document.</p><div class="btns sign"><a class="btn primary" href="${esc(cfg.newsletterUrl)}">Open the newsletters</a></div>`)); }
    else if (/workflow/.test(tl)) out.push(band('workflow', 'Workflow and tasks', renderTasks(s.body)));
    else if (/members/.test(tl) && /task/.test(tl)) out.push(band('team', 'Team', renderMembers(members, s.body, Array.isArray(list) ? list : [])));
    else if (/^task ?forces?$/.test(tl)) out.push(band('taskforces', 'Task forces', renderTaskforces(s.body, members)));
    else if (/agreement/.test(tl)) out.push(band('agreement', 'Collaborator agreement', signBtns + `<div class="agree">${renderAgreement(s.title, s.body)}</div>`));
    else out.push(band(id, s.title, `<div class="prose">${md(s.body)}</div>`));
  }
  if (archive.length) out.push(band('archives', '', `<details class="entry archive"><summary><span class="t">Archives (${archive.length})</span></summary><div class="entry-body prose">${archive.map(a => `<h3>${esc(a.title)}</h3>${md(a.body)}`).join('')}</div></details>`));

  const nPeople = members.people || 0, nCountries = Object.keys(members.countries || {}).length, nTF = Object.keys(members.taskforces || {}).length;
  const stats = [[nPeople, 'researchers involved'], [nCountries, 'countries'], [nTF, 'active task forces'], ...(cfg.extraStats || []).map(s => [s.value, s.label])].filter(s => s[0]);
  const joinUrl = cfg.signFormUrl || ((cfg.buttons || []).find(b => /join/i.test(b.label)) || {}).url || '';
  const btns = (cfg.signFormUrl ? [{ label: 'Sign the collaborator agreement', url: cfg.signFormUrl }] : []).concat(cfg.buttons || []).map((b, k) => `<a class="btn ${k ? '' : 'solid'}" href="${esc(b.url)}">${esc(b.label)}</a>`).join('');
  const plate = `<section class="plate" id="top"><div class="wrap"><h1>${esc(hero.title)}</h1>${hero.sub ? `<p class="sub">${esc(hero.sub)}</p>` : ''}<div class="btns">${btns}</div>
    <div class="fig" role="img" aria-label="Map of the collaborator network: ${nCountries} countries linked to the coordination in Toulouse"><svg id="map"></svg></div>
    <p class="mapcta">Join the effort and put your country on this map!${joinUrl ? ` <a href="${esc(joinUrl)}">Join the project →</a>` : ''}</p>
    <div class="stats">${stats.map(([v, l]) => `<div class="stat"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div></div></section>`;

  $('#app').innerHTML = plate + out.join('');
  $('#nav').innerHTML = nav.map(([id, t]) => `<a href="#${id}">${esc(t.replace(/ and .*/, '').replace('Who leads the project', 'Contact'))}</a>`).join('');

  /* task filter */
  document.querySelectorAll('.filter').forEach(f => f.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    f.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    f.nextElementSibling.querySelectorAll('tbody tr').forEach(tr => tr.hidden = b.dataset.f && tr.dataset.s !== b.dataset.f);
  }));
  /* default task filter (site.config.json: tasksDefaultFilter) */
  const df = String(cfg.tasksDefaultFilter || '').toLowerCase();
  if (df) document.querySelectorAll('.filter').forEach(f => { const b = [...f.querySelectorAll('button')].find(x => (x.dataset.f || '').toLowerCase() === df); if (b) b.click(); });
  /* collaborator search */
  const ms = $('#msearch');
  if (ms) ms.addEventListener('input', () => {
    const q = ms.value.trim().toLowerCase(); let n = 0;
    document.querySelectorAll('.members tbody tr').forEach(tr => { const show = !q || tr.textContent.toLowerCase().includes(q); tr.hidden = !show; n += show; });
    $('#mcount').textContent = `${n} listed`;
  });
  /* stack-table labels */
  document.querySelectorAll('.stack').forEach(t => { const h = [...t.querySelectorAll('thead th')].map(th => th.textContent); t.querySelectorAll('tbody tr').forEach(tr => [...tr.cells].forEach((c, k) => c.dataset.l = h[k] || '')); });
  /* open agreement when linked */
  const openHash = () => { const el = location.hash && document.getElementById(location.hash.slice(1)); if (el) { const d = el.querySelector('details'); if (d && location.hash === '#agreement') d.open = true; el.scrollIntoView(); } };
  if (location.hash) setTimeout(openHash, 50);

  const svg = $('#map');
  if (svg && nCountries) {
    const draw = () => drawMap(svg, members.countries);
    const ro = new ResizeObserver(draw); ro.observe(svg);
    loadWorld().then(w => { WORLD = w; draw(); });
  }
  fetch('content/last-sync.txt').then(r => r.ok ? r.text() : '').then(t => { if (t && !/</.test(t)) $('#sync').textContent = 'Last synchronised with the Google Doc: ' + t.trim(); }).catch(() => {});
}
/* ---------- 6. Language menu: opens the page through Google Translate's website proxy ---------- */
(function languages() {
  const sel = $('#lang'), note = $('#mtnote'); if (!sel) return;
  const host = location.hostname, proxied = host.endsWith('.translate.goog');
  const params = new URLSearchParams(location.search);
  const origHost = proxied ? host.replace('.translate.goog', '').replace(/--/g, '\u0000').replace(/-/g, '.').replace(/\u0000/g, '-') : host;
  const original = `https://${origHost}${location.pathname}`;
  const current = proxied ? (params.get('_x_tr_tl') || 'en') : 'en';
  sel.value = [...sel.options].some(o => o.value === current) ? current : 'en';
  const translatable = /\./.test(origHost) && !/^(localhost|127\.|claude\.ai)/.test(origHost) && !/claudeusercontent|claude\.ai/.test(origHost);
  if (!translatable) { sel.disabled = true; sel.title = 'Translation is available on the published website only'; }
  if (proxied) {
    note.hidden = false;
    note.innerHTML = `Automatic translation (Google Translate) — not verified. The English version is the reference. <a href="${original}">View the original</a>`;
  }
  sel.addEventListener('change', () => {
    const l = sel.value;
    if (l === 'en') { location.href = original; return; }
    const proxyHost = origHost.replace(/-/g, '--').replace(/\./g, '-') + '.translate.goog';
    location.href = `https://${proxyHost}${location.pathname}?_x_tr_sl=en&_x_tr_tl=${encodeURIComponent(l)}&_x_tr_hl=${encodeURIComponent(l)}&_x_tr_pto=wapp`;
  });
})();

main().catch(e => { $('#app').innerHTML = `<section class="band"><div class="wrap"><h2>Content could not be loaded</h2><p class="muted">${esc(e.message)}</p></div></section>`; console.error(e); });
}
