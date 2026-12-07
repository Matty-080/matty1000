(() => {
  const D = window.DATA;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n) => n.toLocaleString("cs-CZ");
  const fmt2 = (n) => n.toLocaleString("cs-CZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const plural = (n, one, few, many) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
  const points = (n) => `${fmt(n)} ${plural(n, "bod", "body", "bodů")}`;
  const dateCz = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${d}. ${m}. ${y}`; };
  const seasonLabel = (y) => `${y}/${String((y + 1) % 100).padStart(2, "0")}`;
  const seasonOfDate = (iso) => { const [y, m] = iso.split("-").map(Number); return m < 7 ? y - 1 : y; };

  const CLUBS = Object.keys(D.clubs);
  const MONOGRAM = { hurrican: "KV", sokol: "SP", ftc: "VM", spv: "SPV", litolica: "LL" };
  const GOAL = D.goal;

  /* ---------- data ---------- */
  const all = D.rows
    .map((r, idx) => ({ ...r, idx, y: parseInt(r.season, 10), pts: r.g + r.a }))
    .filter((r) => r.counted)
    .sort((a, b) => a.y - b.y || a.idx - b.idx);

  const sum = (rows, k) => rows.reduce((t, r) => t + r[k], 0);
  const total = { pts: sum(all, "pts"), g: sum(all, "g"), a: sum(all, "a"), gp: sum(all, "gp") };
  const remaining = Math.max(0, GOAL - total.pts);

  const y0 = all[0].y;
  const y1 = all[all.length - 1].y;
  const seasons = [];
  let cum = 0;
  for (let y = y0; y <= y1; y++) {
    const rows = all.filter((r) => r.y === y);
    cum += sum(rows, "pts");
    seasons.push({ y, label: seasonLabel(y), rows, pts: sum(rows, "pts"), g: sum(rows, "g"), a: sum(rows, "a"), gp: sum(rows, "gp"), cum });
  }
  const current = seasons[seasons.length - 1];

  // jednotlivé body v pořadí, v jakém padly (v rámci sezóny nejdřív góly, pak asistence)
  const dots = [];
  all.forEach((r) => {
    for (let i = 0; i < r.g; i++) dots.push({ r, kind: "gól" });
    for (let i = 0; i < r.a; i++) dots.push({ r, kind: "asistence" });
  });

  // události v kariéře (pauza, zranění, COVID-19) z data.js
  const EVENTS = D.events || [];
  const eventOf = (se) => EVENTS.find((ev) => se.y >= parseInt(ev.from, 10) && se.y <= parseInt(ev.to, 10));
  const gapText = (se) => { const ev = eventOf(se); return ev ? `${ev.label}: ${ev.detail}` : "bez záznamu"; };
  const emptyText = () => {
    const e = seasons.filter((s) => !s.rows.length);
    if (!e.length) return "";
    const why = [...new Set(e.map((s) => { const ev = eventOf(s); return ev ? `${ev.label.toLowerCase()}, ${ev.detail}` : "bez záznamu"; }))];
    return `V sezónách ${e.map((s) => s.label).join(" a ")} jsem nehrál žádnou ligovou soutěž (${why.join("; ")}). `;
  };

  // ikony událostí, vykreslené do kroužku o poloměru 11
  const eventIcon = (type) => {
    const body = {
      pause: `<rect x="-4.6" y="-5.5" width="3.4" height="11" rx="1"/><rect x="1.2" y="-5.5" width="3.4" height="11" rx="1"/>`,
      injury: `<path d="M-2.4-6.5h4.8v4.1h4.1v4.8h-4.1v4.1h-4.8v-4.1h-4.1v-4.8h4.1z"/>`,
      covid: `<circle r="3.4"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
        const a = (k * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a);
        return `<line x1="${(c * 3.4).toFixed(2)}" y1="${(s * 3.4).toFixed(2)}" x2="${(c * 6.6).toFixed(2)}" y2="${(s * 6.6).toFixed(2)}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`;
      }).join(""),
    }[type] || "";
    return `<circle class="ev-ring" r="11"/><g fill="currentColor">${body}</g>`;
  };

  /* ---------- tooltip ---------- */
  const tip = $("#tip");
  function showTip(html, x, y) {
    tip.innerHTML = html;
    tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let left = x + 14, top = y + 14;
    if (left + w > window.innerWidth - 8) left = x - w - 14;
    if (top + h > window.innerHeight - 8) top = y - h - 14;
    tip.style.left = `${Math.max(8, left)}px`;
    tip.style.top = `${Math.max(8, top)}px`;
  }
  const hideTip = () => { tip.hidden = true; };

  /* ---------- hero ---------- */
  function renderHero() {
    $("#num").textContent = fmt(total.pts);
    $("#gap").textContent = remaining > 0 ? `Zbývá ${points(remaining)}.` : "Tisícovka je splněná.";
    $("#stats").textContent = `${fmt(total.g)} gólů a ${fmt(total.a)} asistencí v ${fmt(total.gp)} zápasech mužské kategorie od roku ${y0}.`;

    const last3 = seasons.filter((s) => s.y >= y1 - 3 && s.y < y1);
    const ppg = sum(last3, "pts") / sum(last3, "gp");
    const need = Math.ceil(remaining / ppg);
    const first = last3[0].label, last = last3[last3.length - 1].label;
    $("#pace").textContent = remaining > 0
      ? `V sezóně ${current.label} mám zatím ${points(current.pts)}. Při průměru sezón ${first} až ${last} (${fmt2(ppg)} bodu na zápas) vychází zbývající body zhruba na ${need} zápasů.`
      : "";

    $("#legend").innerHTML = CLUBS.map((k) => {
      const rows = all.filter((r) => r.club === k);
      return `<li>${badge(k)}<div><b>${esc(D.clubs[k])}</b> <span>${fmt(sum(rows, "pts"))} b.</span></div></li>`;
    }).join("");

    $("#lede-cesta").textContent =
      `Součet bodů na konci každé sezóny. Kroužky s číslem ukazují sezónu, ve které padla každá další stovka.`;
  }

  function badge(k, big) {
    return `<span class="badge c-${k}${big ? " big" : ""}" aria-hidden="true"><span>${MONOGRAM[k]}</span><img src="logos/${k}.png" alt="" onerror="if(this.dataset.svg){this.remove()}else{this.dataset.svg=1;this.src='logos/${k}.svg'}"></span>`;
  }

  /* ---------- tečky: 1000 bodů ---------- */
  let animated = false;
  function renderDots() {
    const el = $("#dots");
    const W = el.clientWidth;
    const cols = W >= 900 ? 50 : W >= 560 ? 40 : 25;
    const rowsN = Math.ceil(GOAL / cols);
    const pitch = W / cols;
    const r = pitch * 0.34;
    const H = rowsN * pitch;
    let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${fmt(total.pts)} vyplněných teček z ${fmt(GOAL)}, jedna tečka za každý bod. Podrobnosti jsou v tabulce sezón dole na stránce.">`;
    for (let i = 0; i < GOAL; i++) {
      const cx = (i % cols + 0.5) * pitch, cy = (Math.floor(i / cols) + 0.5) * pitch;
      const geo = `cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}"`;
      if (i < dots.length) {
        const delay = animated ? "" : ` style="animation-delay:${(i * 0.8).toFixed(0)}ms"`;
        s += `<circle class="dot c-${dots[i].r.club}" ${geo}${delay}/>`;
      } else {
        s += `<circle class="dot empty${i === dots.length ? " next" : ""}" ${geo}/>`;
      }
    }
    const gx = ((GOAL - 1) % cols + 0.5) * pitch, gy = (Math.floor((GOAL - 1) / cols) + 0.5) * pitch;
    s += `<circle class="goal-ring" cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="${(r + 4).toFixed(1)}"/>`;
    s += `<circle class="hl" r="${(r + 3).toFixed(1)}" cx="0" cy="0" visibility="hidden"/></svg>`;
    el.innerHTML = s;
    if (!animated) el.classList.add("anim");
    animated = true;

    const svg = el.firstChild, hl = svg.querySelector(".hl");
    const at = (e) => {
      const b = svg.getBoundingClientRect();
      const c = Math.floor(((e.clientX - b.left) / b.width) * cols);
      const rr = Math.floor((e.clientY - b.top) / pitch);
      const i = rr * cols + c;
      return c >= 0 && c < cols && rr >= 0 && i < GOAL ? i : -1;
    };
    const move = (e) => {
      const i = at(e);
      if (i < 0) return leave();
      hl.setAttribute("cx", ((i % cols + 0.5) * pitch).toFixed(1));
      hl.setAttribute("cy", ((Math.floor(i / cols) + 0.5) * pitch).toFixed(1));
      hl.setAttribute("visibility", "visible");
      if (i < dots.length) {
        const d = dots[i].r;
        showTip(`<b>${fmt(i + 1)}. bod</b> (${dots[i].kind})<br>${esc(d.team)}, ${esc(d.season)}<br><span class="dim">${esc(d.league)} (${esc(catText(d))})</span>`, e.clientX, e.clientY);
      } else {
        const missing = i + 1 - dots.length;
        showTip(`<b>${fmt(i + 1)}. bod</b><br>${i === GOAL - 1 ? "Tisící bod" : `Za ${points(missing)} od teď`}`, e.clientX, e.clientY);
      }
    };
    const leave = () => { hl.setAttribute("visibility", "hidden"); hideTip(); };
    svg.addEventListener("pointermove", move);
    svg.addEventListener("pointerdown", move);
    svg.addEventListener("pointerleave", leave);
  }

  /* ---------- průběžný součet ---------- */
  function renderLine() {
    const el = $("#line");
    const W = el.clientWidth;
    const H = Math.round(Math.max(260, Math.min(400, W * 0.38)));
    const m = { l: 48, r: W < 560 ? 46 : 62, t: 24, b: 30 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b, n = seasons.length;
    const X = (i) => m.l + (iw * i) / (n - 1);
    const Y = (v) => m.t + ih * (1 - v / GOAL);

    let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Průběžný součet bodů po sezónách, od ${fmt(seasons[0].cum)} v sezóně ${seasons[0].label} po ${fmt(total.pts)} v sezóně ${current.label}.">`;
    [0, 250, 500, 750, 1000].forEach((v) => {
      if (v === GOAL) s += `<line class="goal-line" x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/>`;
      else s += `<line class="${v === 0 ? "base-line" : "grid-line"}" x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/>`;
      s += `<text class="axis" x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
    });
    seasons.forEach((se, i) => {
      if (se.y % 5 === 0) s += `<text class="axis" x="${X(i)}" y="${H - 8}" text-anchor="middle">${se.y}</text>`;
    });
    for (let i = 1; i < n; i++) {
      s += `<line class="step${seasons[i].rows.length ? "" : " gap-seg"}" x1="${X(i - 1)}" y1="${Y(seasons[i - 1].cum)}" x2="${X(i)}" y2="${Y(seasons[i].cum)}"/>`;
    }
    seasons.forEach((se, i) => { if (se.rows.length) s += `<circle class="pt" cx="${X(i)}" cy="${Y(se.cum)}" r="4"/>`; });

    // sezóna, ve které padla další stovka
    const marks = new Map();
    for (let N = 100; N < GOAL; N += 100) {
      const i = seasons.findIndex((se) => se.cum >= N);
      if (i >= 0 && N <= total.pts) marks.set(i, [...(marks.get(i) || []), N]);
    }
    marks.forEach((ns, i) => {
      s += `<circle class="ms-ring" cx="${X(i)}" cy="${Y(seasons[i].cum)}" r="8"/>`;
      const shown = W < 560 ? ns.filter((N) => N % 200 === 0) : ns; // na úzkém displeji jen každá druhá stovka
      if (shown.length) s += `<text class="ms" x="${X(i) + 4}" y="${Y(seasons[i].cum) + 26}" text-anchor="middle">${shown.join(", ")}</text>`;
    });
    s += `<text class="end" x="${X(n - 1) + 12}" y="${Y(total.pts) + 12}">${fmt(total.pts)}</text>`;
    s += `<line class="cross" id="line-x" x1="0" x2="0" y1="${m.t}" y2="${m.t + ih}" visibility="hidden"/>`;
    s += `<rect class="hit" id="line-hit" x="${m.l - 6}" y="${m.t - 6}" width="${iw + 12}" height="${ih + 12}" style="fill:transparent"/></svg>`;
    el.innerHTML = s;

    const svg = el.firstChild, cross = svg.querySelector("#line-x");
    const move = (e) => {
      const b = svg.getBoundingClientRect();
      const i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - b.left - m.l) / iw) * (n - 1))));
      const se = seasons[i];
      cross.setAttribute("x1", X(i)); cross.setAttribute("x2", X(i));
      cross.setAttribute("visibility", "visible");
      showTip(se.rows.length
        ? `<b>Sezóna ${se.label}</b><br>Celkem ${fmt(se.cum)} bodů<br><span class="dim">v sezóně ${points(se.pts)}</span>`
        : `<b>Sezóna ${se.label}</b><br>Celkem ${fmt(se.cum)} bodů<br><span class="dim">${esc(gapText(se))}</span>`, e.clientX, e.clientY);
    };
    const leave = () => { cross.setAttribute("visibility", "hidden"); hideTip(); };
    svg.addEventListener("pointermove", move);
    svg.addEventListener("pointerdown", move);
    svg.addEventListener("pointerleave", leave);
  }

  /* ---------- sloupce (sezóny, hattricky) ---------- */
  function roundTop(x, y, w, h, r) {
    r = Math.min(r, h, w / 2);
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
  }

  function renderBars(el, items, o) {
    const W = el.clientWidth;
    const evH = o.events && o.events.length ? 44 : 0; // pás s ikonami událostí pod osou
    const H = o.h + evH;
    const m = { l: 36, r: 6, t: 22, b: 30 + evH };
    const iw = W - m.l - m.r, ih = H - m.t - m.b, n = items.length;
    const slot = iw / n, bw = Math.min(o.maxBar || 26, slot * 0.64);
    const Y = (v) => m.t + ih * (1 - v / o.ymax);
    let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(o.aria)}">`;
    for (let v = 0; v <= o.ymax; v += o.step) {
      s += `<line class="${v === 0 ? "base-line" : "grid-line"}" x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/>`;
      s += `<text class="axis" x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
    }
    const labelled = new Set(o.valueLabels || []);
    items.forEach((it, i) => {
      const x = m.l + slot * i + (slot - bw) / 2;
      let base = Y(0);
      const segs = it.segs.filter((sg) => sg.v > 0);
      segs.forEach((sg, k) => {
        const h = (sg.v / o.ymax) * ih;
        const top = k === segs.length - 1;
        const y = base - h;
        // 2px mezera mezi segmenty: spodní segment se nahoře zkrátí
        s += top
          ? `<path class="bar-${sg.cls}" d="${roundTop(x, y, bw, h, 4)}"/>`
          : `<rect class="bar-${sg.cls}" x="${x}" y="${y + 2}" width="${bw}" height="${Math.max(1, h - 2)}"/>`;
        base = y;
      });
      if (labelled.has(i)) s += `<text class="val" x="${x + bw / 2}" y="${base - 6}" text-anchor="middle">${it.total}</text>`;
      if (it.year % 5 === 0) s += `<text class="axis" x="${x + bw / 2}" y="${Y(0) + 22}" text-anchor="middle">${it.year}</text>`;
      s += `<rect class="hit" data-i="${i}" x="${m.l + slot * i}" y="${m.t}" width="${slot}" height="${ih}"/>`;
    });
    (o.events || []).forEach((ev, i) => {
      const x0 = m.l + slot * ev.a + 3, x1 = m.l + slot * (ev.b + 1) - 3, cx = (x0 + x1) / 2;
      const ly = Y(0) + 36, cy = Y(0) + 56;
      s += `<line class="ev-line" x1="${x0}" x2="${x1}" y1="${ly}" y2="${ly}"/>`;
      s += `<g class="ev-ic" transform="translate(${cx} ${cy})">${eventIcon(ev.type)}</g>`;
      const hw = Math.max(x1 - x0, 32);
      s += `<rect class="hit" data-ev="${i}" x="${cx - hw / 2}" y="${Y(0) + 28}" width="${hw}" height="${evH - 6}"/>`;
    });
    s += `</svg>`;
    el.innerHTML = s;
    el.firstChild.querySelectorAll(".hit").forEach((r) => {
      const show = (e) => showTip(r.dataset.ev !== undefined ? o.events[+r.dataset.ev].tip : items[+r.dataset.i].tip, e.clientX, e.clientY);
      r.addEventListener("pointermove", show);
      r.addEventListener("pointerdown", show);
      r.addEventListener("pointerleave", hideTip);
    });
  }

  function renderSeasons() {
    const events = EVENTS.map((ev) => ({
      ...ev,
      a: parseInt(ev.from, 10) - y0,
      b: parseInt(ev.to, 10) - y0,
      period: ev.from === ev.to ? ev.from : `${ev.from} až ${ev.to}`,
    }));
    events.forEach((ev) => { ev.tip = `<b>${esc(ev.label)}</b><br>${ev.period}<br><span class="dim">${esc(ev.detail)}</span>`; });
    const best = seasons.reduce((b, se) => (se.pts > b.pts ? se : b), seasons[0]);
    const ymax = Math.ceil(best.pts / 20) * 20;
    const items = seasons.map((se) => {
      const foot = [...new Set(se.rows.map((r) => r.footnote).filter(Boolean))].map((f) => `<span class="dim">*${f}) ${esc(D.notes[f])}</span>`);
      return {
        year: se.y, total: se.pts,
        segs: [{ v: se.g, cls: "g" }, { v: se.a, cls: "a" }],
        tip: se.rows.length
          ? `<b>Sezóna ${se.label}</b><br>${points(se.pts)} (${se.g} G + ${se.a} A) v ${se.gp} ${plural(se.gp, "zápase", "zápasech", "zápasech")}` +
            `<ul>${se.rows.map((r) => `<li>${esc(r.team)}, ${esc(r.league)}: ${r.pts}</li>`).join("")}</ul>${foot.join("<br>")}`
          : `<b>Sezóna ${se.label}</b><br>${esc(gapText(se))}`,
      };
    });
    renderBars($("#bars"), items, {
      h: Math.round(Math.max(240, Math.min(340, $("#bars").clientWidth * 0.3))),
      ymax, step: 20, aria: `Body po sezónách, nejvíc ${best.pts} v sezóně ${best.label}. Pod grafem jsou označené události: ${events.map((e) => e.label).join(", ")}.`,
      valueLabels: [seasons.indexOf(best), seasons.length - 1],
      events,
    });
    $("#ev-key").innerHTML = events.map((e) =>
      `<li><svg class="ev-ic" viewBox="-13 -13 26 26" width="26" height="26" aria-hidden="true">${eventIcon(e.type)}</svg>` +
      `<span><b>${esc(e.label)}</b>, ${e.period}: ${esc(e.detail)}</span></li>`).join("");
    $("#lede-sezony").textContent =
      `Góly a asistence ve všech mužských soutěžích dané sezóny. Nejlepší byla ${best.label} s ${points(best.pts)}. ` +
      `Sezóna ${current.label} právě běží.`;
  }

  /* ---------- časová osa kariéry ---------- */
  function renderTimeline() {
    const el = $("#timeline");
    const ys = seasons.map((s) => s.y);
    el.style.setProperty("--n", ys.length);
    let h = `<div></div>` + ys.map((y) => `<div class="tl-year">${y % 5 === 0 ? y : ""}</div>`).join("");
    CLUBS.forEach((k) => {
      const rowsK = all.filter((r) => r.club === k);
      h += `<div class="tl-label">${badge(k)}<span class="tl-name">${esc(D.clubs[k])}</span></div>`;
      ys.forEach((y) => {
        const rs = rowsK.filter((r) => r.y === y);
        if (!rs.length) { h += `<div class="tl-cell"></div>`; return; }
        const prev = rowsK.some((r) => r.y === y - 1), next = rowsK.some((r) => r.y === y + 1);
        h += `<div class="tl-cell"><div class="tl-seg c-${k}${prev ? "" : " first"}${next ? "" : " last"}" data-club="${k}" data-y="${y}">${sum(rs, "pts")}</div></div>`;
      });
    });
    el.innerHTML = h;

    const multi = seasons.filter((se) => new Set(se.rows.map((r) => r.club)).size > 1);
    const now = [...new Set(current.rows.map((r) => D.clubs[r.club]))];
    $("#lede-kariera").textContent =
      `Jeden řádek je jeden klub, políčko je sezóna a číslo v něm body. Když hraju za víc klubů najednou, políčka se pod sebou překrývají. ` +
      `Stalo se to v ${multi.length} ${plural(multi.length, "sezóně", "sezónách", "sezónách")}` +
      (now.length > 1 ? `, letos jsou to ${now.join(" a ")}.` : ".");

    const onSeg = (e) => {
      const seg = e.target.closest(".tl-seg");
      if (!seg) return hideTip();
      const k = seg.dataset.club, y = +seg.dataset.y;
      const se = seasons.find((s) => s.y === y);
      const rs = se.rows.filter((r) => r.club === k);
      const others = [...new Set(se.rows.filter((r) => r.club !== k).map((r) => D.clubs[r.club]))];
      const foot = [...new Set(rs.map((r) => r.footnote).filter(Boolean))].map((f) => `<span class="dim">*${f}) ${esc(D.notes[f])}</span>`);
      showTip(
        `<b>${esc(D.clubs[k])}, ${se.label}</b><br>${points(sum(rs, "pts"))} v ${sum(rs, "gp")} ${plural(sum(rs, "gp"), "zápase", "zápasech", "zápasech")}` +
        `<ul>${rs.map((r) => `<li>${esc(r.league)}: ${r.pts}</li>`).join("")}</ul>` +
        (others.length ? `<span class="dim">Souběžně: ${esc(others.join(", "))}</span><br>` : "") + foot.join("<br>"),
        e.clientX, e.clientY);
    };
    el.addEventListener("pointermove", onSeg);
    el.addEventListener("pointerdown", onSeg);
    el.addEventListener("pointerleave", hideTip);
    const wrap = $("#tl-wrap");
    wrap.scrollLeft = wrap.scrollWidth; // na úzkém displeji začni u aktuálních sezón
  }

  /* ---------- týmy ---------- */
  function spells(rows) {
    const ys = [...new Set(rows.map((r) => r.y))].sort((a, b) => a - b);
    const out = [[ys[0], ys[0]]];
    ys.slice(1).forEach((y) => (y - out[out.length - 1][1] > 2 ? out.push([y, y]) : (out[out.length - 1][1] = y)));
    return out.map(([a, b]) => (a === b ? seasonLabel(a) : `${seasonLabel(a)} až ${seasonLabel(b)}`)).join(", ");
  }

  /* ---------- kategorie a úrovně soutěží ---------- */
  const catText = (r) => (r.level ? `${r.category}, ${r.level}` : r.category);
  // body po úrovních soutěže (v pořadí od nejvyšší), jen pokud má kategorie úroveň
  const levelText = (rows) => (D.levels || [])
    .map((l) => [l, rows.filter((r) => r.level === l)])
    .filter(([, rs]) => rs.length)
    .map(([l, rs], _, all) => (all.length > 1 ? `${esc(l)} ${fmt(rs.reduce((t, r) => t + r.g + r.a, 0))}` : `Celé v soutěži ${esc(l)}`))
    .join(" · ");
  function renderCategories() {
    const tile = (big, unit, text) => `<div><dt>${big}<small>${unit}</small></dt><dd>${text}</dd></div>`;
    const games = (n) => `${fmt(n)} ${plural(n, "zápas", "zápasy", "zápasů")}`;
    $("#cats").innerHTML = (D.categories || []).map((c) => {
      const rows = D.rows.filter((r) => r.category === c);
      if (!rows.length) return "";
      const inn = rows.filter((r) => r.counted), out = rows.filter((r) => !r.counted);
      const p = (rs) => rs.reduce((t, r) => t + r.g + r.a, 0);
      const g = sum(inn, "g"), a = sum(inn, "a"), gp = sum(inn, "gp");
      if (!inn.length) return tile(fmt(p(out)), `${plural(p(out), "bod", "body", "bodů")} · ${c}`, `${games(sum(out, "gp"))}${levelText(out) ? ` (${levelText(out).replace("Celé v soutěži ", "")})` : ""}, do tisícovky se nepočítají.`);
      const share = ((p(inn) / total.pts) * 100).toLocaleString("cs-CZ", { maximumFractionDigits: 1 });
      const lv = levelText(inn);
      const extra = (lv ? `<br>${lv}.` : "") + (out.length ? ` Dalších ${points(p(out))} (${out.map((r) => esc(r.league)).join(", ")}) se nepočítá.` : "");
      return tile(fmt(p(inn)), `${plural(p(inn), "bod", "body", "bodů")} · ${c}`, `${g} G + ${a} A v ${fmt(gp)} ${plural(gp, "zápase", "zápasech", "zápasech")}, ${share} % tisícovky.${extra}`);
    }).join("");
  }

  function renderClubs() {
    const data = CLUBS.map((k) => {
      const rows = all.filter((r) => r.club === k);
      return { k, rows, pts: sum(rows, "pts"), g: sum(rows, "g"), a: sum(rows, "a"), gp: sum(rows, "gp") };
    });
    const max = Math.max(...data.map((d) => d.pts));
    $("#clubs").innerHTML = data.map((d) => `
      <li class="club c-${d.k}">
        ${badge(d.k, true)}
        <div>
          <h3>${esc(D.clubs[d.k])}</h3>
          <p class="spell">${spells(d.rows)}</p>
          <div class="meter" role="img" aria-label="${d.pts} z ${max} bodů nejlepšího týmu"><i style="width:${((d.pts / max) * 100).toFixed(1)}%"></i></div>
        </div>
        <div class="figs"><b>${fmt(d.pts)}</b><span>${d.g} G + ${d.a} A, ${fmt(d.gp)} zápasů, ${fmt2(d.pts / d.gp)} bodu na zápas</span></div>
      </li>`).join("");
  }

  /* ---------- rekordy a hattricky ---------- */
  const games = (() => {
    const map = new Map();
    [...Object.values(D.bigGames).flat(), ...D.hattricks].forEach((g) => {
      const key = g.url || `${g.date}|${g.opponent}`;
      if (!map.has(key)) map.set(key, g);
    });
    return [...map.values()];
  })();

  function renderRecords() {
    const maxPts = Math.max(...games.map((g) => g.g + g.a));
    const maxG = Math.max(...games.map((g) => g.g));
    const maxA = Math.max(...games.map((g) => g.a));
    const best = games.filter((g) => g.g + g.a === maxPts).sort((a, b) => b.date.localeCompare(a.date))[0];
    const gGames = games.filter((g) => g.g === maxG).sort((a, b) => b.date.localeCompare(a.date));
    const aGame = games.filter((g) => g.a === maxA).sort((a, b) => b.date.localeCompare(a.date))[0];
    const hats = [...D.hattricks].sort((a, b) => a.date.localeCompare(b.date));
    const link = (g, t) => (g.url ? `<a href="${esc(g.url)}" target="_blank" rel="noopener">${t}</a>` : t);
    const tile = (big, unit, text) => `<div><dt>${big}${unit ? `<small>${unit}</small>` : ""}</dt><dd>${text}</dd></div>`;
    const pim = D.records;

    $("#records").innerHTML = [
      tile(maxPts, plural(maxPts, "bod", "body", "bodů") + " v zápase", `${best.g} ${plural(best.g, "gól", "góly", "gólů")} a ${best.a} ${plural(best.a, "asistence", "asistence", "asistencí")}, ${link(best, `${esc(best.opponent)}, ${dateCz(best.date)}`)}.`),
      tile(maxG, plural(maxG, "gól", "góly", "gólů") + " v zápase", `${gGames.length}×, naposledy ${link(gGames[0], `${esc(gGames[0].opponent)}, ${dateCz(gGames[0].date)}`)}.`),
      tile(maxA, plural(maxA, "asistence", "asistence", "asistencí") + " v zápase", `${link(aGame, `${esc(aGame.opponent)}, ${dateCz(aGame.date)}`)}.`),
      tile(hats.length, "hattricků", `Poprvé ${link(hats[0], `proti ${esc(hats[0].opponent)}, ${dateCz(hats[0].date)}`)}, naposledy ${link(hats[hats.length - 1], `${esc(hats[hats.length - 1].opponent)}, ${dateCz(hats[hats.length - 1].date)}`)}.`),
      tile(fmt(total.gp), "zápasů", pim.match500 ? `<a href="${esc(pim.match500)}" target="_blank" rel="noopener">Zápis z 500. zápasu</a> v mužské kategorii.` : "v mužské kategorii."),
      tile(pim.penaltyMinutesTotal, "trestných minut", `za celou kariéru. Nejvíc v zápase ${pim.maxPenaltyMinutes.value}, ${esc(pim.maxPenaltyMinutes.text.replace(/[()]/g, ""))}.`),
    ].join("");

    $("#latest").innerHTML = (D.latest || []).map((m) => {
      const p = m.g + m.a;
      const what = `${m.g} G + ${m.a} A, ${link(m, `${esc(m.opponent)} ${esc(m.score)}`)}, ${dateCz(m.date)}`;
      return tile(p, plural(p, "bod", "body", "bodů"), `${what}${m.note ? `. ${esc(m.note.charAt(0).toUpperCase() + m.note.slice(1))}.` : "."}`);
    }).join("");

    // hattricky po sezónách
    const hy = hats.map((h) => seasonOfDate(h.date));
    const from = Math.min(...hy);
    const items = [];
    for (let y = from; y <= y1; y++) {
      const c = hy.filter((v) => v === y).length;
      items.push({ year: y, total: c, segs: [{ v: c, cls: "n" }], tip: `<b>Sezóna ${seasonLabel(y)}</b><br>${c} ${plural(c, "hattrick", "hattricky", "hattricků")}` });
    }
    const top = Math.max(...items.map((i) => i.total));
    renderBars($("#hat"), items, {
      h: 220, ymax: Math.max(4, top + (top % 2)), step: 2, maxBar: 30,
      aria: `Hattricky po sezónách, nejvíc ${top} za sezónu.`,
      valueLabels: items.map((it, i) => (it.total === top ? i : -1)).filter((i) => i >= 0),
    });

    // tabulky
    const row = (g) => `<tr><td>${dateCz(g.date)}</td><td>${esc(g.opponent)}</td><td class="n">${g.g}+${g.a}</td><td class="n">${g.g + g.a}</td><td>${g.url ? `<a href="${esc(g.url)}" target="_blank" rel="noopener">zápis</a>` : ""}</td></tr>`;
    const head = `<thead><tr><th>Datum</th><th>Soupeř</th><th class="n">G+A</th><th class="n">Body</th><th>Odkaz</th></tr></thead>`;
    const big = games.filter((g) => g.g + g.a >= 6).sort((a, b) => b.g + b.a - (a.g + a.a) || b.date.localeCompare(a.date));
    $("#t-big").innerHTML = `${head}<tbody>${big.map(row).join("")}</tbody>`;
    $("#t-hat").innerHTML = `${head}<tbody>${[...hats].reverse().map(row).join("")}</tbody>`;
    document.querySelectorAll(".more summary")[0].textContent = `Všechny zápasy se 6 a více body (${big.length})`;
    document.querySelectorAll(".more summary")[1].textContent = `Všechny hattricky (${hats.length})`;
  }

  /* ---------- poznámky a tabulka sezón ---------- */
  function renderNotes() {
    const juniors = D.rows.filter((r) => !r.counted);
    const jp = sum(juniors.map((r) => ({ p: r.g + r.a })), "p");
    $("#method").textContent =
      `Do tisícovky se počítají všechny starty v mužské kategorii: ligy, přebory, poháry i Liga veteránů. ` +
      `Body z juniorských soutěží a ze Slovak Florball Cupu (${jp}) se nepočítají. ${emptyText()}` +
      `Součty jsem přepočítal z jednotlivých sezón, ne z ručních souhrnů.`;
    $("#notes").innerHTML = Object.entries(D.notes).map(([k, t]) => `<li><b>*${k})</b> ${esc(t)}</li>`).join("");

    const rows = [...D.rows].map((r, idx) => ({ ...r, idx, y: parseInt(r.season, 10) })).sort((a, b) => a.y - b.y || a.idx - b.idx);
    $("#t-seasons").innerHTML =
      `<thead><tr><th>Sezóna</th><th>Tým</th><th>Soutěž</th><th>Kategorie</th><th>Umístění</th><th class="n">Zápasy</th><th class="n">G</th><th class="n">A</th><th class="n">Body</th></tr></thead><tbody>` +
      rows.map((r) => `<tr class="${r.counted ? "" : "muted"}"><td>${esc(r.season)}</td><td>${esc(r.team)}</td><td>${esc(r.league)}${r.counted ? "" : " (nepočítá se)"}</td><td>${esc(catText(r))}</td><td>${esc(r.result)}</td><td class="n">${r.gp}</td><td class="n">${r.g}</td><td class="n">${r.a}</td><td class="n">${r.g + r.a}${r.footnote ? `<sup>*${r.footnote}</sup>` : ""}</td></tr>`).join("") +
      `</tbody><tfoot><tr><td colspan="5">Celkem v mužích</td><td class="n">${fmt(total.gp)}</td><td class="n">${fmt(total.g)}</td><td class="n">${fmt(total.a)}</td><td class="n">${fmt(total.pts)}</td></tr></tfoot>`;

    $("#foot").textContent = `Data z vlastní evidence od roku ${y0}, stav k ${dateCz(D.generated)}.`;
  }

  /* ---------- start ---------- */
  function renderCharts() {
    hideTip();
    renderDots();
    renderLine();
    renderSeasons();
    renderRecords();
  }

  renderHero();
  renderTimeline();
  renderClubs();
  renderCategories();
  renderNotes();
  renderCharts();

  let lastW = window.innerWidth, timer;
  window.addEventListener("resize", () => {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(timer);
    timer = setTimeout(renderCharts, 120);
  });
})();
