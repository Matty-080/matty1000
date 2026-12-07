(() => {
  const D = window.DATA;
  const params = new URLSearchParams(location.search);
  const EXPORT = params.has("export");
  const GOAL = D.goal;
  const CLUBS = Object.keys(D.clubs);
  const CLUB_COLOR = { hurrican: "#3987e5", sokol: "#d95926", ftc: "#199e70", spv: "#c98500", litolica: "#d55181" };
  const CLUB_SHORT = { hurrican: "Hurrican", sokol: "Sokol", ftc: "FTC", spv: "SPV", litolica: "Litolica" };
  const SITE_URL = "matty-080.github.io/matty1000";
  const SLIDE_MS = 7000;
  const FILL_MS = 4200;

  const fmt = (n) => n.toLocaleString("cs-CZ").replace(/ /g, " ");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const plural = (n, one, few, many) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
  const points = (n) => `${fmt(n)} ${plural(n, "bod", "body", "bodů")}`;
  const dateCz = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${d}. ${m}. ${y}`; };
  const seasonLabel = (y) => `${y}/${String((y + 1) % 100).padStart(2, "0")}`;
  const sum = (rows, k) => rows.reduce((t, r) => t + r[k], 0);

  /* ---------- data ---------- */
  const all = D.rows
    .map((r, idx) => ({ ...r, idx, y: parseInt(r.season, 10), pts: r.g + r.a }))
    .filter((r) => r.counted)
    .sort((a, b) => a.y - b.y || a.idx - b.idx);
  const total = { pts: sum(all, "pts"), g: sum(all, "g"), a: sum(all, "a"), gp: sum(all, "gp") };
  const remaining = Math.max(0, GOAL - total.pts);
  const dotClubs = all.flatMap((r) => Array(r.pts).fill(r.club));

  const y0 = all[0].y, y1 = all[all.length - 1].y;
  const seasons = [];
  let cum = 0;
  for (let y = y0; y <= y1; y++) {
    const rows = all.filter((r) => r.y === y);
    cum += sum(rows, "pts");
    seasons.push({ y, label: seasonLabel(y), rows, cum });
  }

  const latest = (D.latest || []).map((m) => ({ ...m, pts: m.g + m.a }));
  const latestSum = sum(latest, "pts");
  const hero = latest.slice().sort((a, b) => b.pts - a.pts)[0];
  const others = latest.filter((m) => m !== hero);
  const stampDate = D.generated ? dateCz(D.generated) : "";

  /* ---------- společné prvky ---------- */
  const header = () => `<div class="brand-row"><div class="brand">MATTY<i>1000</i></div><div class="stamp">${stampDate}</div></div>`;

  /* ---------- 1: progress ---------- */
  const DOT_COLS = 40, DOT_PITCH = 24, DOT_R = 8.6;
  function slideProgress() {
    const rowsN = Math.ceil(GOAL / DOT_COLS);
    const w = DOT_COLS * DOT_PITCH, h = rowsN * DOT_PITCH;
    let svg = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" id="dot-svg">`;
    for (let i = 0; i < GOAL; i++) {
      const cx = ((i % DOT_COLS) + 0.5) * DOT_PITCH, cy = (Math.floor(i / DOT_COLS) + 0.5) * DOT_PITCH;
      svg += `<circle data-i="${i}" cx="${cx}" cy="${cy}" r="${DOT_R}" fill="none" stroke="#3a4a5d" stroke-width="2.2"/>`;
    }
    svg += `</svg>`;
    const legend = CLUBS.map((k) => `<span><i style="background:${CLUB_COLOR[k]}"></i>${esc(CLUB_SHORT[k])}</span>`).join("");
    return `<section class="slide" id="s1">
      ${header()}
      <div class="num display" id="s1-num">0</div>
      <div class="of">z ${fmt(GOAL)} kanadských bodů ve florbale</div>
      <div class="dots">${svg}</div>
      <div class="legend">${legend}</div>
      <div class="left" id="s1-left"><b>${fmt(remaining)}</b><span>${plural(remaining, "bod", "body", "bodů")} do tisícovky</span></div>
    </section>`;
  }

  let dotEls = null, numEl = null, leftEl = null, lastFilled = -1;
  function setProgress(p) {
    dotEls = dotEls || [...document.querySelectorAll("#dot-svg circle")];
    numEl = numEl || document.getElementById("s1-num");
    leftEl = leftEl || document.getElementById("s1-left");
    const eased = 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
    const n = Math.round(total.pts * eased);
    if (n !== lastFilled) {
      const from = lastFilled < 0 ? 0 : Math.min(n, lastFilled);
      const to = lastFilled < 0 ? GOAL : Math.max(n, lastFilled);
      for (let i = from; i < to; i++) {
        const el = dotEls[i];
        if (i < n) { el.setAttribute("fill", CLUB_COLOR[dotClubs[i]]); el.setAttribute("stroke", "none"); }
        else { el.setAttribute("fill", "none"); el.setAttribute("stroke", "#3a4a5d"); }
      }
      lastFilled = n;
      numEl.textContent = fmt(n);
    }
    leftEl.style.opacity = p >= 1 ? 1 : Math.max(0, (p - 0.85) / 0.15).toFixed(2);
  }

  /* ---------- 2: naposledy ---------- */
  function heroTags(m) {
    const tags = [];
    if (m.g >= 3) tags.push(`<span class="tag">Hattrick</span>`);
    const sameBig = (D.bigGames[String(m.pts)] || []);
    if (sameBig.length === 1 && sameBig[0].url === m.url) tags.push(`<span class="tag ghost">První ${m.pts} bodů v kariéře</span>`);
    return tags.join("");
  }
  function slideLatest() {
    const small = others[0];
    return `<section class="slide" id="s2">
      ${header()}
      <div class="kicker">Naposledy</div>
      <div class="date">${dateCz(hero.date)}</div>
      <div class="hero-card">
        <div class="big display">${hero.pts}<small>${plural(hero.pts, "bod", "body", "bodů")}</small></div>
        <div class="split"><em>${hero.g}</em> ${plural(hero.g, "gól", "góly", "gólů")} + <em>${hero.a}</em> ${plural(hero.a, "asistence", "asistence", "asistencí")}</div>
        <div class="score"><b class="display">${esc(hero.score)}</b><span>vs.<strong>${esc(hero.opponent)}</strong></span></div>
        <div class="tags">${heroTags(hero)}</div>
      </div>
      ${small ? `<div class="small-card">
        <div class="n display">${small.pts}<small>${plural(small.pts, "bod", "body", "bodů")}</small></div>
        <div class="t"><b>${esc(small.opponent)} ${esc(small.score)}</b>${small.g} G + ${small.a} A${small.note ? `, ${esc(small.note)}` : ""}</div>
      </div>` : ""}
      <div class="delta"><em>+${latestSum}</em> ${plural(latestSum, "bod", "body", "bodů")}<span>${fmt(total.pts - latestSum)} → ${fmt(total.pts)}</span></div>
    </section>`;
  }

  /* ---------- 3: cesta ---------- */
  function slideJourney() {
    const W = 1080, H = 900, m = { l: 190, r: 80, t: 40, b: 70 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b, n = seasons.length;
    const X = (i) => m.l + (iw * i) / (n - 1);
    const Y = (v) => m.t + ih * (1 - v / GOAL);
    let s = `<svg class="chart" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
    [0, 250, 500, 750, 1000].forEach((v) => {
      const goal = v === GOAL;
      s += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${goal ? "#eb6834" : "#29394a"}" stroke-width="${goal ? 4 : 2}" ${goal ? 'stroke-dasharray="14 12"' : ""}/>`;
      s += `<text x="${m.l - 22}" y="${Y(v) + 12}" text-anchor="end" fill="#8d9db0" font-size="34" font-family="Albert Sans, sans-serif">${fmt(v)}</text>`;
    });
    seasons.forEach((se, i) => {
      if (se.y % 5 === 0) s += `<text x="${X(i)}" y="${H - 20}" text-anchor="middle" fill="#8d9db0" font-size="32" font-family="Albert Sans, sans-serif">${se.y}</text>`;
    });
    for (let i = 1; i < n; i++) {
      const gap = !seasons[i].rows.length;
      s += `<line x1="${X(i - 1)}" y1="${Y(seasons[i - 1].cum)}" x2="${X(i)}" y2="${Y(seasons[i].cum)}" stroke="#eaf0f6" stroke-width="7" stroke-linecap="round" ${gap ? 'stroke-dasharray="4 14" opacity=".6"' : ""}/>`;
    }
    seasons.forEach((se, i) => { if (se.rows.length) s += `<circle cx="${X(i)}" cy="${Y(se.cum)}" r="8" fill="#eaf0f6"/>`; });
    const marks = [];
    for (let N = 100; N < GOAL; N += 100) {
      const i = seasons.findIndex((se) => se.cum >= N);
      if (i >= 0 && N <= total.pts) marks.push([N, i]);
    }
    marks.forEach(([N, i]) => {
      s += `<circle cx="${X(i)}" cy="${Y(seasons[i].cum)}" r="19" fill="none" stroke="#eb6834" stroke-width="5"/>`;
      s += `<text x="${X(i) + 34}" y="${Y(seasons[i].cum) + 50}" text-anchor="middle" fill="#eaf0f6" font-size="48" font-weight="800" font-family="Big Shoulders Display, sans-serif">${N}</text>`;
    });
    const last = seasons[n - 1];
    s += `<circle cx="${X(n - 1)}" cy="${Y(last.cum)}" r="17" fill="#eb6834"/>`;
    s += `<text x="${m.l + 16}" y="${Y(735)}" fill="#eb6834" font-size="220" font-weight="900" font-family="Big Shoulders Display, sans-serif">${fmt(total.pts)}</text>`;
    s += `<text x="${m.l + 20}" y="${Y(735) + 64}" fill="#b4c1cf" font-size="58" font-weight="700" font-family="Big Shoulders Display, sans-serif">z ${fmt(GOAL)} bodů</text>`;
    s += `</svg>`;
    const lastHundred = marks[marks.length - 1];
    const cur = seasons[n - 1];
    return `<section class="slide" id="s3">
      ${header()}
      <div class="kicker">Od roku ${y0}</div>
      <h2>Cesta k tisícovce</h2>
      ${s}
      <p class="caption">Stovka č. ${lastHundred[0] / 100} padla v sezóně <b>${seasons[lastHundred[1]].label}</b>. V sezóně ${cur.label} jsem k tomu přidal <b>${points(sum(cur.rows, "pts"))}</b>.</p>
    </section>`;
  }

  /* ---------- 4: týmy ---------- */
  function slideTeams() {
    const data = CLUBS.map((k) => {
      const rows = all.filter((r) => r.club === k);
      return { k, pts: sum(rows, "pts"), g: sum(rows, "g"), a: sum(rows, "a"), gp: sum(rows, "gp") };
    }).sort((a, b) => b.pts - a.pts);
    const max = data[0].pts;
    const list = data.map((d) => `<li class="club" style="--c:${CLUB_COLOR[d.k]}">
        <div class="badge"><img src="../logos/${d.k}.png" alt="" onerror="if(!this.dataset.svg){this.dataset.svg=1;this.src='../logos/${d.k}.svg'}"></div>
        <div><div class="name">${esc(D.clubs[d.k])}</div><div class="sub">${d.g} G + ${d.a} A · ${fmt(d.gp)} zápasů</div></div>
        <div class="pts display">${fmt(d.pts)}</div>
        <div class="meter"><i style="width:${((d.pts / max) * 100).toFixed(1)}%"></i></div>
      </li>`).join("");
    const hats = D.hattricks.length;
    return `<section class="slide" id="s4">
      ${header()}
      <div class="kicker">${fmt(total.pts)} bodů</div>
      <h2>Za koho padly</h2>
      <ul class="clubs">${list}</ul>
      <div class="totals">
        <div><b class="display">${fmt(total.g)}</b><span>gólů</span></div>
        <div><b class="display">${fmt(total.a)}</b><span>asistencí</span></div>
        <div><b class="display">${fmt(total.gp)}</b><span>zápasů</span></div>
        <div><b class="display">${hats}</b><span>hattricků</span></div>
      </div>
      <div class="cta">${SITE_URL}</div>
    </section>`;
  }

  /* ---------- viewer ---------- */
  const slideBuilders = [slideProgress, slideLatest, slideJourney, slideTeams];
  const stage = document.getElementById("stage");
  stage.innerHTML = slideBuilders.map((f) => f()).join("");
  const slides = [...stage.querySelectorAll(".slide")];
  const bars = document.getElementById("bars");
  bars.innerHTML = slides.map(() => "<i><b></b></i>").join("");
  const barFill = [...bars.querySelectorAll("b")];

  let current = -1, timer = null, startedAt = 0, raf = 0;

  function fit() {
    if (EXPORT) { stage.style.transform = "none"; return; }
    const k = Math.min(window.innerWidth / 1080, window.innerHeight / 1920);
    stage.style.transform = `scale(${k})`;
    stage.style.left = `${(window.innerWidth - 1080 * k) / 2}px`;
    stage.style.top = `${(window.innerHeight - 1920 * k) / 2}px`;
  }

  function show(i) {
    current = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach((el, k) => el.classList.toggle("on", k === current));
    barFill.forEach((b, k) => { b.parentElement.classList.toggle("done", k < current); b.style.width = k < current ? "100%" : "0"; });
    history.replaceState(null, "", `?slide=${current + 1}`);
    startedAt = performance.now();
    cancelAnimationFrame(raf);
    if (current === 0) setProgress(EXPORT ? 1 : 0);
    if (!EXPORT) raf = requestAnimationFrame(tick);
  }

  function tick(now) {
    const t = now - startedAt;
    if (current === 0) setProgress(t / FILL_MS);
    barFill[current].style.width = `${Math.min(100, (t / SLIDE_MS) * 100)}%`;
    if (t >= SLIDE_MS && current < slides.length - 1) return show(current + 1);
    raf = requestAnimationFrame(tick);
  }

  document.getElementById("prev").addEventListener("click", () => show(current - 1));
  document.getElementById("next").addEventListener("click", () => show(current + 1));
  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === " ") show(current + 1);
    if (e.key === "ArrowLeft") show(current - 1);
  });
  window.addEventListener("resize", fit);

  if (EXPORT) document.body.classList.add("export");
  fit();
  show(Math.max(0, parseInt(params.get("slide") || "1", 10) - 1));
  if (params.has("p")) { raf && cancelAnimationFrame(raf); setProgress(parseFloat(params.get("p"))); }

  window.story = { setProgress, show, slideCount: slides.length, FILL_MS };
  document.fonts.ready.then(() => { document.body.dataset.ready = "1"; });
})();
