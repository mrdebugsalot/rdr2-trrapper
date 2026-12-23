(function () {
  "use strict";
  const { SIZES, ANIMALS, LEGENDS, FEATHERS, FEATHER_GROUPS, ITEMS, OUTFITS, MATERIALS } = window.RDR;
  const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
  const OUTFIT_ITEMS = new Set(OUTFITS.flatMap(o => o.items));
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

  // ---------------- state ----------------
  const KEY = "rdr2-trapper-ledger-v1";
  const blank = () => ({ inv: {}, crafted: {}, log: [], settings: { extras: false, quick: false, hideNA: false }, last: null });
  let S = blank();
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(blank(), JSON.parse(raw)); S.settings = Object.assign(blank().settings, S.settings); } catch (e) {}
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  // every user-driven change stamps S.updated and tells the cloud layer (cloud.js) to sync
  const save = () => { S.updated = Date.now(); persist(); window.dispatchEvent(new Event("ledger:changed")); };
  const hasData = d => !!d && (Object.keys(d.inv || {}).length > 0 || Object.keys(d.crafted || {}).length > 0 || (d.log || []).length > 0);
  // bridge used by cloud.js; replacing state from the cloud never re-triggers a cloud write
  window.LedgerStore = {
    get: () => S,
    hasData: () => hasData(S),
    replace(d) { S = Object.assign(blank(), d); S.settings = Object.assign(blank().settings, S.settings); persist(); render(); },
    clear() { S = blank(); persist(); render(); }
  };

  const isLegend = m => MATERIALS[m] && MATERIALS[m].kind === "legendary";
  const have = m => S.inv[m] || 0;

  function tracked(item) { return OUTFIT_ITEMS.has(item.id) || S.settings.extras; }

  // total needed (for uncrafted tracked items) & remaining after stash
  function needs() {
    const total = {}, users = {};
    for (const it of ITEMS) {
      if (!tracked(it)) continue;
      for (const { m, q } of it.mats) {
        (users[m] = users[m] || []).push(it);
        if (S.crafted[it.id]) continue;
        total[m] = isLegend(m) ? 1 : (total[m] || 0) + q;
      }
    }
    const left = {};
    for (const m in total) left[m] = Math.max(0, total[m] - (isLegend(m) ? Math.min(1, have(m)) : have(m)));
    return { total, left, users };
  }

  function canCraft(it) { return it.mats.every(({ m, q }) => isLegend(m) ? have(m) > 0 : have(m) >= q); }

  function adjust(m, d, logIt = true) {
    const before = have(m);
    let after = Math.max(0, before + d);
    if (isLegend(m)) after = Math.min(1, after);
    if (after === before) return 0;
    S.inv[m] = after;
    const real = after - before;
    if (logIt) { S.log.unshift({ t: Date.now(), m, d: real }); S.log = S.log.slice(0, 300); if (real > 0) S.last = m; }
    save();
    return real;
  }

  // ---------------- gear helpers ----------------
  function gearFor(mat) {
    const a = MATERIALS[mat];
    if (!a) return SIZES.medium;
    if (a.kind === "feather") return { ...SIZES.feather, best: a.small ? "Bow + Small Game Arrows" : "Varmint Rifle (.22)" };
    return SIZES[a.size];
  }
  const shortName = m => { const a = MATERIALS[m]; return a.kind === "legendary" ? "Leg. " + a.name : a.name; };

  // ---------------- icons ----------------
  // Original vector art lives in the inline sprite in index.html (see tools/build-icons.mjs).
  // To use real art for an id, add images/<id>.webp (96x96) and list the id here: it fades in over the vector.
  const REAL_IMAGES = new Set([]);
  const photo = id => REAL_IMAGES.has(id) ? `<img src="images/${id}.webp" alt="" width="96" height="96" loading="lazy" decoding="async">` : "";
  const icoBox = (tint, sym, id, extra = "") => `<span class="ico t-${tint}${extra}" aria-hidden="true"><svg><use href="#${sym}"/></svg>${photo(id)}</span>`;
  const matIcon = m => icoBox(m, "m-" + m, m, isLegend(m) ? " leg" : "");
  const itemIcon = it => icoBox(it.mats[0].m, "s-" + it.slot.toLowerCase(), it.id, it.mats.some(x => isLegend(x.m)) ? " leg" : "");
  function heroMat(o) {
    const mats = o.items.flatMap(i => ITEM[i].mats.map(x => x.m));
    const leg = mats.find(isLegend); if (leg) return leg;
    const c = {}; mats.forEach(m => (c[m] = (c[m] || 0) + 1));
    return Object.keys(c).sort((a, b) => c[b] - c[a])[0];
  }
  const outfitIcon = o => { const m = heroMat(o); return icoBox(m, "m-" + m, o.id, o.legendary ? " leg" : ""); };
  // fade real images in once decoded (load doesn't bubble, so capture it)
  document.addEventListener("load", e => { if (e.target.tagName === "IMG" && e.target.parentNode.classList.contains("ico")) e.target.classList.add("ok"); }, true);

  // ---------------- render: summary ----------------
  function renderSummary() {
    const done = OUTFITS.filter(o => o.items.every(i => S.crafted[i])).length;
    const crafted = [...OUTFIT_ITEMS].filter(i => S.crafted[i]).length;
    $("#summary").textContent = `${done}/16 outfits · ${crafted}/${OUTFIT_ITEMS.size} pieces`;
    $("#meter span").style.width = (crafted / OUTFIT_ITEMS.size * 100).toFixed(1) + "%";
  }

  // ---------------- render: log view ----------------
  function topNeeded(n) {
    const { left, total } = needs();
    const all = Object.keys(left).filter(m => left[m] > 0 && !(S.settings.hideNA && MATERIALS[m].na));
    const w = m => (isLegend(m) ? 0.5 : left[m]) + (MATERIALS[m].kind === "feather" ? -0.25 : 0);
    return all.sort((a, b) => w(b) - w(a)).slice(0, n).map(m => ({ m, left: left[m], total: total[m] }));
  }

  function renderLog() {
    const top = topNeeded(8);
    const fmt = t => { const d = (Date.now() - t) / 1000; return d < 60 ? "now" : d < 3600 ? Math.floor(d / 60) + "m" : d < 86400 ? Math.floor(d / 3600) + "h" : Math.floor(d / 86400) + "d"; };
    $("#view-log").innerHTML = `
      ${S.log.length ? "" : '<p class="note">Write a new entry to log a pelt. Hold the button for the quick wheel.</p>'}
      <div class="section-h"><h2>To hunt, most wanted first</h2></div>
      <div class="need-list">${top.length ? top.map(({ m, left, total }) => `
        <button class="need" data-add="${m}">
          ${matIcon(m)}
          <span class="nm">${esc(shortName(m))} <span class="badge sz-${MATERIALS[m].size}">${SIZES[MATERIALS[m].size].short}</span>${MATERIALS[m].na ? ' <span class="na">EPILOGUE</span>' : ""}</span>
          <span class="gear">${esc(gearFor(m).best)}</span>
          <span class="ct">${isLegend(m) ? "★" : left + " left"}</span>
        </button>`).join("") : `<div class="card">Everything needed is in your stash. Go craft at the Trapper!</div>`}
      </div>
      <div class="section-h"><h2>Recent</h2><small>${S.log.length} entries</small></div>
      <ul class="log-list">${S.log.slice(0, 25).map(e => `
        <li><span><span class="${e.d > 0 ? "delta-pos" : "delta-neg"}">${e.d > 0 ? "+" + e.d : e.d}</span> ${esc(MATERIALS[e.m] ? MATERIALS[e.m].pelt : e.m)}</span><span>${fmt(e.t)}</span></li>`).join("") || '<li class="muted"><span>Nothing logged yet.</span></li>'}
      </ul>`;
  }

  // ---------------- render: outfits ----------------
  const openOutfits = new Set();
  function renderOutfits() {
    const order = [...OUTFITS].sort((a, b) => prog(b) - prog(a));
    function prog(o) { return o.items.filter(i => S.crafted[i]).length / o.items.length; }
    const itemHtml = it => {
      const crafted = !!S.crafted[it.id];
      const ok = canCraft(it);
      return `<div class="item"><div class="row">${itemIcon(it)}<div class="grow"><div class="slot">${it.slot} · $${it.price}</div><div class="nm">${esc(it.name)}</div></div>
        ${crafted ? `<button class="btn crafted" data-uncraft="${it.id}">Crafted ✓</button>`
          : `<button class="btn ${ok ? "primary" : ""}" data-craft="${it.id}" ${ok ? "" : "disabled"}>Craft</button>`}</div>
        <div class="mats">${it.mats.map(({ m, q }) => {
          const h = have(m), got = isLegend(m) ? h > 0 : h >= q;
          return `<span class="mat ${crafted ? "" : got ? "have" : "miss"}">${esc(MATERIALS[m].pelt)}${isLegend(m) ? "" : ` ${Math.min(h, q)}/${q}`}</span>`;
        }).join("")}</div></div>`;
    };
    let html = `<div class="section-h"><h2>Trapper outfits</h2><small>Saint Denis · Riggs Station · Tumbleweed</small></div>`;
    html += order.map(o => {
      const n = o.items.filter(i => S.crafted[i]).length, p = n / o.items.length;
      return `<details class="card outfit ${p === 1 ? "done" : ""}" data-o="${o.id}" ${openOutfits.has(o.id) ? "open" : ""}>
        <summary>${outfitIcon(o)}<h3>${esc(o.name)}</h3><span class="pct">${n}/${o.items.length}</span>
        <span class="muted" style="grid-column:1/-1;font-size:12px">${o.legendary ? "Legendary set" : "Perfect pelts"}${o.items.some(i => ITEM[i].mats.some(x => MATERIALS[x.m].na)) ? ' · <span class="na">needs New Austin</span>' : ""}</span>
        <div class="bar"><i style="width:${p * 100}%"></i></div></summary>
        ${o.items.map(i => itemHtml(ITEM[i])).join("")}</details>`;
    }).join("");
    if (S.settings.extras) {
      const extras = ITEMS.filter(i => !OUTFIT_ITEMS.has(i.id));
      html += `<div class="section-h"><h2>Extras</h2><small>${extras.filter(i => S.crafted[i.id]).length}/${extras.length}</small></div>
        <details class="card outfit" data-o="extras" ${openOutfits.has("extras") ? "open" : ""}><summary><h3>Saddles, accessories &amp; loose pieces</h3></summary>${extras.map(itemHtml).join("")}</details>`;
    }
    $("#view-outfits").innerHTML = html;
  }

  // ---------------- render: hunt guide ----------------
  const huntUI = { q: "", needed: true, size: "all", plan: false };
  function renderHunt() {
    const { left, total, users } = needs();
    const all = [...ANIMALS, ...LEGENDS, ...FEATHERS];
    const sizes = ["all", "small", "moderate", "medium", "large", "massive", "legendary", "feather"];
    let list = all.filter(a => (users[a.id] || []).length);
    if (huntUI.needed) list = list.filter(a => left[a.id] > 0);
    if (huntUI.size !== "all") list = list.filter(a => a.size === huntUI.size);
    if (S.settings.hideNA) list = list.filter(a => !a.na);
    if (huntUI.q) { const q = huntUI.q.toLowerCase(); list = list.filter(a => (a.name + " " + a.pelt + " " + a.loc).toLowerCase().includes(q)); }

    let body;
    if (huntUI.plan) {
      const groups = {};
      list.forEach(a => { const g = gearFor(a.id).best; (groups[g] = groups[g] || []).push(a); });
      body = Object.entries(groups).map(([g, as]) => `<div class="card plan"><h3>◎ ${esc(g)}</h3><ul>${as.map(a => `<li>${esc(shortName(a.id))}${left[a.id] && !isLegend(a.id) ? ` × ${left[a.id]}` : ""} <span class="muted">— ${esc(a.loc)}</span></li>`).join("")}</ul></div>`).join("") || `<div class="card muted">Nothing left to hunt with these filters.</div>`;
    } else {
      body = list.map(a => {
        const g = gearFor(a.id);
        const us = (users[a.id] || []).filter(i => !S.crafted[i.id]);
        return `<div class="card animal" id="a-${a.id}"><div class="row">${matIcon(a.id)}<h3 class="grow">${esc(a.kind === "legendary" ? "Legendary " + a.name : a.name)}</h3>
          <span class="badge sz-${a.size}">${SIZES[a.size].label}</span></div>
          <div class="muted" style="font-size:13px">${esc(a.pelt)} · ${isLegend(a.id) ? (have(a.id) ? "✓ in stash" : "not yet") : `have ${have(a.id)}, need ${left[a.id] || 0} more${total[a.id] ? ` (of ${total[a.id]})` : ""}`}${a.na ? ' · <span class="na">NEW AUSTIN</span>' : ""}</div>
          <div class="best">${esc(g.best)}</div>
          <dl>${g.alt.length ? `<dt>Also OK</dt><dd>${esc(g.alt.join(", "))}</dd>` : ""}
            ${g.avoid.length ? `<dt>Avoid</dt><dd>${esc(g.avoid.join(", "))}</dd>` : ""}
            <dt>Where</dt><dd>${esc(a.loc)}</dd>
            ${a.notes ? `<dt>Notes</dt><dd>${esc(a.notes)}</dd>` : ""}
            <dt>Tip</dt><dd>${esc(g.tip)}</dd></dl>
          ${us.length ? `<div class="uses">For: ${us.map(i => esc(i.name)).join(" · ")}</div>` : ""}</div>`;
      }).join("") || `<div class="card muted">Nothing left to hunt with these filters. 🎉</div>`;
    }

    $("#view-hunt").innerHTML = `
      <input class="search" type="search" placeholder="Search animal, pelt, place…" value="${esc(huntUI.q)}" id="huntQ">
      <div class="toolbar">
        <button class="chip ${huntUI.needed ? "on" : ""}" data-h="needed">Still needed</button>
        <button class="chip ${huntUI.plan ? "on" : ""}" data-h="plan">Plan by weapon</button>
      </div>
      <div class="toolbar">${sizes.map(s => `<button class="chip ${huntUI.size === s ? "on" : ""}" data-size="${s}">${s === "all" ? "All" : SIZES[s].label}</button>`).join("")}</div>
      ${body}`;
  }

  // ---------------- render: stash & settings ----------------
  function renderStash() {
    const { left, users } = needs();
    const row = a => `<div class="stash-row"><span class="n row">${matIcon(a.id)}<span>${esc(a.kind === "legendary" ? "Legendary " + a.name : a.pelt.replace("Perfect ", ""))} ${left[a.id] ? `<small>· need ${isLegend(a.id) ? "it" : left[a.id]}</small>` : ""}</span></span>
      <button data-inc="${a.id}" data-d="-1" aria-label="minus">−</button><span class="v">${isLegend(a.id) ? (have(a.id) ? "✓" : "—") : have(a.id)}</span><button data-inc="${a.id}" data-d="1" aria-label="plus">+</button></div>`;
    const grp = (title, arr) => { const f = arr.filter(a => users[a.id]); return f.length ? `<div class="section-h"><h2>${title}</h2></div><div class="stash-grid">${f.map(row).join("")}</div>` : ""; };
    $("#view-stash").innerHTML = `
      <div class="card" style="margin-top:12px">
        <label class="setting"><span>Quick log<small>Releasing on an animal logs +1 straight away (skip the quantity ring)</small></span><input type="checkbox" class="toggle" data-set="quick" ${S.settings.quick ? "checked" : ""}></label>
        <label class="setting"><span>Track extras<small>Include saddles, feather accessories &amp; loose pieces in needs</small></span><input type="checkbox" class="toggle" data-set="extras" ${S.settings.extras ? "checked" : ""}></label>
        <label class="setting"><span>Hide New Austin<small>Pre-Epilogue: hide armadillo, gila, javelina, desert legendaries</small></span><input type="checkbox" class="toggle" data-set="hideNA" ${S.settings.hideNA ? "checked" : ""}></label>
      </div>
      <p class="muted" style="font-size:13px">Your stash = perfect pelts you're holding or have stored with the Trapper. Crafting deducts them; legendary pelts unlock every item that uses them and aren't consumed.</p>
      ${grp("Legendary", LEGENDS)}${grp("Pelts &amp; hides", ANIMALS)}${grp("Feathers", FEATHERS)}
      <div class="section-h"><h2>Data</h2></div>
      <div class="row" style="flex-wrap:wrap">
        <button class="btn" id="exp">Export backup</button>
        <label class="btn">Import<input type="file" accept="application/json" id="imp" hidden></label>
        <button class="btn" id="reset" style="margin-left:auto;color:#f0b6a8">Reset all</button>
      </div>
      <p class="muted" style="font-size:12px;margin-top:24px">Data compiled from community guides (rdr2.org, schwobygames, PowerPyx, Fandom, GosuNoob, Shacknews). Story Mode only. Fan-made, not affiliated with Rockstar Games.</p>`;
  }

  // ---------------- account (Firebase, see cloud.js) ----------------
  let acctMode = "in";
  function accountCard() {
    const A = window.LedgerAuth || { status: "loading" };
    const head = '<div class="section-h"><h2>Account</h2></div>';
    if (A.status === "off") return `${head}<div class="card"><p class="muted" style="margin:0;font-size:13px">Sign-in is not set up. Add your Firebase keys to <code>firebase-config.js</code> to sync progress across devices.</p></div>`;
    if (A.status === "loading") return `${head}<div class="card"><p class="muted" style="margin:0;font-size:13px">Checking sign-in…</p></div>`;
    if (A.status === "unavailable") return `${head}<div class="card"><p class="muted" style="margin:0;font-size:13px">Sign-in needs a connection. Your progress is still saved on this device.</p></div>`;
    if (A.user) {
      const u = A.user, name = u.displayName || u.email || "Trapper";
      return `${head}<div class="card">
        <div class="row">
          ${u.photoURL ? `<img class="avatar" src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">` : `<span class="avatar ph">${esc(name[0].toUpperCase())}</span>`}
          <div style="min-width:0"><b>${esc(name)}</b><div class="muted" style="font-size:12px;overflow:hidden;text-overflow:ellipsis">${esc(u.email || "")} · ${esc(A.sync || "")}</div></div>
          <button class="btn" data-acct="out" style="margin-left:auto">Sign out</button>
        </div>
        <form class="row" data-acct-form="name" style="margin-top:10px">
          <input class="field" name="name" maxlength="40" placeholder="Display name" value="${esc(u.displayName || "")}" autocomplete="nickname">
          <button class="btn" type="submit">Save</button>
        </form>
      </div>`;
    }
    const up = acctMode === "up";
    return `${head}<div class="card">
      <div class="seg"><button data-acct-mode="in" class="${up ? "" : "on"}">Sign in</button><button data-acct-mode="up" class="${up ? "on" : ""}">Sign up</button></div>
      <p class="muted" style="margin:10px 0;font-size:13px">${up ? "Create an account to keep your ledger synced across devices." : "Sign in to load your synced ledger."}</p>
      <button class="btn primary" data-acct="google" style="width:100%">${up ? "Sign up" : "Continue"} with Google</button>
      <form data-acct-form="email" data-mode="${up ? "up" : "in"}" style="margin-top:12px;display:grid;gap:8px">
        ${up ? '<input class="field" name="name" maxlength="40" placeholder="Display name (optional)" autocomplete="nickname">' : ""}
        <input class="field" type="email" name="email" placeholder="Email" autocomplete="email" required>
        <input class="field" type="password" name="password" placeholder="Password (6+ characters)" autocomplete="${up ? "new-password" : "current-password"}" minlength="6" required>
        <div class="row"><button class="btn primary" type="submit">${up ? "Create account" : "Sign in"}</button>${up ? "" : '<button class="btn" type="button" data-acct="reset" style="margin-left:auto">Forgot password?</button>'}</div>
      </form>
      ${A.error ? `<p style="color:#f0b6a8;font-size:13px;margin:10px 0 0">${esc(A.error)}</p>` : ""}
    </div>`;
  }
  // ---------------- sheet (account + confirm) & header chip ----------------
  const sheet = { el: $("#sheet"), body: $("#sheetBody"), kind: null };
  function openSheet(kind, html) { sheet.kind = kind; sheet.body.innerHTML = html; sheet.el.hidden = false; }
  function closeSheet() { sheet.el.hidden = true; sheet.kind = null; sheet.body.innerHTML = ""; }
  sheet.el.addEventListener("click", e => { if (e.target.closest("[data-sheet-close]")) closeSheet(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !sheet.el.hidden) closeSheet(); });
  function confirmSheet(title, sub, okLabel, fn) {
    openSheet("confirm", `<h2>${title}</h2><p class="muted" style="margin:0">${sub}</p>
      <div class="sheet-actions"><button class="btn" data-sheet-close>Cancel</button><button class="btn primary" id="sheetOk">${okLabel}</button></div>`);
    $("#sheetOk").onclick = () => { closeSheet(); fn(); };
  }
  // ---------------- new entry sheet ----------------
  const entry = { tab: "needed", q: "", m: null, n: 1 };
  const ENTRY_TABS = [["needed", "Wanted"], ["small", "Small"], ["moderate", "Moderate"], ["medium", "Medium"], ["large", "Large"], ["massive", "Huge"], ["legendary", "Legendary"], ["feather", "Birds"]];
  function entryList() {
    const all = [...ANIMALS, ...LEGENDS, ...FEATHERS];
    let list = entry.q ? all.filter(a => (a.name + " " + a.pelt).toLowerCase().includes(entry.q.toLowerCase()))
      : entry.tab === "needed" ? topNeeded(12).map(x => MATERIALS[x.m]) : all.filter(a => a.size === entry.tab);
    return S.settings.hideNA ? list.filter(a => !a.na) : list;
  }
  function renderEntry() {
    const { left } = needs();
    $("#entryTabs").innerHTML = ENTRY_TABS.map(([k, t]) => `<button class="chip ${!entry.q && entry.tab === k ? "on" : ""}" data-etab="${k}" aria-pressed="${!entry.q && entry.tab === k}">${t}</button>`).join("");
    $("#entryGrid").innerHTML = entryList().map(a => `<button class="pick ${entry.m === a.id ? "on" : ""}" data-epick="${a.id}" aria-pressed="${entry.m === a.id}">${matIcon(a.id)}<span class="nm">${esc(shortName(a.id))}</span><small>${isLegend(a.id) ? (have(a.id) ? "got it" : left[a.id] ? "needed" : "") : left[a.id] ? "need " + left[a.id] : ""}</small></button>`).join("") || '<p class="muted" style="grid-column:1/-1">No animal by that name.</p>';
    const a = entry.m && MATERIALS[entry.m], slip = $("#entrySlip");
    slip.hidden = !a;
    if (!a) return;
    const leg = isLegend(a.id);
    slip.innerHTML = `<p aria-live="polite">${leg ? "The" : entry.n} ${esc(leg || entry.n === 1 ? a.pelt.toLowerCase() : a.pelt.toLowerCase() + "s")}, taken today.</p>
      <span class="gear">${esc(gearFor(a.id).best)}</span>
      ${leg ? "" : `<div class="qty-row"><button class="btn" data-eqty="-1" aria-label="One fewer">−</button><b>${entry.n}</b><button class="btn" data-eqty="1" aria-label="One more">+</button></div>`}
      <div class="sheet-actions"><button class="btn" data-sheet-close>Cross out</button><button class="btn primary" data-ewrite>Write it down</button></div>`;
  }
  function openEntry() {
    Object.assign(entry, { tab: topNeeded(1).length ? "needed" : "small", q: "", m: null, n: 1 });
    openSheet("entry", `<div class="entry"><h2>New entry</h2><p class="note">what did you bring back?</p>
      <input class="search" id="entryQ" type="search" placeholder="Boar, rabbit, eagle…" aria-label="Search animals" autocomplete="off">
      <div class="chips" id="entryTabs"></div><div class="pick-grid" id="entryGrid"></div><div class="slip" id="entrySlip" hidden></div></div>`);
    renderEntry();
  }
  sheet.body.addEventListener("click", e => {
    if (sheet.kind !== "entry") return;
    const t = e.target.closest("[data-etab],[data-epick],[data-eqty],[data-ewrite]");
    if (!t) return;
    if (t.dataset.etab) { entry.tab = t.dataset.etab; entry.q = ""; $("#entryQ").value = ""; }
    else if (t.dataset.epick) { entry.m = t.dataset.epick; entry.n = 1; }
    else if (t.dataset.eqty) entry.n = Math.min(20, Math.max(1, entry.n + +t.dataset.eqty));
    else { const { m, n } = entry; closeSheet(); logMat(m, n); return; }
    renderEntry();
  });
  sheet.body.addEventListener("input", e => { if (e.target.id === "entryQ") { entry.q = e.target.value.trim(); renderEntry(); } });

  function renderChip() {
    const A = window.LedgerAuth || {}, u = A.user, c = $("#acctChip");
    if (u) {
      const name = u.displayName || (u.email || "Trapper").split("@")[0];
      const dot = /error/i.test(A.sync || "") ? "err" : /Saving|Syncing|Offline/i.test(A.sync || "") ? "busy" : "";
      c.className = "chip";
      c.innerHTML = `<span class="av">${u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">` : esc(name[0].toUpperCase())}<i class="dot ${dot}"></i></span><span class="nm">${esc(name)}</span>`;
      c.title = `Signed in as ${u.email || name}${A.sync ? " · " + A.sync : ""}`;
    } else {
      c.className = "chip guest";
      c.innerHTML = `<span class="av">👤</span><span class="nm">Sign in</span>`;
      c.title = "Guest: progress is saved on this device only";
    }
  }
  $("#acctChip").addEventListener("click", () => openSheet("account", accountCard()));
  let hadUser = false;
  window.addEventListener("ledger:auth", () => {
    const signedIn = !!(window.LedgerAuth && window.LedgerAuth.user);
    renderChip();
    if (sheet.kind === "account") { if (signedIn && !hadUser) closeSheet(); else sheet.body.innerHTML = accountCard(); }
    hadUser = signedIn;
  });
  renderChip();
  document.body.addEventListener("click", e => {
    const m = e.target.closest("[data-acct-mode]");
    if (m) { acctMode = m.dataset.acctMode; if (window.LedgerAuth) window.LedgerAuth.error = ""; sheet.body.innerHTML = accountCard(); return; }
    const b = e.target.closest("[data-acct]"); const A = window.LedgerAuth; if (!b || !A) return;
    const a = b.dataset.acct;
    if (a === "google") A.google();
    else if (a === "out") { if (confirmInline(b, "Tap again — clears this device")) A.signOut(); }
    else if (a === "reset") { const f = b.closest("form"); A.resetPassword(f.elements.email.value.trim()).then(ok => toast(ok ? "Password reset email sent" : "Enter your email first")); }
  });
  document.body.addEventListener("submit", e => {
    const f = e.target.closest("[data-acct-form]"); const A = window.LedgerAuth; if (!f || !A) return;
    e.preventDefault();
    if (f.dataset.acctForm === "name") A.setName(f.elements.name.value.trim()).then(() => toast("Name saved"));
    else A.email(f.elements.email.value.trim(), f.elements.password.value, f.dataset.mode === "up", f.elements.name ? f.elements.name.value.trim() : "");
  });

  // ---------------- router ----------------
  let view = "log";
  const renderers = { log: renderLog, outfits: renderOutfits, hunt: renderHunt, stash: renderStash };
  function render() { renderSummary(); renderers[view](); renderRepeat(); }
  function go(v) {
    view = v;
    document.querySelectorAll(".view").forEach(s => s.classList.toggle("active", s.id === "view-" + v));
    document.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("active", b.dataset.view === v));
    render(); window.scrollTo(0, 0);
  }
  document.querySelector(".tabs").addEventListener("click", e => { const b = e.target.closest("button[data-view]"); if (b) go(b.dataset.view); });

  function renderRepeat() {
    const b = $("#repeat");
    if (S.last && MATERIALS[S.last] && !isLegend(S.last)) { b.hidden = false; b.innerHTML = `+1 <b>${esc(MATERIALS[S.last].name)}</b>`; }
    else b.hidden = true;
  }
  $("#repeat").addEventListener("click", () => { if (S.last) logMat(S.last, 1); });

  // ---------------- toast & logging ----------------
  let toastTimer;
  function toast(html, undo) {
    const t = $("#toast");
    t.innerHTML = `<span>${html}</span>${undo ? '<button id="undo">Undo</button>' : ""}`;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 3200);
    if (undo) $("#undo").onclick = () => { undo(); t.hidden = true; };
  }
  function logMat(m, d) {
    const real = adjust(m, d);
    buzz(real ? 25 : [10, 40, 10]);
    if (!real) { toast(`${esc(shortName(m))}: nothing to change`); return; }
    const { left } = needs();
    const l = left[m] || 0;
    toast(`${real > 0 ? "+" + real : real} ${esc(MATERIALS[m].pelt)} · ${isLegend(m) ? (have(m) ? "unlocked" : "removed") : l ? l + " still needed" : "need met ✓"}`,
      () => { adjust(m, -real, false); S.log.shift(); save(); render(); });
    render();
  }

  // ---------------- delegated clicks ----------------
  document.body.addEventListener("click", e => {
    const t = e.target.closest("[data-add],[data-craft],[data-uncraft],[data-inc],[data-h],[data-size],#exp,#reset");
    if (!t) return;
    if (t.dataset.add) {
      const m = t.dataset.add;
      confirmSheet(`Log +1 ${esc(MATERIALS[m].pelt)}?`, esc(isLegend(m) ? "Unlocks every item that uses it." : (needs().left[m] || 0) + " still needed"), "Confirm +1", () => logMat(m, 1));
    }
    else if (t.dataset.craft) {
      const it = ITEM[t.dataset.craft]; if (!canCraft(it)) return;
      it.mats.forEach(({ m, q }) => { if (!isLegend(m)) adjust(m, -q, false); });
      S.crafted[it.id] = Date.now(); save(); buzz(30);
      const o = OUTFITS.find(o => o.items.includes(it.id));
      toast(o && o.items.every(i => S.crafted[i]) ? `🎩 ${esc(o.name)} complete!` : `Crafted ${esc(it.name)}`, () => {
        delete S.crafted[it.id]; it.mats.forEach(({ m, q }) => { if (!isLegend(m)) adjust(m, q, false); }); save(); render();
      });
      render();
    } else if (t.dataset.uncraft) {
      if (!confirmInline(t, "Undo craft?")) return;
      const it = ITEM[t.dataset.uncraft]; delete S.crafted[it.id];
      it.mats.forEach(({ m, q }) => { if (!isLegend(m)) adjust(m, q, false); }); save(); render();
    } else if (t.dataset.inc) logMat(t.dataset.inc, +t.dataset.d);
    else if (t.dataset.h) { huntUI[t.dataset.h] = !huntUI[t.dataset.h]; renderHunt(); }
    else if (t.dataset.size) { huntUI.size = t.dataset.size; renderHunt(); }
    else if (t.id === "exp") {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: "application/json" }));
      a.download = "trapper-ledger-backup.json"; a.click();
    } else if (t.id === "reset") { if (confirmInline(t, "Tap again to wipe everything")) { S = blank(); save(); render(); } }
  });
  // two-tap confirm (avoids blocking dialogs)
  function confirmInline(btn, msg) {
    if (btn.dataset.armed) return true;
    const old = btn.textContent; btn.dataset.armed = 1; btn.textContent = msg;
    setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = old; } }, 2500);
    return false;
  }
  document.body.addEventListener("toggle", e => {
    const d = e.target; if (!d.matches || !d.matches("details.outfit")) return;
    d.open ? openOutfits.add(d.dataset.o) : openOutfits.delete(d.dataset.o);
  }, true);
  document.body.addEventListener("input", e => {
    if (e.target.id === "huntQ") { huntUI.q = e.target.value; const pos = e.target.selectionStart; renderHunt(); const q = $("#huntQ"); q.focus(); q.setSelectionRange(pos, pos); }
  });
  document.body.addEventListener("change", e => {
    if (e.target.dataset.set) { S.settings[e.target.dataset.set] = e.target.checked; save(); render(); }
    if (e.target.id === "imp" && e.target.files[0]) {
      e.target.files[0].text().then(txt => { const d = JSON.parse(txt); if (!d.inv) throw 0; S = Object.assign(blank(), d); save(); render(); toast("Backup restored"); })
        .catch(() => toast("That file isn't a ledger backup"));
    }
  });

  // =====================================================================
  //  RADIAL (hierarchical marking) MENU
  //  - press FAB and drag: hovering a category expands it under your finger,
  //    release on a leaf commits. Rings re-centre where you are, and fan into
  //    whatever arc fits on screen, so a straight flick keeps going.
  //  - or tap: tap categories / leaves; hub = back.
  // =====================================================================
  const R = { el: $("#radial"), layer: $("#radialLayer"), hint: $("#radialHint"), stack: [], mode: null, hot: null, pid: null };
  const ITEM_R = 31;

  const sizeColor = { small: "var(--sm)", moderate: "var(--mo)", medium: "var(--me)", large: "var(--lg)", massive: "var(--ma)", legendary: "var(--le)", feather: "var(--fe)" };

  function animalNode(a) {
    const { left } = needs();
    const n = left[a.id] || 0;
    return {
      label: a.kind === "legendary" ? a.name.replace("Giaguaro ", "") : a.name.replace(" (Doe)", "").replace("Bighorn ", ""),
      mat: a.id, badge: isLegend(a.id) ? (have(a.id) ? "✓" : n ? "★" : "") : n || "",
      zero: !n, size: a.size,
      children: S.settings.quick && !isLegend(a.id) ? null : () => qtyNodes(a),
      action: S.settings.quick && !isLegend(a.id) ? () => logMat(a.id, 1) : null
    };
  }
  function qtyNodes(a) {
    const info = { label: "ⓘ Gear", action: () => showAnimal(a.id), mat: a.id };
    if (a.kind === "legendary") return [
      { label: "✓ Got it", qty: 1, action: () => logMat(a.id, 1), mat: a.id },
      info,
      { label: "✗ Unset", qty: -1, action: () => logMat(a.id, -1), mat: a.id }
    ];
    const qs = a.kind === "feather" ? [1, 2, 4, 10] : [1, 2, 3];
    // order: +1 first (placed straight ahead), then larger, info, -1 opposite-ish
    return [
      ...qs.map(q => ({ label: "+" + q, qty: q, action: () => logMat(a.id, q), mat: a.id })),
      info,
      { label: "−1", qty: -1, action: () => logMat(a.id, -1), mat: a.id }
    ];
  }
  const hideNA = list => S.settings.hideNA ? list.filter(a => !a.na) : list;
  function rootNodes() {
    const cat = (size, label) => ({ label, cat: true, size, children: () => hideNA(ANIMALS.filter(a => a.size === size)).map(animalNode), badge: countLeft(ANIMALS.filter(a => a.size === size)) });
    return [
      { label: "★ Needed", cat: true, children: () => topNeeded(10).map(x => animalNode(MATERIALS[x.m])) },
      cat("small", "Small"), cat("moderate", "Moderate"), cat("medium", "Medium"),
      cat("large", "Large"), cat("massive", "Massive"),
      { label: "Legendary", cat: true, size: "legendary", badge: countLeft(LEGENDS), children: () => [
        { label: "North", cat: true, size: "legendary", badge: countLeft(LEGENDS.filter(l => l.region === "north")), children: () => LEGENDS.filter(l => l.region === "north").map(animalNode) },
        { label: "South & West", cat: true, size: "legendary", badge: countLeft(hideNA(LEGENDS.filter(l => l.region === "south"))), children: () => hideNA(LEGENDS.filter(l => l.region === "south")).map(animalNode) }
      ] },
      { label: "Feathers", cat: true, size: "feather", badge: countLeft(FEATHERS), children: () => Object.entries(FEATHER_GROUPS).map(([g, label]) => ({
        label, cat: true, size: "feather", badge: countLeft(FEATHERS.filter(f => f.group === g)), children: () => FEATHERS.filter(f => f.group === g).map(animalNode)
      })) }
    ];
  }
  function countLeft(list) { const { left } = needs(); const n = list.filter(a => left[a.id] > 0).length; return n || ""; }

  // Find the largest on-screen arc around (cx,cy) at radius r.
  function fitArc(cx, cy, r) {
    const W = innerWidth, H = innerHeight, m = ITEM_R + 6, top = 8;
    const ok = deg => { const t = deg * Math.PI / 180, x = cx + r * Math.cos(t), y = cy + r * Math.sin(t); return x > m && x < W - m && y > top + m && y < H - m; };
    const flags = []; for (let d = 0; d < 360; d += 3) flags.push(ok(d));
    if (flags.every(Boolean)) return { full: true, start: 0, span: 360 };
    // longest run of true on a circular array
    let best = { s: 0, len: 0 }; const n = flags.length;
    let start = flags.indexOf(false);
    for (let i = 1, run = 0, rs = 0; i <= n; i++) {
      const k = (start + i) % n;
      if (flags[k]) { if (!run) rs = k; run++; if (run > best.len) best = { s: rs, len: run }; } else run = 0;
    }
    return { full: false, start: best.s * 3, span: (best.len - 1) * 3 };
  }
  function layout(cx, cy, count, outward) {
    const spacing = 2 * ITEM_R + 8;
    const rMax = Math.min(175, Math.min(innerWidth, innerHeight) / 2 - ITEM_R - 6);
    for (let r = 92; r <= rMax; r += 8) {
      const arc = fitArc(cx, cy, r);
      const need = arc.full ? count * spacing : (count - 1) * spacing;
      if (arc.span * Math.PI / 180 * r >= need) return place(cx, cy, r, arc, count, outward);
    }
    // nothing fits: move the centre toward the middle of the screen and retry with full circles
    const r = Math.max(92, Math.min(rMax, count * spacing / (2 * Math.PI)));
    const pad = r + ITEM_R + 8;
    const ncx = Math.min(Math.max(cx, pad), innerWidth - pad), ncy = Math.min(Math.max(cy, pad + 70), innerHeight - pad);
    return place(ncx, ncy, r, { full: true, start: 0, span: 360 }, count, outward, true);
  }
  function place(cx, cy, r, arc, count, outward, moved = false) {
    const angles = [];
    if (arc.full) {
      const step = 360 / count, base = outward == null ? -90 : outward;
      for (let i = 0; i < count; i++) angles.push(base + i * step);
    } else {
      const spacingDeg = ((2 * ITEM_R + 8) / r) * 180 / Math.PI;
      const used = Math.min(arc.span, spacingDeg * (count - 1) * 1.15);
      // centre the used fan on the outward direction if possible, else on arc middle
      let mid = arc.start + arc.span / 2;
      if (outward != null) {
        const o = ((outward % 360) + 360) % 360;
        const rel = ((o - arc.start) % 360 + 360) % 360;
        if (rel <= arc.span) mid = arc.start + Math.min(Math.max(rel, used / 2), arc.span - used / 2);
      }
      const s = mid - used / 2, step = count > 1 ? used / (count - 1) : 0;
      // put item 0 nearest the outward direction: order outward-first, alternating
      const slots = []; for (let i = 0; i < count; i++) slots.push(s + i * step);
      const target = outward == null ? mid : outward;
      const d = a => Math.abs((((a - target) % 360) + 540) % 360 - 180);
      slots.sort((a, b) => d(a) - d(b));
      angles.push(...slots);
    }
    return { cx, cy, r, angles, moved };
  }

  function openRadial(x, y, mode) {
    R.stack = []; R.mode = mode; R.hot = null;
    R.el.hidden = false; document.body.classList.add("radial-open");
    pushLevel({ label: "Log pelt", children: rootNodes }, x, y, null);
    buzz(12);
  }
  function closeRadial() { R.el.hidden = true; document.body.classList.remove("radial-open"); R.layer.innerHTML = ""; R.stack = []; R.mode = null; R.pid = null; }

  function pushLevel(node, x, y, outward) {
    const items = node.children();
    if (!items.length) { toast("Nothing here right now"); return; }
    const L = layout(x, y, items.length, outward);
    const level = { node, items, ...L, armedAt: lastPt ? { ...lastPt } : { x, y }, armed: false };
    R.stack.push(level);
    drawLevel();
    hint(null);
  }
  function popLevel() {
    if (R.stack.length <= 1) { closeRadial(); return; }
    R.stack.pop();
    const cur = R.stack[R.stack.length - 1];
    cur.items = cur.node.children();
    if (cur.items.length !== cur.angles.length) Object.assign(cur, layout(cur.cx, cur.cy, cur.items.length, null));
    drawLevel(); hint(null);
  }
  function drawLevel() {
    const lv = R.stack[R.stack.length - 1];
    R.layer.innerHTML = "";
    // breadcrumb trail lines from previous centres
    for (let i = 1; i < R.stack.length; i++) {
      const a = R.stack[i - 1], b = R.stack[i];
      const dx = b.cx - a.cx, dy = b.cy - a.cy, len = Math.hypot(dx, dy);
      const tr = document.createElement("div"); tr.className = "r-trail";
      tr.style.cssText = `left:${a.cx}px;top:${a.cy}px;width:${len}px;transform:rotate(${Math.atan2(dy, dx)}rad)`;
      R.layer.appendChild(tr);
    }
    const hub = document.createElement("button");
    hub.className = "r-hub" + (R.stack.length > 1 ? " back" : "");
    hub.style.left = lv.cx + "px"; hub.style.top = lv.cy + "px";
    hub.textContent = R.stack.length > 1 ? lv.node.label : "Close";
    hub.dataset.hub = 1;
    R.layer.appendChild(hub);
    lv.items.forEach((it, i) => {
      const t = lv.angles[i] * Math.PI / 180;
      const b = document.createElement("button");
      b.className = "r-item" + (it.cat ? " cat" : "") + (it.qty != null ? " qty" : "") + (it.qty < 0 ? " neg" : "") + (it.zero ? " zero" : "");
      b.style.left = (lv.cx + lv.r * Math.cos(t)) + "px";
      b.style.top = (lv.cy + lv.r * Math.sin(t)) + "px";
      b.style.animationDelay = (i * 12) + "ms";
      if (it.size) { b.dataset.sz = it.size; b.style.setProperty("--c", sizeColor[it.size]); }
      b.dataset.i = i;
      b.innerHTML = `${esc(it.label)}${it.badge !== "" && it.badge != null ? `<span class="bd">${esc(it.badge)}</span>` : ""}`;
      R.layer.appendChild(b);
      it._x = lv.cx + lv.r * Math.cos(t); it._y = lv.cy + lv.r * Math.sin(t); it._a = lv.angles[i];
    });
  }
  function hint(it) {
    const lv = R.stack[R.stack.length - 1];
    if (!it) {
      R.hint.innerHTML = R.mode === "drag"
        ? `<b>${esc(lv ? lv.node.label : "")}</b>Slide onto a ring item · release on a number to log`
        : `<b>${esc(lv ? lv.node.label : "")}</b>Tap an item · centre button goes back`;
      return;
    }
    if (it.mat) {
      const a = MATERIALS[it.mat], g = gearFor(it.mat), { left } = needs();
      R.hint.innerHTML = `<b>${esc(a.kind === "legendary" ? "Legendary " + a.name : a.pelt)}</b><span class="w">◎ ${esc(g.best)}</span> · ${isLegend(it.mat) ? (have(it.mat) ? "unlocked" : "needed") : `have ${have(it.mat)} · need ${left[it.mat] || 0}`}<br>${esc(a.loc)}`;
    } else if (it.size && SIZES[it.size]) {
      const g = SIZES[it.size];
      R.hint.innerHTML = `<b>${esc(it.label)}</b><span class="w">◎ ${esc(g.best)}</span><br>${esc(g.tip)}`;
    } else R.hint.innerHTML = `<b>${esc(it.label)}</b>Most-needed animals right now`;
  }
  function setHot(it, el) {
    if (R.hot === it) return;
    R.layer.querySelectorAll(".r-item.hot").forEach(e => e.classList.remove("hot"));
    R.hot = it;
    if (el) el.classList.add("hot");
    if (it) { buzz(6); hint(it); }
  }

  function activate(it, viaDrag) {
    const lv = R.stack[R.stack.length - 1];
    if (it.children) {
      pushLevel(it, it._x, it._y, it._a);
      if (!viaDrag) setHot(null);
      return;
    }
    if (it.action) {
      const wasDrag = R.mode === "drag";
      it.action();
      if (R.el.hidden) return;                       // action navigated away (ⓘ Gear)
      if (wasDrag) { closeRadial(); return; }
      // tap mode: stay in flow. Qty ring → back to the animal list; quick-mode animal → refresh list.
      if (it.qty != null && R.stack.length > 1) R.stack.pop();
      const cur = R.stack[R.stack.length - 1];
      cur.items = cur.node.children();
      if (cur.items.length !== cur.angles.length) Object.assign(cur, layout(cur.cx, cur.cy, cur.items.length, null));
      drawLevel(); hint(null);
    }
  }

  // ---- pointer handling ----
  let lastPt = null, downPt = null, dwell = null;
  const fab = $("#fab");
  let holdTimer = null, held = false;
  const holdCancel = () => { clearTimeout(holdTimer); holdTimer = null; };
  function holdFire() {
    holdCancel(); held = true;
    openRadial(downPt.x, downPt.y - 90, "pending");
  }
  fab.addEventListener("pointerdown", e => {
    if (e.button) return;
    held = false;
    downPt = lastPt = { x: e.clientX, y: e.clientY };
    R.pid = e.pointerId;
    holdTimer = setTimeout(holdFire, 420);
  });
  fab.addEventListener("click", e => { holdCancel(); if (!held || e.detail === 0) openEntry(); held = false; });
  fab.addEventListener("contextmenu", e => e.preventDefault());
  window.addEventListener("pointermove", e => {
    if (holdTimer && e.pointerId === R.pid && Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y) > 16) holdFire();
  });
  window.addEventListener("pointercancel", holdCancel);

  window.addEventListener("pointermove", e => {
    if (R.el.hidden || e.pointerId !== R.pid) return;
    lastPt = { x: e.clientX, y: e.clientY };
    if (R.mode === "pending" && Math.hypot(lastPt.x - downPt.x, lastPt.y - downPt.y) > 12) { R.mode = "drag"; hint(null); }
    if (R.mode !== "drag") return;
    const lv = R.stack[R.stack.length - 1];
    if (!lv.armed && Math.hypot(lastPt.x - lv.armedAt.x, lastPt.y - lv.armedAt.y) > 14) lv.armed = true;
    if (!lv.armed) return;
    // pick by angle once far enough from centre; also accept direct hit
    const dx = lastPt.x - lv.cx, dy = lastPt.y - lv.cy, dist = Math.hypot(dx, dy);
    let pick = null;
    if (dist > lv.r * 0.5 && dist < lv.r + 70) {
      const ang = Math.atan2(dy, dx) * 180 / Math.PI;
      let bestD = 1e9;
      lv.items.forEach((it, i) => {
        const d = Math.abs((((ang - lv.angles[i]) % 360) + 540) % 360 - 180);
        if (d < bestD) { bestD = d; pick = i; }
      });
      const tol = lv.items.length > 1 ? Math.max(18, 360 / lv.items.length / 1.6) : 60;
      if (bestD > tol) pick = null;
    }
    // drift back into the hub for a moment = go back one level
    if (dist < 34 && R.stack.length > 1) { if (!dwell) dwell = setTimeout(() => { dwell = null; popLevel(); const nl = R.stack[R.stack.length - 1]; if (nl) { nl.armed = false; nl.armedAt = { ...lastPt }; } }, 450); }
    else if (dwell) { clearTimeout(dwell); dwell = null; }
    const it = pick == null ? null : lv.items[pick];
    setHot(it, it ? R.layer.querySelector(`.r-item[data-i="${pick}"]`) : null);
    // categories & animals expand as soon as you reach them (keeps the stroke going)
    if (it && it.children && dist > lv.r * 0.8) { setHot(null); activate(it, true); }
  });
  window.addEventListener("pointerup", e => {
    if (R.el.hidden || e.pointerId !== R.pid) return;
    if (dwell) { clearTimeout(dwell); dwell = null; }
    if (R.mode === "pending") { R.mode = "tap"; hint(null); R.pid = null; return; }
    if (R.mode === "drag") {
      const it = R.hot;
      if (it && it.action) { activate(it, true); return; }
      // released elsewhere: keep menu open in tap mode
      R.mode = "tap"; setHot(null); hint(null); R.pid = null;
    }
  });
  window.addEventListener("pointercancel", e => { if (e.pointerId === R.pid && R.mode !== "tap") closeRadial(); });

  // tap mode clicks
  R.el.addEventListener("click", e => {
    if (R.mode !== "tap") return;
    const b = e.target.closest(".r-item, .r-hub");
    if (!b) { closeRadial(); return; }
    if (b.dataset.hub) { popLevel(); return; }
    const lv = R.stack[R.stack.length - 1];
    const it = lv.items[+b.dataset.i];
    hint(it);
    activate(it, false);
  });
  window.addEventListener("keydown", e => { if (e.key === "Escape" && !R.el.hidden) closeRadial(); });
  window.addEventListener("resize", () => { if (!R.el.hidden) closeRadial(); });

  function showAnimal(m) {
    closeRadial();
    huntUI.q = ""; huntUI.size = "all"; huntUI.plan = false;
    huntUI.needed = false;
    go("hunt");
    const el = document.getElementById("a-" + m);
    if (el) { el.scrollIntoView({ block: "center" }); el.classList.add("flash"); }
  }

  render();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
  window.__ledger = { needs, S: () => S }; // handy for debugging
})();
