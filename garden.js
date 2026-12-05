(function(){
  "use strict";

  const INK = "#143a26";
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15"/><path d="m13 6 6 6-6 6"/></svg>';
  const { PEOPLE, FAMILY_ORDER, PERSON_BY_ID, TOPIC_ICON_PATHS, TOPIC_ICON_KEYS, TOPIC_ICON_LABELS } = window.GardenData;

  function sfx(name, arg){
    const g = window.GardenSound;
    if (g && typeof g[name] === "function") g[name](arg);
  }

  const LEAF_MIN = -5;
  const LEAF_MAX = 10;
  const RATER_COUNT = FAMILY_ORDER.length - 1;
  const TOPIC_STORE_KEY = "littleGarden.topics.v1";
  const RATING_KEY_V2 = "littleGarden.rating.v2.";
  const RATING_KEY_V3 = "littleGarden.rating.v3.";
  const START_KEY = "littleGarden.start.v1";
  const MIGRATED_KEY = "littleGarden.migrated.v1";
  const PIN_KEY = "littleGarden.pin.v1.";
  const UNLOCK_KEY = "littleGarden.unlocked.v1.";

  function todayKey(date){
    const d = date || new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function parseDayKey(key){
    const parts = String(key || "").split("-").map(Number);
    if (parts.length !== 3 || parts.some(n => !Number.isFinite(n))) return null;
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  function fmtDayShort(key){
    const d = parseDayKey(key);
    if (!d) return key;
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function fmtDayLong(key){
    const d = parseDayKey(key);
    if (!d) return key;
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }

  function hashPin(pin){
    let h = 2166136261;
    const s = "our-little-garden:" + pin;
    for (let i = 0; i < s.length; i++){
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  function pinStoreGet(personId){
    try { return localStorage.getItem(PIN_KEY + personId); } catch (err) { return null; }
  }

  function pinStoreSet(personId, pin){
    try { localStorage.setItem(PIN_KEY + personId, hashPin(pin)); } catch (err) { /* private mode */ }
  }

  function pinStoreRemove(personId){
    try { localStorage.removeItem(PIN_KEY + personId); } catch (err) { /* private mode */ }
  }

  function isLocked(personId){
    return Boolean(pinStoreGet(personId));
  }

  function isUnlocked(personId){
    try { return sessionStorage.getItem(UNLOCK_KEY + personId) === "1"; } catch (err) { return false; }
  }

  function setUnlocked(personId, value){
    try {
      if (value) sessionStorage.setItem(UNLOCK_KEY + personId, "1");
      else sessionStorage.removeItem(UNLOCK_KEY + personId);
    } catch (err) { /* private mode */ }
  }

  function escapeHtml(value){
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function clampLeaves(value){
    const n = Math.round(Number(value));
    if (!Number.isFinite(n)) return 0;
    return Math.max(LEAF_MIN, Math.min(LEAF_MAX, n));
  }

  function fmtLeaves(value){
    const n = Math.round(Number(value)) || 0;
    if (n > 0) return "+" + n;
    if (n < 0) return "−" + Math.abs(n);
    return "0";
  }

  function fmtCount(value){
    const n = Math.round(Number(value)) || 0;
    if (n < 0) return "−" + Math.abs(n);
    return String(n);
  }

  function tierForPercent(percent){
    if (percent <= 0) return "zero";
    if (percent < 50) return "low";
    if (percent < 75) return "mid";
    return "high";
  }

  function slugify(value){
    return String(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 28);
  }

  function topicIcon(name){
    const d = TOPIC_ICON_PATHS[name] || TOPIC_ICON_PATHS.sprout;
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  }

  function lockSvg(){
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10" width="15" height="10.5" rx="3"/><path d="M8 10V7.8a4 4 0 0 1 8 0V10"/><path d="M12 14.2v2.4"/></svg>`;
  }

  /* ================= Cartoon avatars ================= */
  function avatarSVG(a){
    const { skin, hair, shirt, type, bg } = a;

    const hairShapes = {
      papa: `
        <path d="M32 53c-1-20 12-33 28-33s29 13 28 33c-4-10-10-14-19-15-5-4-14-4-19 0-9 1-14 5-18 15z" fill="${hair}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
      mammy: `
        <circle cx="60" cy="18" r="11" fill="${hair}" stroke="${INK}" stroke-width="3"/>
        <path d="M30 54c-2-22 12-35 30-35s32 13 30 35c-3-9-6-13-12-16-6 3-11 4-18 4s-12-1-18-4c-6 3-9 7-12 16z" fill="${hair}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M30 50c-4 10-3 18 2 25" fill="none" stroke="${hair}" stroke-width="7" stroke-linecap="round"/>
        <path d="M90 50c4 10 3 18-2 25" fill="none" stroke="${hair}" stroke-width="7" stroke-linecap="round"/>
        <circle cx="30" cy="67" r="2.6" fill="#ffd166" stroke="${INK}" stroke-width="1.4"/>
        <circle cx="90" cy="67" r="2.6" fill="#ffd166" stroke="${INK}" stroke-width="1.4"/>`,
      kid1: `
        <path d="M32 47c1-18 12-28 28-28s27 10 28 28c-5-7-11-10-18-11-4-6-16-6-20 0-7 1-13 4-18 11z" fill="${hair}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M63 22c3 3 6 5 10 6" fill="none" stroke="${hair}" stroke-width="4" stroke-linecap="round"/>`,
      kid2: `
        <g fill="${hair}" stroke="${INK}" stroke-width="3">
          <circle cx="41" cy="32" r="10"/>
          <circle cx="60" cy="25" r="11"/>
          <circle cx="79" cy="32" r="10"/>
        </g>
        <path d="M32 50c2-11 8-18 16-21 7 3 17 3 24 0 8 3 14 10 16 21-5-6-11-8-18-8-6 3-14 3-20 0-7 0-13 2-18 8z" fill="${hair}"/>`
    }[type] || "";

    const glasses = type === "papa" ? `
      <g fill="rgba(255,255,255,.16)" stroke="${INK}" stroke-width="2.6">
        <circle cx="50" cy="57" r="8.6"/>
        <circle cx="70" cy="57" r="8.6"/>
      </g>
      <path d="M58.6 57h2.8M41.4 55.6l-7-1.4M78.6 55.6l7-1.4" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>` : "";

    const lashes = type === "mammy" ? `
      <path d="M43.5 53.5l-3.2-1.6M76.5 53.5l3.2-1.6" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>` : "";

    const mouth = type === "papa" ? `
      <path d="M45 65c5-5 10-5 15 0 5-5 10-5 15 0-3 5-9 7-15 7s-12-2-15-7z" fill="${hair}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M55 75c2 1.8 8 1.8 10 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`
      : `<path d="M52 68c3 4.6 13 4.6 16 0" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`;

    return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
      <rect width="120" height="120" fill="${bg}"/>
      <g fill="rgba(20,58,38,.09)">
        <path d="M13 31c9-7 19-3 23 5-9 7-19 3-23-5z"/>
        <path d="M108 92c-9 6-18 2-21-6 9-6 18-2 21 6z"/>
        <circle cx="102" cy="24" r="4"/>
        <circle cx="19" cy="97" r="3"/>
      </g>
      <path d="M10 124c0-27 19-43 50-43s50 16 50 43z" fill="${shirt}" stroke="${INK}" stroke-width="3.5"/>
      <path d="M49 84c3 5 7 7 11 7s8-2 11-7" fill="none" stroke="${INK}" stroke-width="2.4" opacity=".4"/>
      <path d="M52 66h16v16c0 5-16 5-16 0z" fill="${skin}" stroke="${INK}" stroke-width="3"/>
      <circle cx="31" cy="58" r="7.5" fill="${skin}" stroke="${INK}" stroke-width="3"/>
      <circle cx="89" cy="58" r="7.5" fill="${skin}" stroke="${INK}" stroke-width="3"/>
      <ellipse cx="60" cy="55" rx="28" ry="30" fill="${skin}" stroke="${INK}" stroke-width="3.5"/>
      ${hairShapes}
      <path d="M43.5 46.5c3-2.4 7-2.4 10 0M66.5 46.5c3-2.4 7-2.4 10 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
      ${glasses}
      <circle cx="50" cy="57" r="3.2" fill="${INK}"/><circle cx="70" cy="57" r="3.2" fill="${INK}"/>
      <circle cx="51.2" cy="55.9" r="1" fill="#fff"/><circle cx="71.2" cy="55.9" r="1" fill="#fff"/>
      ${lashes}
      <circle cx="42" cy="65" r="5" fill="#ff8ea3" opacity=".35"/>
      <circle cx="78" cy="65" r="5" fill="#ff8ea3" opacity=".35"/>
      ${mouth}
    </svg>`;
  }

  /* ================= Avatar garden decoration ================= */
  function decorFlower(){
    return `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <g stroke="#123a26" stroke-width="1.4">
        <ellipse cx="12" cy="6.4" rx="3.1" ry="4.2" fill="#ffc6d6"/>
        <ellipse cx="12" cy="6.4" rx="3.1" ry="4.2" fill="#ffb3c8" transform="rotate(72 12 12)"/>
        <ellipse cx="12" cy="6.4" rx="3.1" ry="4.2" fill="#ffc6d6" transform="rotate(144 12 12)"/>
        <ellipse cx="12" cy="6.4" rx="3.1" ry="4.2" fill="#ffb3c8" transform="rotate(216 12 12)"/>
        <ellipse cx="12" cy="6.4" rx="3.1" ry="4.2" fill="#ffc6d6" transform="rotate(288 12 12)"/>
        <circle cx="12" cy="12" r="2.7" fill="#ffd166"/>
      </g>
    </svg>`;
  }

  function avatarDecorMarkup(percent){
    const p = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
    const dry = p < 25;
    const leaves = p <= 0 ? 2 : 2 + Math.round((p / 100) * 10);
    const flowers = p < 35 ? 0 : 1 + Math.round(((p - 35) / 65) * 4);
    const parts = [];

    for (let i = 0; i < leaves; i++){
      const angle = -90 + (i * 360 / leaves) + (i % 2 ? 8 : -8);
      const rad = angle * Math.PI / 180;
      const radius = 53 + (i % 3) * 4;
      const x = 50 + Math.cos(rad) * radius;
      const y = 50 + Math.sin(rad) * radius;
      const rotate = angle + 90 + (i % 2 ? 28 : -28);
      parts.push(`<span class="decor-leaf${dry ? " dry" : ""}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;transform:translate(-50%,-50%) rotate(${rotate.toFixed(1)}deg);animation-delay:${((i * 0.17) % 1.4).toFixed(2)}s"></span>`);
    }

    for (let i = 0; i < flowers; i++){
      const angle = -60 + (i * 360 / flowers);
      const rad = angle * Math.PI / 180;
      const x = 50 + Math.cos(rad) * 60;
      const y = 50 + Math.sin(rad) * 60;
      parts.push(`<span class="decor-flower" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;transform:translate(-50%,-50%) rotate(${(angle + 20).toFixed(1)}deg);animation-delay:${((i * 0.33) % 1.6).toFixed(2)}s">${decorFlower()}</span>`);
    }

    return parts.join("");
  }

  /* ================= Welcome choices ================= */
  const choiceGrid = document.getElementById("choiceGrid");
  choiceGrid.innerHTML = Object.entries(PEOPLE).map(([key, g]) => `
    <button class="choice-card" data-group="${key}" type="button" aria-label="${g.label}: ${g.people.map(p => p.name).join(" and ")}">
      <span class="choice-art">
        <span class="art-leaf" aria-hidden="true"></span>
        ${g.people.map((p, i) => `<span class="avatar mini mini-${i}">${avatarSVG(p.av)}</span>`).join("")}
      </span>
      <span class="choice-name">${g.label}</span>
      <span class="choice-sub">${g.people.map(p => p.name).join(" & ")}</span>
      <span class="choice-go">Step in ${arrow}</span>
    </button>
  `).join("");

  /* ================= Leaf texture ================= */
  (function texture(){
    const leaf = (x, y, r, s) =>
      `<path d="M0 0c${6 * s} ${-2 * s} ${14 * s} ${1 * s} ${18 * s} ${8 * s}c${-6 * s} ${2 * s} ${-14 * s} ${-1 * s} ${-18 * s} ${-8 * s}z" transform="translate(${x} ${y}) rotate(${r})" fill="none" stroke="rgba(255,255,255,.085)" stroke-width="1.3"/>`;
    const spots = [
      [22, 34, -18, 1], [108, 28, 24, .8], [166, 62, -40, 1.1],
      [58, 108, 12, .9], [132, 122, -14, 1.05], [18, 168, 30, .8],
      [96, 176, -30, .95], [176, 178, 8, .75], [146, 196, 45, .6],
      [70, 68, 60, .55], [200, 120, -55, .7]
    ];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 220 220">${spots.map(s => leaf(...s)).join("")}</svg>`;
    const el = document.getElementById("texture");
    el.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  })();

  /* ================= Vines ================= */
  function growVine(container, seed){
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 240 1000");
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    container.appendChild(svg);

    const defs = document.createElementNS(NS, "defs");
    defs.innerHTML = `
      <linearGradient id="leafGradA" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stop-color="#2f7d4f"/>
        <stop offset="1" stop-color="#9fe083"/>
      </linearGradient>
      <linearGradient id="leafGradB" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stop-color="#256b43"/>
        <stop offset="1" stop-color="#6cc97e"/>
      </linearGradient>`;
    svg.appendChild(defs);

    const d = "M150 -40 C 85 90, 205 205, 140 335 C 75 465, 195 590, 128 715 C 62 840, 168 925, 108 1045";
    const stem = document.createElementNS(NS, "path");
    stem.setAttribute("d", d);
    stem.setAttribute("fill", "none");
    stem.setAttribute("stroke", "#0c3922");
    stem.setAttribute("stroke-width", "11");
    stem.setAttribute("stroke-linecap", "round");
    svg.appendChild(stem);

    const shade = document.createElementNS(NS, "path");
    shade.setAttribute("d", d);
    shade.setAttribute("fill", "none");
    shade.setAttribute("stroke", "#2c7b4c");
    shade.setAttribute("stroke-width", "4");
    shade.setAttribute("stroke-linecap", "round");
    shade.setAttribute("opacity", ".75");
    shade.setAttribute("transform", "translate(-2.5 0)");
    svg.appendChild(shade);

    const len = stem.getTotalLength();
    [stem, shade].forEach(p => {
      p.style.setProperty("--len", len);
      p.classList.add("stem-draw");
    });

    const NSG = (tag, attrs) => {
      const el = document.createElementNS(NS, tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      return el;
    };

    const LEAF = "M2 0 C 26 -30 78 -36 96 -6 C 76 26 24 26 2 0 Z";
    const VEIN = "M8 -1 C 34 -3 62 -4 88 -6";

    const leafCount = 9;
    for (let i = 0; i < leafCount; i++){
      const t = 0.055 + i * 0.102;
      const pos = stem.getPointAtLength(len * t);
      const ahead = stem.getPointAtLength(Math.min(len, len * t + 10));
      const ang = Math.atan2(ahead.y - pos.y, ahead.x - pos.x) * 180 / Math.PI;
      const side = i % 2 === 0 ? -1 : 1;
      const rot = ang + side * (52 + (i % 3) * 6);
      const scale = 0.78 + ((i * 37) % 30) / 100;
      const dur = 4.2 + ((i * 53) % 28) / 10;
      const delay = seed + i * 0.35;

      const outer = NSG("g", { transform: `translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)}) rotate(${rot.toFixed(1)})` });
      const sway = NSG("g", {});
      if (!REDUCED){
        const anim = NSG("animateTransform", {
          attributeName: "transform",
          type: "rotate",
          values: `0 0 0; ${(side * 4).toFixed(1)} 0 0; 0 0 0`,
          dur: `${dur}s`,
          begin: `${delay}s`,
          repeatCount: "indefinite",
          calcMode: "spline",
          keyTimes: "0;0.5;1",
          keySplines: "0.4 0 0.6 1;0.4 0 0.6 1"
        });
        sway.appendChild(anim);
      }
      const leaf = NSG("path", {
        d: LEAF,
        transform: `scale(${scale.toFixed(2)})`,
        fill: i % 2 === 0 ? "url(#leafGradA)" : "url(#leafGradB)",
        stroke: "#0c3922",
        "stroke-width": "2.6",
        "stroke-linejoin": "round"
      });
      const vein = NSG("path", {
        d: VEIN,
        transform: `scale(${scale.toFixed(2)})`,
        fill: "none",
        stroke: "#0c3922",
        "stroke-width": "1.4",
        "stroke-linecap": "round",
        opacity: ".5"
      });
      sway.appendChild(leaf);
      sway.appendChild(vein);
      outer.appendChild(sway);
      svg.appendChild(outer);
    }

    const flowerSpots = [
      { t: 0.2, side: -1, scale: 0.95 },
      { t: 0.47, side: 1, scale: 0.8 },
      { t: 0.73, side: -1, scale: 1.05 },
      { t: 0.93, side: 1, scale: 0.72 }
    ];

    flowerSpots.forEach((f, i) => {
      const p = stem.getPointAtLength(len * f.t);
      const x = p.x + f.side * 16;
      const y = p.y;
      const outer = NSG("g", { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${f.side * 12 + 8})` });
      const bloom = NSG("g", {});
      const petals = [];
      for (let k = 0; k < 5; k++){
        petals.push(`<ellipse cx="0" cy="-15" rx="10.5" ry="14.5" transform="rotate(${k * 72})" fill="${i % 2 ? "#ffb6cb" : "#ffa3bd"}" stroke="#0c3922" stroke-width="2.2"/>`);
      }
      bloom.innerHTML = `
        <g transform="scale(${f.scale})">
          ${petals.join("")}
          <circle r="7" fill="#ffd166" stroke="#0c3922" stroke-width="2.2"/>
          <circle r="2.2" fill="#e0a92e"/>
        </g>`;
      if (!REDUCED){
        bloom.innerHTML = `<animateTransform attributeName="transform" type="scale" values="0; 1.16; 1" keyTimes="0;0.65;1" calcMode="spline" keySplines="0.2 0.8 0.3 1;0.3 0 0.7 1" dur="1.05s" begin="${1.1 + seed + i * 0.45}s" fill="freeze"/>` + bloom.innerHTML;
      }
      outer.appendChild(bloom);
      svg.appendChild(outer);
    });
  }

  growVine(document.getElementById("vineLeft"), 0.2);
  growVine(document.getElementById("vineRight"), 1.1);

  /* ================= Floating leaves ================= */
  (function floaters(){
    const layer = document.getElementById("floaters");
    if (REDUCED) return;
    const count = window.innerWidth < 720 ? 10 : 18;
    for (let i = 0; i < count; i++){
      const el = document.createElement("span");
      const petal = Math.random() < 0.28;
      el.className = "floater" + (petal ? " petal" : "");
      el.style.setProperty("--x", (Math.random() * 100).toFixed(2) + "vw");
      el.style.setProperty("--size", (7 + Math.random() * 15).toFixed(1) + "px");
      el.style.setProperty("--dur", (15 + Math.random() * 18).toFixed(1) + "s");
      el.style.setProperty("--delay", (-Math.random() * 33).toFixed(1) + "s");
      el.style.setProperty("--sway", (12 + Math.random() * 34).toFixed(0) + "px");
      el.style.setProperty("--spin", (140 + Math.random() * 420).toFixed(0) + "deg");
      el.innerHTML = "<i></i>";
      layer.appendChild(el);
    }
  })();

  /* ================= Pollen motes ================= */
  (function motes(){
    const layer = document.getElementById("motes");
    if (REDUCED) return;
    const count = window.innerWidth < 720 ? 7 : 12;
    for (let i = 0; i < count; i++){
      const el = document.createElement("span");
      el.className = "mote";
      el.style.setProperty("--s", (3 + Math.random() * 5).toFixed(1) + "px");
      el.style.setProperty("--dur", (9 + Math.random() * 11).toFixed(1) + "s");
      el.style.setProperty("--delay", (-Math.random() * 12).toFixed(1) + "s");
      el.style.setProperty("--mx", (Math.random() * 90 - 45).toFixed(0) + "px");
      el.style.setProperty("--my", (Math.random() * 80 - 40).toFixed(0) + "px");
      el.style.left = (Math.random() * 96 + 2).toFixed(1) + "%";
      el.style.top = (Math.random() * 80 + 12).toFixed(1) + "%";
      layer.appendChild(el);
    }
  })();

  /* ================= Navigation ================= */
  let currentScreen = "welcome";
  let currentGroup = null;
  let currentPerson = null;
  let busyUntil = 0;

  const groupBadge = document.getElementById("groupBadge");
  const groupBadgeText = document.getElementById("groupBadgeText");
  const profileGrid = document.getElementById("profileGrid");
  const helloFace = document.getElementById("helloFace");
  const helloDecor = document.getElementById("helloDecor");
  const helloName = document.getElementById("helloName");
  const helloGroup = document.getElementById("helloGroup");
  const bioText = document.getElementById("bioText");
  const bioSaved = document.getElementById("bioSaved");
  const scoreBlock = document.getElementById("scoreBlock");
  const scoreNumber = document.getElementById("scoreNumber");
  const scoreFill = document.getElementById("scoreFill");
  const scoreTrack = document.getElementById("scoreTrack");
  const scoreNote = document.getElementById("scoreNote");
  const scoreMood = document.getElementById("scoreMood");
  const topicBreakdown = document.getElementById("topicBreakdown");
  const tbSub = document.getElementById("tbSub");
  const tbRows = document.getElementById("tbRows");
  const familyScores = document.getElementById("familyScores");
  const familyChips = document.getElementById("familyChips");
  const giveNote = document.getElementById("giveNote");
  const giveGrid = document.getElementById("giveGrid");
  const ratePanel = document.getElementById("ratePanel");
  const gardenWeather = document.getElementById("gardenWeather");
  const gardenPct = document.getElementById("gardenPct");
  const gardenFill = document.getElementById("gardenFill");
  const gardenTrack = document.getElementById("gardenTrack");
  const gardenMood = document.getElementById("gardenMood");
  const gardenLeaves = document.getElementById("gardenLeaves");
  const crownCard = document.getElementById("crownCard");
  const editModal = document.getElementById("editModal");
  const editPeople = document.getElementById("editPeople");
  const editTopics = document.getElementById("editTopics");
  const editNewLabel = document.getElementById("editNewLabel");
  const editNewIcon = document.getElementById("editNewIcon");
  const editAdd = document.getElementById("editAdd");
  const editReset = document.getElementById("editReset");
  const scoreToday = document.getElementById("scoreToday");
  const progressModal = document.getElementById("progressModal");
  const progressFace = document.getElementById("progressFace");
  const progressTitle = document.getElementById("progressTitle");
  const progressSub = document.getElementById("progressSub");
  const progressSummary = document.getElementById("progressSummary");
  const progressRange = document.getElementById("progressRange");
  const progressMode = document.getElementById("progressMode");
  const progressLegend = document.getElementById("progressLegend");
  const progressChart = document.getElementById("progressChart");
  const progressNote = document.getElementById("progressNote");
  const lockModal = document.getElementById("lockModal");
  const lockFace = document.getElementById("lockFace");
  const lockTitle = document.getElementById("lockTitle");
  const lockSub = document.getElementById("lockSub");
  const lockStatus = document.getElementById("lockStatus");
  const lockActions = document.getElementById("lockActions");
  const pinModal = document.getElementById("pinModal");
  const pinCard = document.getElementById("pinCard");
  const pinFace = document.getElementById("pinFace");
  const pinKicker = document.getElementById("pinKicker");
  const pinTitle = document.getElementById("pinTitle");
  const pinSub = document.getElementById("pinSub");
  const pinDots = document.getElementById("pinDots");
  const pinError = document.getElementById("pinError");
  const pinPad = document.getElementById("pinPad");
  const pinStep = document.getElementById("pinStep");

  let scoreValue = 0;
  let scoreRaf = 0;
  let scoreTimer = 0;
  let savedTimer = 0;
  let draft = null;
  let activeGive = null;
  let rateToken = 0;
  let editingPerson = null;
  let lastEditTrigger = null;
  let topicSaveTimer = 0;
  let liveRefreshTimer = 0;
  let startDate = null;
  let progressPersonId = null;
  let progressState = { range: "all", mode: "total", hidden: new Set() };
  let lockPersonId = null;
  let lockNotice = "";
  let pinFlow = null;
  let pinBuffer = "";
  let pinTimer = 0;
  let pinSeq = 0;

  const BIO_KEY = "littleGarden.bio.v1.";

  function bioGet(id){
    try { return localStorage.getItem(BIO_KEY + id); } catch (err) { return null; }
  }
  function bioSet(id, value){
    try { localStorage.setItem(BIO_KEY + id, value); } catch (err) { /* private mode */ }
  }

  /* ================= Editable score categories ================= */
  function loadTopicStore(){
    try {
      const raw = localStorage.getItem(TOPIC_STORE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (!parsed || typeof parsed !== "object") return {};
      const store = {};
      FAMILY_ORDER.forEach(id => {
        const list = parsed[id];
        if (!Array.isArray(list) || !list.length) return;
        const clean = list
          .filter(t => t && typeof t.key === "string" && t.key && typeof t.label === "string" && t.label.trim())
          .map(t => ({
            key: t.key.slice(0, 40),
            label: t.label.trim().slice(0, 32),
            icon: TOPIC_ICON_PATHS[t.icon] ? t.icon : "sprout"
          }));
        if (clean.length) store[id] = clean;
      });
      return store;
    } catch (err) { return {}; }
  }

  function saveTopicStore(){
    try {
      localStorage.setItem(TOPIC_STORE_KEY, JSON.stringify(topicStore));
    } catch (err) { /* private mode */ }
  }

  function topicsFor(personId){
    const stored = topicStore[personId];
    const list = stored && stored.length ? stored : (window.GardenData.TOPICS[personId] || []);
    return list.map(t => ({ key: t.key, label: t.label, icon: t.icon }));
  }

  function editableTopicsFor(personId){
    if (!topicStore[personId] || !topicStore[personId].length){
      topicStore[personId] = topicsFor(personId);
    }
    return topicStore[personId];
  }

  let topicStore = loadTopicStore();

  /* ================= Daily leaves & lifetime ratings ================= */
  function findEarliestRatingDate(){
    let earliest = null;
    try {
      for (let i = 0; i < localStorage.length; i++){
        const key = localStorage.key(i);
        if (!key || !key.startsWith(RATING_KEY_V3)) continue;
        const date = key.slice(RATING_KEY_V3.length, RATING_KEY_V3.length + 10);
        if (!parseDayKey(date)) continue;
        if (!earliest || date < earliest) earliest = date;
      }
    } catch (err) { /* private mode */ }
    return earliest;
  }

  function ensureStartDate(){
    if (startDate && parseDayKey(startDate)) return startDate;
    let stored = null;
    try { stored = localStorage.getItem(START_KEY); } catch (err) { /* private mode */ }
    if (!parseDayKey(stored)){
      stored = findEarliestRatingDate() || todayKey();
      try { localStorage.setItem(START_KEY, stored); } catch (err) { /* private mode */ }
    }
    startDate = stored;
    return startDate;
  }

  function dateList(){
    const start = ensureStartDate();
    const today = todayKey();
    if (today < start){
      startDate = today;
      try { localStorage.setItem(START_KEY, today); } catch (err) { /* private mode */ }
      return [today];
    }
    const list = [];
    const d = parseDayKey(start);
    if (!d) return [today];
    const end = parseDayKey(today);
    while (d <= end && list.length < 3660){
      list.push(todayKey(d));
      d.setDate(d.getDate() + 1);
    }
    return list.length ? list : [today];
  }

  function migrateLegacyRatings(){
    const date = todayKey();
    try {
      if (localStorage.getItem(MIGRATED_KEY) === "1") return;
      FAMILY_ORDER.forEach(fromId => {
        FAMILY_ORDER.forEach(toId => {
          if (fromId === toId) return;
          const old = localStorage.getItem(`${RATING_KEY_V2}${fromId}.${toId}`);
          if (!old) return;
          const key = `${RATING_KEY_V3}${date}.${fromId}.${toId}`;
          if (!localStorage.getItem(key)) localStorage.setItem(key, old);
        });
      });
      localStorage.setItem(MIGRATED_KEY, "1");
    } catch (err) { /* private mode */ }
  }

  function ratingGet(fromId, toId, date){
    const day = date || todayKey();
    try {
      const raw = localStorage.getItem(`${RATING_KEY_V3}${day}.${fromId}.${toId}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const scores = parsed && parsed.scores ? parsed.scores : parsed;
      if (!scores || typeof scores !== "object") return null;
      return scores;
    } catch (err) { return null; }
  }

  function ratingSet(fromId, toId, scores, date){
    const day = date || todayKey();
    try {
      localStorage.setItem(`${RATING_KEY_V3}${day}.${fromId}.${toId}`, JSON.stringify({ scores, at: Date.now() }));
    } catch (err) { /* private mode */ }
  }

  function maxLeavesPerRater(personId){
    return topicsFor(personId).length * LEAF_MAX;
  }

  function ratingLeaves(fromId, toId, date){
    const scores = ratingGet(fromId, toId, date);
    if (!scores) return null;
    return topicsFor(toId).reduce((sum, t) => {
      const value = Number(scores[t.key]);
      return sum + (Number.isFinite(value) ? clampLeaves(value) : 0);
    }, 0);
  }

  function dailyTopicLeaves(personId, topicKey, date){
    let total = 0;
    let count = 0;
    FAMILY_ORDER.forEach(fromId => {
      if (fromId === personId) return;
      const scores = ratingGet(fromId, personId, date);
      if (!scores) return;
      const value = Number(scores[topicKey]);
      if (!Number.isFinite(value)) return;
      total += clampLeaves(value);
      count++;
    });
    return count ? Math.round(total / count) : 0;
  }

  function dailyLeaves(personId, date){
    return topicsFor(personId).reduce((sum, t) => sum + dailyTopicLeaves(personId, t.key, date), 0);
  }

  function ratedToday(personId){
    return FAMILY_ORDER.filter(fromId => fromId !== personId && ratingGet(fromId, personId)).length;
  }

  function ratedOnDay(personId, date){
    return FAMILY_ORDER.some(fromId => fromId !== personId && ratingGet(fromId, personId, date) !== null);
  }

  function leafStats(personId){
    const topics = topicsFor(personId);
    const dates = dateList();
    const today = todayKey();
    let earned = 0;
    let todayEarned = 0;
    let ratedDays = 0;
    const byTopic = {};
    topics.forEach(t => { byTopic[t.key] = 0; });

    dates.forEach(date => {
      topics.forEach(t => {
        const value = dailyTopicLeaves(personId, t.key, date);
        byTopic[t.key] += value;
        earned += value;
        if (date === today) todayEarned += value;
      });
      /* Blank days (nobody rated this person) are skipped entirely, so they
         neither add leaves nor drag the lifetime percentage down. */
      if (ratedOnDay(personId, date)) ratedDays++;
    });

    const possiblePerDay = topics.length * LEAF_MAX;
    const possible = possiblePerDay * ratedDays;
    const todayPossible = possiblePerDay;
    const pct = possible > 0
      ? Math.max(0, Math.min(100, Math.round((earned / possible) * 100)))
      : 0;
    const todayPct = todayPossible > 0
      ? Math.max(0, Math.min(100, Math.round((todayEarned / todayPossible) * 100)))
      : 0;

    return {
      earned, possible, pct,
      ratedBy: ratedToday(personId),
      days: dates.length,
      possiblePerDay,
      todayEarned, todayPossible, todayPct,
      ratedDays,
      byTopic
    };
  }

  function topicTotals(personId, topicKey){
    const dates = dateList();
    let total = 0;
    dates.forEach(date => { total += dailyTopicLeaves(personId, topicKey, date); });

    const by = [];
    FAMILY_ORDER.filter(id => id !== personId).forEach(fromId => {
      const scores = ratingGet(fromId, personId);
      if (!scores) return;
      const value = Number(scores[topicKey]);
      if (!Number.isFinite(value)) return;
      by.push({ fromId, leaves: clampLeaves(value) });
    });

    return { total, by, max: LEAF_MAX * dates.length };
  }

  function gardenHealth(){
    const totalPct = FAMILY_ORDER.reduce((sum, id) => sum + leafStats(id).pct, 0);
    return Math.round(totalPct / FAMILY_ORDER.length);
  }

  function gardenTotals(){
    return FAMILY_ORDER.reduce((acc, id) => {
      const stats = leafStats(id);
      acc.earned += stats.earned;
      acc.possible += stats.possible;
      return acc;
    }, { earned: 0, possible: 0 });
  }

  migrateLegacyRatings();
  ensureStartDate();

  function renderFamilyChips(person){
    const received = FAMILY_ORDER
      .filter(id => id !== person.id)
      .map(id => ({ fromId: id, leaves: ratingLeaves(id, person.id) }))
      .filter(r => r.leaves !== null);
    if (!received.length){
      familyScores.hidden = true;
      familyChips.innerHTML = "";
      return;
    }
    const perRater = maxLeavesPerRater(person.id);
    familyScores.hidden = false;
    familyChips.innerHTML = received.map(r => {
      const from = PERSON_BY_ID[r.fromId];
      return `<span class="family-chip" title="${from.name} gave ${fmtLeaves(r.leaves)} of ${perRater} leaves today">
        <span class="family-chip-face"><span class="avatar">${avatarSVG(from.av)}</span></span>
        ${from.name} <b>${fmtLeaves(r.leaves)}</b><i>/${perRater}</i>
      </span>`;
    }).join("");
  }

  function renderTopicBreakdown(person, stats){
    const topics = topicsFor(person.id);
    tbSub.textContent = `Today ${fmtLeaves(stats.todayEarned)}/${stats.todayPossible} · ${stats.ratedBy}/${RATER_COUNT} family`;
    if (!topics.length){
      tbRows.innerHTML = '<p class="tb-empty">No leaf categories yet. Open the control panel to add one.</p>';
      return;
    }
    tbRows.innerHTML = topics.map(t => {
      const totals = topicTotals(person.id, t.key);
      const pct = totals.max > 0
        ? Math.max(0, Math.min(100, Math.round((totals.total / totals.max) * 100)))
        : 0;
      const tier = tierForPercent(pct);
      const title = totals.by.length
        ? `Today: ${totals.by.map(b => `${PERSON_BY_ID[b.fromId].name} ${fmtLeaves(b.leaves)}`).join(" · ")}`
        : "No family leaves today yet";
      return `<div class="tb-row" title="${escapeHtml(title)}">
        <span class="tb-label">${topicIcon(t.icon)}<span>${escapeHtml(t.label)}</span></span>
        <span class="tb-meter" data-tier="${tier}"><span style="width:${pct}%"></span></span>
        <span class="tb-value"><b>${fmtLeaves(totals.total)}</b><i>/${totals.max}</i></span>
      </div>`;
    }).join("");
  }

  function renderGiveSection(person, freshId){
    giveNote.textContent = `As ${person.name}`;
    giveGrid.innerHTML = FAMILY_ORDER.filter(id => id !== person.id).map(id => {
      const target = PERSON_BY_ID[id];
      const leaves = ratingLeaves(person.id, id);
      const cls = "give-card" + (leaves !== null ? " has-score" : "") + (id === freshId ? " just-gave" : "");
      return `<button class="${cls}" data-give="${id}" type="button" aria-label="Give leaves to ${target.name} today">
        <span class="give-avatar"><span class="avatar">${avatarSVG(target.av)}</span></span>
        <span class="give-name">${target.name}</span>
        <span class="give-status">${leaves !== null ? `You gave ${fmtLeaves(leaves)} today` : "Tap to give leaves"}</span>
      </button>`;
    }).join("");
    closeRatePanel();
  }

  function closeRatePanel(){
    rateToken++;
    activeGive = null;
    draft = null;
    ratePanel.hidden = true;
    ratePanel.innerHTML = "";
    giveGrid.querySelectorAll(".give-card.active").forEach(card => card.classList.remove("active"));
  }

  function ratingTotal(topics, scores){
    return topics.reduce((sum, t) => {
      const value = Number(scores[t.key]);
      return sum + (Number.isFinite(value) ? clampLeaves(value) : 0);
    }, 0);
  }

  function ratingHint(target, topics, scores){
    if (!topics.length) return "No categories yet · open the control panel";
    const total = ratingTotal(topics, scores);
    const n = topics.length;
    return `${fmtLeaves(total)} leaves today across ${n} ${n === 1 ? "kind" : "kinds"} · max ${n * LEAF_MAX}`;
  }

  function leafGaugePosition(value){
    return ((clampLeaves(value) - LEAF_MIN) / (LEAF_MAX - LEAF_MIN)) * 100;
  }

  function leafTone(value){
    if (value < 0) return "neg";
    if (value === 0) return "zero";
    return "pos";
  }

  function renderRatePanel(target){
    const topics = topicsFor(target.id);
    ratePanel.innerHTML = `
      <div class="rate-top">
        <div class="rate-who">
          <span class="rate-face"><span class="avatar">${avatarSVG(target.av)}</span></span>
          <span><b>${target.name}</b><small>Today’s leaves · ${topics.length} ${topics.length === 1 ? "kind" : "kinds"} to score</small></span>
        </div>
        <button class="rate-close" type="button" data-rate-close aria-label="Close rating">×</button>
      </div>
      ${topics.map(t => {
        const value = clampLeaves(draft[t.key] || 0);
        return `<div class="rate-row" data-topic="${t.key}" data-tone="${leafTone(value)}">
          <div class="rate-row-top">
            <span class="rate-topic">${topicIcon(t.icon)} <span class="rate-topic-text">${escapeHtml(t.label)}</span></span>
            <div class="leaf-control">
              <button class="leaf-step" type="button" data-step="-1" aria-label="One less leaf for ${escapeHtml(t.label)}">−</button>
              <span class="leaf-count" data-leaf-count data-tone="${leafTone(value)}"><b>${fmtLeaves(value)}</b><small>${Math.abs(value) === 1 ? "leaf" : "leaves"}</small></span>
              <button class="leaf-step" type="button" data-step="1" aria-label="One more leaf for ${escapeHtml(t.label)}">+</button>
            </div>
          </div>
          <div class="leaf-gauge" data-leaf-gauge style="--pos:${leafGaugePosition(value).toFixed(1)}%"><span class="leaf-gauge-marker"></span></div>
        </div>`;
      }).join("")}
      <p class="rate-note">Each kind can earn up to 10 leaves a day. Family ratings are averaged into today’s leaves.</p>
      <div class="rate-foot">
        <span class="rate-hint" id="rateHint">${ratingHint(target, topics, draft)}</span>
        <button class="btn btn-primary rate-send" type="button" data-rate-send ${topics.length ? "" : "disabled"}>Send leaves</button>
      </div>`;
  }

  function updateRateUI(target){
    const topics = topicsFor(target.id);
    ratePanel.querySelectorAll(".rate-row").forEach(row => {
      const value = clampLeaves(draft[row.dataset.topic] || 0);
      const count = row.querySelector("[data-leaf-count]");
      if (count){
        count.dataset.tone = leafTone(value);
        count.innerHTML = `<b>${fmtLeaves(value)}</b><small>${Math.abs(value) === 1 ? "leaf" : "leaves"}</small>`;
      }
      row.dataset.tone = leafTone(value);
      const gauge = row.querySelector("[data-leaf-gauge]");
      if (gauge) gauge.style.setProperty("--pos", leafGaugePosition(value).toFixed(1) + "%");
      row.querySelectorAll("[data-step]").forEach(btn => {
        const delta = Number(btn.dataset.step) || 0;
        btn.disabled = delta < 0 ? value <= LEAF_MIN : value >= LEAF_MAX;
      });
    });
    const hint = ratePanel.querySelector("#rateHint");
    if (hint) hint.textContent = ratingHint(target, topics, draft);
    const send = ratePanel.querySelector("[data-rate-send]");
    if (send) send.disabled = !topics.length;
  }

  function openRatePanel(target){
    rateToken++;
    activeGive = target.id;
    const stored = ratingGet(currentPerson.id, target.id) || {};
    draft = {};
    topicsFor(target.id).forEach(t => { draft[t.key] = clampLeaves(stored[t.key] || 0); });
    renderRatePanel(target);
    ratePanel.hidden = false;
    giveGrid.querySelectorAll(".give-card").forEach(card => {
      card.classList.toggle("active", card.dataset.give === target.id);
    });
    if (!REDUCED){
      window.setTimeout(() => {
        try { ratePanel.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (err) {}
      }, 60);
    }
  }

  function sendRating(){
    if (!draft || !activeGive || !currentPerson) return;
    const targetId = activeGive;
    const target = PERSON_BY_ID[targetId];
    const topics = topicsFor(targetId);
    if (!target || !topics.length) return;

    const clean = {};
    topics.forEach(t => { clean[t.key] = clampLeaves(draft[t.key] || 0); });
    ratingSet(currentPerson.id, targetId, clean);
    const leaves = ratingLeaves(currentPerson.id, targetId);
    const token = ++rateToken;

    const send = ratePanel.querySelector("[data-rate-send]");
    const hint = ratePanel.querySelector("#rateHint");
    if (send){ send.textContent = "Sent 🍃"; send.classList.add("sent"); send.disabled = true; }
    if (hint) hint.textContent = `${target.name} got ${fmtLeaves(leaves)} leaves from ${currentPerson.name}`;
    ratePanel.querySelectorAll("button").forEach(btn => { btn.disabled = true; });

    updateGardenMood();
    sfx("bloom");

    window.setTimeout(() => {
      if (token !== rateToken || !currentPerson) return;
      renderGiveSection(currentPerson, targetId);
    }, REDUCED ? 700 : 1350);
  }

  function scoreMoodFor(value){
    if (value <= 0) return "Dry";
    if (value < 50) return "Thirsty";
    if (value < 75) return "Growing";
    return "Lush";
  }

  function showProfiles(groupKey){
    const group = PEOPLE[groupKey];
    currentGroup = groupKey;
    groupBadgeText.textContent = group.label;
    profileGrid.innerHTML = group.people.map(p => {
      const stats = leafStats(p.id);
      const tier = tierForPercent(stats.pct);
      const todayTier = tierForPercent(stats.todayPct);
      const locked = isLocked(p.id);
      return `<div class="profile-card-wrap">
        <div class="profile-tools">
          <button class="profile-tool" type="button" data-progress-profile="${p.id}" aria-label="View ${p.name}'s leaf progress graph" title="Leaf progress graph">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V4"/><path d="M4 20h16"/><path d="m7 15 4-4 3 2 5-6"/></svg>
          </button>
          <button class="profile-tool${locked ? " is-locked" : ""}" type="button" data-lock-profile="${p.id}" aria-label="${locked ? "Change" : "Set"} ${p.name}'s 4-digit password" title="${locked ? "Password on · change or remove" : "Set a 4-digit password"}">
            ${lockSvg()}
          </button>
        </div>
        <button class="profile-card" data-profile="${p.id}" type="button" aria-label="${p.name}, ${p.role}, ${stats.pct} percent lifetime, ${locked ? "password protected" : "no password"}">
          <span class="profile-avatar">
            <span class="avatar-decor" aria-hidden="true">${avatarDecorMarkup(stats.pct)}</span>
            <span class="avatar">${avatarSVG(p.av)}</span>
          </span>
          <span class="profile-name">${p.name}</span>
          <span class="profile-role">${p.role}</span>
          ${locked ? `<span class="profile-lock-tag">${lockSvg()}<span>PIN locked</span></span>` : ""}
          <span class="profile-leaves" data-tier="${tier}">${stats.pct}% · ${fmtCount(stats.earned)} / ${stats.possible} lifetime</span>
          <span class="profile-today" data-tier="${todayTier}">Today ${fmtLeaves(stats.todayEarned)} / ${stats.todayPossible}</span>
          <span class="profile-cta">Open profile ${arrow}</span>
        </button>
      </div>`;
    }).join("");
  }

  function resetScore(){
    window.clearTimeout(scoreTimer);
    window.cancelAnimationFrame(scoreRaf);
    scoreFill.style.width = "0%";
    scoreNumber.textContent = "0";
    scoreBlock.classList.remove("done");
    scoreTrack.setAttribute("aria-valuenow", "0");
  }

  function animateScore(){
    resetScore();
    const target = scoreValue;
    if (REDUCED){
      scoreFill.style.width = target + "%";
      scoreNumber.textContent = target;
      scoreTrack.setAttribute("aria-valuenow", target);
      scoreBlock.classList.add("done");
      return;
    }
    scoreTimer = window.setTimeout(() => {
      scoreFill.style.width = target + "%";
      scoreTrack.setAttribute("aria-valuenow", target);
      const start = performance.now();
      const duration = 1150;
      const tick = (now) => {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        scoreNumber.textContent = Math.round(target * eased);
        if (p < 1){
          scoreRaf = window.requestAnimationFrame(tick);
        } else {
          scoreNumber.textContent = target;
          scoreBlock.classList.add("done");
        }
      };
      scoreRaf = window.requestAnimationFrame(tick);
    }, 220);
  }

  function showBioSaved(){
    window.clearTimeout(savedTimer);
    bioSaved.classList.add("show");
    savedTimer = window.setTimeout(() => bioSaved.classList.remove("show"), 1500);
  }

  function renderProfileStats(person){
    const stats = leafStats(person.id);
    const tier = tierForPercent(stats.pct);
    scoreValue = stats.pct;
    scoreBlock.dataset.tier = tier;
    scoreNote.textContent = `${fmtCount(stats.earned)} of ${stats.possible} lifetime · day ${stats.days}`;
    scoreToday.textContent = `Today ${fmtLeaves(stats.todayEarned)} / ${stats.todayPossible} · ${stats.todayPct}%`;
    scoreToday.dataset.tier = tierForPercent(stats.todayPct);
    scoreMood.textContent = scoreMoodFor(stats.pct);
    scoreMood.dataset.tier = tier;
    scoreTrack.setAttribute("aria-valuetext", `${stats.pct} percent of lifetime leaves, ${stats.todayPct} percent today`);
    helloDecor.innerHTML = avatarDecorMarkup(stats.pct);
    renderHelloTools(person);
    renderTopicBreakdown(person, stats);
    renderFamilyChips(person);
  }

  function showProfileCard(person){
    currentPerson = person;
    const group = PEOPLE[currentGroup];

    helloFace.innerHTML = avatarSVG(person.av);
    helloName.textContent = person.name;
    helloGroup.textContent = `${group.label} · ${person.role}`;

    renderProfileStats(person);
    resetScore();
    renderGiveSection(person);

    const stored = bioGet(person.id);
    bioText.textContent = stored === null ? person.quote : stored;
    bioText.dataset.placeholder = `Write something about ${person.name}…`;
    bioText.scrollTop = 0;
    bioSaved.classList.remove("show");
  }

  function renderHelloTools(person){
    const lockBtn = document.querySelector("[data-lock-current]");
    if (!lockBtn) return;
    const locked = isLocked(person.id);
    const label = lockBtn.querySelector("span");
    if (label) label.textContent = locked ? "Password on" : "Password";
    lockBtn.classList.toggle("is-locked", locked);
    lockBtn.title = locked
      ? "This profile has a 4-digit PIN. Click to change or remove it."
      : "Set a 4-digit PIN for this profile.";
    lockBtn.setAttribute("aria-label", lockBtn.title);
  }

  function swapScreen(toName){
    const from = document.getElementById("screen-" + currentScreen);
    const to = document.getElementById("screen-" + toName);
    if (!from || !to) return;
    if (currentScreen === "hello" && toName !== "hello"){
      resetScore();
      closeRatePanel();
    }

    from.classList.remove("active");
    from.setAttribute("aria-hidden", "true");
    to.classList.add("active");
    to.removeAttribute("aria-hidden");
    currentScreen = toName;

    if (toName === "profiles" && currentGroup){
      showProfiles(currentGroup);
    }
    if (toName === "hello"){
      window.requestAnimationFrame(animateScore);
    }
  }

  function go(toName, immediate){
    if (toName === currentScreen) return;
    if (!immediate && performance.now() < busyUntil) return;

    const reduced = REDUCED;
    if (reduced || immediate){
      swapScreen(toName);
      return;
    }

    busyUntil = performance.now() + 620;
    sfx("whoosh");
    const wipe = document.getElementById("wipe");
    wipe.classList.remove("run");
    void wipe.offsetWidth;
    wipe.classList.add("run");

    window.setTimeout(() => swapScreen(toName), 430);
    window.setTimeout(() => wipe.classList.remove("run"), 1000);
  }

  /* ================= Whole-garden weather ================= */
  const MOOD_CLASSES = ["mood-zero", "mood-dry", "mood-ok", "mood-lush"];
  const MOOD_TEXT = {
    zero: "The garden is dry and yellow. Give today’s leaves to wake it up.",
    dry: "The garden is thirsty. A few leaves today will bring the green back.",
    ok: "The garden is growing back. Keep the leaves coming.",
    lush: "The garden is lush and blooming. Beautiful work, family!"
  };

  const CROWN_SVG = `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d="M5.5 10.5 11 15l5-8.5 5 8.5 5.5-4.5-2.4 13H7.9L5.5 10.5Z" fill="#ffd166" stroke="#123a26" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="5.5" cy="9.4" r="2.3" fill="#fff3bc" stroke="#123a26" stroke-width="1.6"/>
    <circle cx="16" cy="5.9" r="2.3" fill="#fff3bc" stroke="#123a26" stroke-width="1.6"/>
    <circle cx="26.5" cy="9.4" r="2.3" fill="#fff3bc" stroke="#123a26" stroke-width="1.6"/>
    <path d="M9.5 27.2h13" stroke="#123a26" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;

  const CROWN_SPROUT = `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d="M16 28V13" stroke="#2f7d4d" stroke-width="2" stroke-linecap="round"/>
    <path d="M16 19c0-5 3.6-8.4 9-8.8.4 6.2-3.6 9.6-9 8.8Z" fill="#c9f2a6" stroke="#2f7d4d" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M16 16c0-3.6-2.6-6.2-6.5-6.4-.3 4.6 2.6 7 6.5 6.4Z" fill="#a9e88f" stroke="#2f7d4d" stroke-width="1.6" stroke-linejoin="round"/>
  </svg>`;

  function renderCrownCard(){
    if (!crownCard) return;
    const ranked = FAMILY_ORDER.map(id => ({ id, stats: leafStats(id) }));
    ranked.sort((a, b) =>
      b.stats.pct - a.stats.pct ||
      b.stats.earned - a.stats.earned ||
      b.stats.todayEarned - a.stats.todayEarned
    );
    const best = ranked[0];
    const champion = best && best.stats.earned > 0;
    crownCard.hidden = false;
    crownCard.classList.toggle("is-empty", !champion);

    if (!champion){
      crownCard.disabled = true;
      crownCard.removeAttribute("data-crown-open");
      crownCard.removeAttribute("title");
      crownCard.setAttribute("aria-label", "No garden champion yet. Give the first leaves to crown someone.");
      crownCard.innerHTML = `
        <span class="crown-medal" aria-hidden="true">${CROWN_SVG}</span>
        <span class="crown-face crown-face--empty" aria-hidden="true">${CROWN_SPROUT}</span>
        <span class="crown-copy">
          <span class="crown-kicker">Best of the garden</span>
          <span class="crown-name">No champion yet</span>
          <span class="crown-sub">The first leaves will crown someone</span>
        </span>
        <span class="crown-score">
          <span class="crown-pct"><b>—</b></span>
          <small>waiting</small>
        </span>`;
      return;
    }

    const person = PERSON_BY_ID[best.id];
    const group = Object.values(PEOPLE).find(g => g.people.some(p => p.id === person.id));
    crownCard.disabled = false;
    crownCard.dataset.crownOpen = person.id;
    crownCard.title = `Open ${person.name}’s profile`;
    crownCard.setAttribute("aria-label", `Best of the garden: ${person.name}, ${best.stats.pct} percent lifetime. Open ${person.name}’s profile.`);
    crownCard.innerHTML = `
      <span class="crown-medal" aria-hidden="true">${CROWN_SVG}</span>
      <span class="crown-face"><span class="avatar">${avatarSVG(person.av)}</span></span>
      <span class="crown-copy">
        <span class="crown-kicker">Best of the garden</span>
        <span class="crown-name">${escapeHtml(person.name)}</span>
        <span class="crown-sub">${escapeHtml(group ? group.label : "")} · ${escapeHtml(person.role)}</span>
      </span>
      <span class="crown-score">
        <span class="crown-pct"><b>${best.stats.pct}</b><i>%</i></span>
        <small>${fmtCount(best.stats.earned)} / ${best.stats.possible} leaves</small>
      </span>`;
  }

  function updateGardenMood(){
    const health = gardenHealth();
    const totals = gardenTotals();
    const mood = health <= 0 ? "zero" : health < 50 ? "dry" : health < 75 ? "ok" : "lush";
    const tier = tierForPercent(health);

    document.body.classList.remove(...MOOD_CLASSES);
    document.body.classList.add("mood-" + mood);

    renderCrownCard();

    if (!gardenWeather) return;
    gardenWeather.dataset.tier = tier;
    gardenPct.textContent = health;
    gardenFill.style.width = health + "%";
    gardenTrack.setAttribute("aria-valuenow", health);
    gardenTrack.setAttribute("aria-valuetext", `${health} percent, ${MOOD_TEXT[mood]}`);
    gardenMood.textContent = MOOD_TEXT[mood];
    gardenLeaves.textContent = `${fmtCount(totals.earned)} / ${totals.possible} lifetime`;
  }

  /* ================= Progress graph ================= */
  const PROGRESS_COLORS = ["#4f9f68", "#dfa92f", "#d9799a", "#4f86c6", "#8b6cc9", "#e2763f", "#2f8f8a", "#b58a3a"];

  function progressColor(index){
    return PROGRESS_COLORS[index % PROGRESS_COLORS.length];
  }

  function historyFor(personId, rangeDays){
    const allDates = dateList();
    const selected = rangeDays === "all"
      ? allDates.slice()
      : allDates.slice(-Math.max(1, Number(rangeDays) || 1));
    const topics = topicsFor(personId);
    const priorDates = allDates.slice(0, Math.max(0, allDates.length - selected.length));
    const cumulative = {};
    topics.forEach(t => { cumulative[t.key] = 0; });
    priorDates.forEach(date => {
      topics.forEach(t => { cumulative[t.key] += dailyTopicLeaves(personId, t.key, date); });
    });

    const daily = [];
    const running = [];
    selected.forEach(date => {
      const values = {};
      let total = 0;
      topics.forEach(t => {
        const value = dailyTopicLeaves(personId, t.key, date);
        values[t.key] = value;
        total += value;
        cumulative[t.key] += value;
      });
      daily.push({ date, values, total });
      const runningValues = {};
      topics.forEach(t => { runningValues[t.key] = cumulative[t.key]; });
      running.push({
        date,
        values: runningValues,
        total: topics.reduce((sum, t) => sum + cumulative[t.key], 0)
      });
    });

    return { topics, dates: selected, daily, running, allDates };
  }

  function niceScale(min, max, count){
    let lo = Math.min(min, max);
    let hi = Math.max(min, max);
    if (lo === hi){
      if (lo === 0) hi = 10;
      else { lo = Math.min(0, lo); hi = Math.max(0, hi); }
    }
    if (hi - lo < 1) hi = lo + 1;
    const rough = (hi - lo) / Math.max(1, count);
    const mag = Math.pow(10, Math.floor(Math.log10(rough)));
    const norm = rough / mag;
    const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
    const niceMin = Math.floor(lo / step) * step;
    const niceMax = Math.ceil(hi / step) * step;
    const ticks = [];
    for (let v = niceMin; v <= niceMax + step / 2; v += step){
      ticks.push(Math.round(v * 1000) / 1000);
    }
    return { min: niceMin, max: niceMax, step, ticks };
  }

  function buildProgressChart(history, mode, hidden){
    const data = mode === "daily" ? history.daily : history.running;
    if (!data.length || !history.topics.length){
      return '<p class="progress-empty">No leaf categories yet. Open the control panel to add a kind of leaf.</p>';
    }

    const W = 760, H = 320;
    const m = { l: 48, r: 18, t: 22, b: 42 };
    const plotW = W - m.l - m.r;
    const plotH = H - m.t - m.b;
    const visible = history.topics
      .map((t, i) => ({ ...t, color: progressColor(i) }))
      .filter(t => !hidden.has(t.key));

    const series = visible.map(t => ({
      key: t.key,
      label: t.label,
      color: t.color,
      width: 2.4,
      values: data.map(d => d.values[t.key])
    }));
    series.push({
      key: "__total",
      label: "Total",
      color: "#143a26",
      width: 3.8,
      values: data.map(d => d.total)
    });

    const allValues = series.reduce((acc, s) => acc.concat(s.values), []);
    let lo = Math.min(0, ...allValues);
    let hi = Math.max(0, ...allValues);
    if (mode === "daily") hi = Math.max(hi, history.topics.length * LEAF_MAX);
    const scale = niceScale(lo, hi, 4);
    const xAt = i => m.l + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
    const yAt = v => m.t + ((scale.max - v) / (scale.max - scale.min || 1)) * plotH;

    const parts = [];
    parts.push(`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(mode === "daily" ? "Daily leaves for each kind" : "Running leaf totals for each kind")}">`);

    scale.ticks.forEach(v => {
      const y = yAt(v);
      parts.push(`<line x1="${m.l}" y1="${y.toFixed(1)}" x2="${W - m.r}" y2="${y.toFixed(1)}" stroke="#123a26" stroke-opacity="${v === 0 ? ".28" : ".12"}" stroke-width="${v === 0 ? "1.6" : "1"}"/>`);
      parts.push(`<text x="${m.l - 9}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" class="chart-tick">${v}</text>`);
    });

    if (mode === "daily"){
      const cap = history.topics.length * LEAF_MAX;
      const cy = yAt(cap);
      if (cy >= m.t && cy <= m.t + plotH){
        parts.push(`<line x1="${m.l}" y1="${cy.toFixed(1)}" x2="${W - m.r}" y2="${cy.toFixed(1)}" stroke="#2f8f59" stroke-opacity=".5" stroke-width="1.4" stroke-dasharray="7 5"/>`);
        parts.push(`<text x="${W - m.r}" y="${(cy - 6).toFixed(1)}" text-anchor="end" class="chart-cap">daily max ${cap}</text>`);
      }
    }

    const total = series[series.length - 1];
    const baseY = yAt(0);
    const area = `M ${xAt(0).toFixed(1)} ${baseY.toFixed(1)} L ${total.values.map((v, i) => `${xAt(i).toFixed(1)} ${yAt(v).toFixed(1)}`).join(" L ")} L ${xAt(data.length - 1).toFixed(1)} ${baseY.toFixed(1)} Z`;
    parts.push(`<path d="${area}" fill="#143a26" fill-opacity=".06"/>`);

    series.forEach((s, si) => {
      const path = s.values.map((v, i) => `${i ? "L" : "M"} ${xAt(i).toFixed(1)} ${yAt(v).toFixed(1)}`).join(" ");
      parts.push(`<path d="${path}" fill="none" stroke="${s.color}" stroke-width="${s.width}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" ${s.key === "__total" ? "" : 'stroke-opacity=".92"'}/>`);
      const pointR = data.length > 18 ? 2.1 : 3.3;
      s.values.forEach((v, i) => {
        const d = data[i];
        parts.push(`<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(v).toFixed(1)}" r="${pointR}" fill="${s.color}" stroke="#fffdf4" stroke-width="1.3"><title>${escapeHtml(fmtDayLong(d.date))} · ${escapeHtml(s.label)} ${fmtLeaves(v)} leaves</title></circle>`);
      });
      if (si === series.length - 1){
        parts.push(`<circle cx="${xAt(data.length - 1).toFixed(1)}" cy="${yAt(s.values[s.values.length - 1]).toFixed(1)}" r="5.2" fill="#fffdf4" stroke="#143a26" stroke-width="3"/>`);
      }
    });

    const labelIndexes = new Set();
    if (data.length <= 8){
      data.forEach((_, i) => labelIndexes.add(i));
    } else {
      [0, Math.round((data.length - 1) / 4), Math.round((data.length - 1) / 2), Math.round((data.length - 1) * 3 / 4), data.length - 1]
        .forEach(i => labelIndexes.add(i));
    }
    labelIndexes.forEach(i => {
      parts.push(`<text x="${xAt(i).toFixed(1)}" y="${H - 14}" text-anchor="middle" class="chart-date">${escapeHtml(fmtDayShort(data[i].date))}</text>`);
    });

    parts.push("</svg>");
    return parts.join("");
  }

  function renderProgressLegend(history){
    const topicItems = history.topics.map((t, i) => {
      const off = progressState.hidden.has(t.key);
      return `<button class="legend-item${off ? " off" : ""}" type="button" data-legend="${escapeHtml(t.key)}" aria-pressed="${!off}">
        <i style="background:${progressColor(i)}"></i>${escapeHtml(t.label)}
      </button>`;
    }).join("");
    progressLegend.innerHTML = topicItems + `<span class="legend-item total"><i></i>Total</span>`;
  }

  function renderProgress(){
    if (!progressPersonId) return;
    const person = PERSON_BY_ID[progressPersonId];
    if (!person) return;
    const stats = leafStats(person.id);
    const history = historyFor(person.id, progressState.range);
    let best = { date: null, total: 0 };
    if (stats.ratedDays){
      history.allDates.forEach(date => {
        if (!ratedOnDay(person.id, date)) return;
        const total = dailyLeaves(person.id, date);
        if (best.date === null || total > best.total) best = { date, total };
      });
    }

    progressFace.innerHTML = `<span class="avatar">${avatarSVG(person.av)}</span>`;
    progressTitle.textContent = `${person.name}’s leaf graph`;
    progressSub.textContent = `Since ${fmtDayLong(ensureStartDate())} · day ${stats.days} · lifetime ${fmtCount(stats.earned)} / ${stats.possible} leaves`;

    progressSummary.innerHTML = [
      { label: "Lifetime", value: `${fmtCount(stats.earned)} / ${stats.possible}`, sub: `${stats.pct}% of possible leaves` },
      { label: "Today", value: `${fmtLeaves(stats.todayEarned)} / ${stats.todayPossible}`, sub: `${stats.todayPct}% today` },
      { label: "Rated days", value: String(stats.ratedDays), sub: `of ${stats.days} days` },
      { label: "Best day", value: best.date ? fmtLeaves(best.total) : "—", sub: best.date ? fmtDayShort(best.date) : "No leaves yet" }
    ].map(item => `<div class="progress-stat"><span>${item.label}</span><b>${item.value}</b><small>${item.sub}</small></div>`).join("");

    progressRange.querySelectorAll("[data-range]").forEach(btn => {
      const value = btn.dataset.range;
      btn.classList.toggle("active", value === "all"
        ? progressState.range === "all"
        : Number(value) === progressState.range);
    });
    progressMode.querySelectorAll("[data-mode]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.mode === progressState.mode);
    });

    renderProgressLegend(history);
    progressChart.innerHTML = buildProgressChart(history, progressState.mode, progressState.hidden);
    progressNote.textContent = progressState.mode === "daily"
      ? "Each line is one kind’s leaves for that day. Blank, unrated days sit at zero and are left out of the lifetime total. The dashed line is the daily maximum."
      : "Each line is one kind’s running total since day one. Blank, unrated days keep the line flat and are left out of the lifetime total.";
  }

  function openProgress(personId){
    if (!PERSON_BY_ID[personId]) return;
    progressPersonId = personId;
    renderProgress();
    progressModal.hidden = false;
    syncBodyScroll();
    const close = progressModal.querySelector(".modal-close");
    if (close) close.focus({ preventScroll: true });
  }

  function closeProgress(){
    progressModal.hidden = true;
    progressPersonId = null;
    syncBodyScroll();
  }

  function requestOpenProgress(personId){
    const person = PERSON_BY_ID[personId];
    if (!person) return;
    if (isLocked(person.id) && !isUnlocked(person.id)){
      openPinModal({
        personId: person.id,
        mode: "unlock",
        onSuccess: () => openProgress(person.id)
      });
      return;
    }
    openProgress(person.id);
  }

  /* ================= Profile locks & 4-digit PIN ================= */
  function syncBodyScroll(){
    const any = !editModal.hidden || !progressModal.hidden || !lockModal.hidden || !pinModal.hidden;
    document.body.classList.toggle("modal-open", any);
  }

  function buildPinPad(){
    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"];
    pinPad.innerHTML = keys.map(key => {
      const soft = key === "clear" || key === "back";
      const label = key === "clear" ? "Clear" : key === "back" ? "⌫" : key;
      const aria = key === "clear" ? "Clear PIN" : key === "back" ? "Delete last digit" : `Digit ${key}`;
      return `<button class="pin-key${soft ? " soft" : ""}" type="button" data-pin-key="${key}" aria-label="${aria}">${label}</button>`;
    }).join("");
  }

  function updatePinDots(){
    [...pinDots.children].forEach((dot, i) => {
      dot.classList.toggle("on", i < pinBuffer.length);
    });
  }

  function pinCopy(){
    if (!pinFlow) return null;
    const name = PERSON_BY_ID[pinFlow.personId].name;
    const stage = pinFlow.stage;
    const mode = pinFlow.mode;
    if (mode === "unlock"){
      return {
        kicker: "Locked profile",
        title: `Enter ${name}’s PIN`,
        sub: "4 digits to open this little garden.",
        step: "Unlock"
      };
    }
    if (mode === "set"){
      return stage === "new"
        ? { kicker: "Profile lock", title: "Create a 4-digit PIN", sub: `Choose a number only ${name}’s family knows.`, step: "Step 1 of 2" }
        : { kicker: "Almost there", title: "Confirm the PIN", sub: "Type the same 4 digits one more time.", step: "Step 2 of 2" };
    }
    if (mode === "change"){
      if (stage === "current") return { kicker: "Change password", title: "Enter current PIN", sub: "First, confirm it’s you.", step: "Step 1 of 3" };
      if (stage === "new") return { kicker: "Change password", title: "Choose a new PIN", sub: "Pick 4 digits you will remember.", step: "Step 2 of 3" };
      return { kicker: "Change password", title: "Confirm the new PIN", sub: "Type the new 4 digits one more time.", step: "Step 3 of 3" };
    }
    return { kicker: "Remove password", title: "Enter current PIN", sub: "Confirm it’s you, then the lock comes off.", step: "Remove" };
  }

  function renderPinState(){
    if (!pinFlow) return;
    const person = PERSON_BY_ID[pinFlow.personId];
    const copy = pinCopy();
    pinFace.innerHTML = `<span class="avatar">${avatarSVG(person.av)}</span>`;
    pinKicker.textContent = copy.kicker;
    pinTitle.textContent = copy.title;
    pinSub.textContent = copy.sub;
    pinStep.textContent = copy.step;
    pinError.textContent = "";
    pinCard.classList.remove("shake");
    updatePinDots();
  }

  function pinFail(message){
    sfx("error");
    pinError.textContent = message;
    pinBuffer = "";
    updatePinDots();
    pinCard.classList.remove("shake");
    void pinCard.offsetWidth;
    pinCard.classList.add("shake");
    window.clearTimeout(pinTimer);
    pinTimer = window.setTimeout(() => {
      pinError.textContent = "";
      pinCard.classList.remove("shake");
    }, 1900);
  }

  function closePinModal(){
    pinSeq++;
    window.clearTimeout(pinTimer);
    pinModal.hidden = true;
    pinFlow = null;
    pinBuffer = "";
    pinCard.classList.remove("shake");
    pinError.textContent = "";
    syncBodyScroll();
  }

  function openPinModal(config){
    pinSeq++;
    pinModal.hidden = false;
    pinFlow = {
      personId: config.personId,
      mode: config.mode,
      stage: config.mode === "set" ? "new" : "current",
      newPin: "",
      onSuccess: config.onSuccess || null
    };
    pinBuffer = "";
    if (!pinPad.children.length) buildPinPad();
    renderPinState();
    syncBodyScroll();
    const first = pinPad.querySelector('[data-pin-key="5"]');
    if (first) first.focus({ preventScroll: true });
  }

  function submitPin(){
    if (!pinFlow || pinBuffer.length !== 4) return;
    const flow = pinFlow;
    const person = PERSON_BY_ID[flow.personId];
    const pin = pinBuffer;

    if (flow.stage === "current"){
      if (hashPin(pin) !== pinStoreGet(flow.personId)){
        pinFail("That PIN doesn’t match. Try again.");
        return;
      }
      if (flow.mode === "unlock"){
        setUnlocked(person.id, true);
        sfx("unlock");
        const done = flow.onSuccess;
        closePinModal();
        if (done) done();
        return;
      }
      if (flow.mode === "remove"){
        pinStoreRemove(person.id);
        setUnlocked(person.id, false);
        sfx("unlock");
        const done = flow.onSuccess;
        closePinModal();
        refreshAfterLockChange();
        if (done) done("Password removed.");
        return;
      }
      flow.stage = "new";
      flow.newPin = "";
      pinBuffer = "";
      renderPinState();
      return;
    }

    if (flow.stage === "new"){
      flow.newPin = pin;
      flow.stage = "confirm";
      pinBuffer = "";
      renderPinState();
      return;
    }

    if (pin !== flow.newPin){
      flow.newPin = "";
      flow.stage = "new";
      renderPinState();
      pinFail("Those PINs didn’t match. Let’s start the new PIN again.");
      return;
    }

    pinStoreSet(person.id, pin);
    setUnlocked(person.id, true);
    sfx("unlock");
    const done = flow.onSuccess;
    const message = flow.mode === "change" ? "Password changed." : "Password set.";
    closePinModal();
    refreshAfterLockChange();
    if (done) done(message);
  }

  function pinPress(key){
    if (!pinFlow || pinModal.hidden) return;
    sfx("pinKey");
    if (key === "clear"){
      pinBuffer = "";
      pinError.textContent = "";
      updatePinDots();
      return;
    }
    if (key === "back"){
      pinBuffer = pinBuffer.slice(0, -1);
      pinError.textContent = "";
      updatePinDots();
      return;
    }
    if (!/^\d$/.test(key) || pinBuffer.length >= 4) return;
    pinBuffer += key;
    pinError.textContent = "";
    updatePinDots();
    if (pinBuffer.length === 4){
      const token = ++pinSeq;
      window.clearTimeout(pinTimer);
      pinTimer = window.setTimeout(() => {
        if (token === pinSeq && pinFlow) submitPin();
      }, 230);
    }
  }

  function refreshAfterLockChange(){
    if (currentPerson && currentScreen === "hello") renderHelloTools(currentPerson);
    if (currentGroup) showProfiles(currentGroup);
  }

  function renderLockSettings(){
    if (!lockPersonId) return;
    const person = PERSON_BY_ID[lockPersonId];
    const locked = isLocked(person.id);
    lockFace.innerHTML = `<span class="avatar">${avatarSVG(person.av)}</span>`;
    lockTitle.textContent = `${person.name}’s password`;
    lockSub.textContent = locked
      ? (isUnlocked(person.id)
        ? "This profile is unlocked for this visit. You can lock it again when you leave."
        : "This profile is locked with a 4-digit PIN.")
      : "No password yet. Add one to keep this profile just for family.";
    lockStatus.innerHTML = `<span class="lock-pill ${locked ? "on" : "off"}">${lockSvg()}${locked ? "Password on" : "No password"}</span>${
      lockNotice ? `<p class="lock-notice">${escapeHtml(lockNotice)}</p>` : ""
    }`;

    const actions = [];
    if (locked){
      actions.push('<button class="btn btn-primary" type="button" data-lock-action="change">Change password</button>');
      actions.push('<button class="btn btn-ghost" type="button" data-lock-action="remove">Remove password</button>');
      if (isUnlocked(person.id)){
        actions.push('<button class="btn btn-ghost" type="button" data-lock-action="locknow">Lock this profile now</button>');
      }
    } else {
      actions.push('<button class="btn btn-primary" type="button" data-lock-action="set">Set a 4-digit password</button>');
    }
    actions.push('<button class="btn btn-ghost" type="button" data-lock-close>Done</button>');
    lockActions.innerHTML = actions.join("");
  }

  function openLockSettings(personId){
    if (!PERSON_BY_ID[personId]) return;
    lockPersonId = personId;
    lockNotice = "";
    renderLockSettings();
    lockModal.hidden = false;
    syncBodyScroll();
    const close = lockModal.querySelector(".modal-close");
    if (close) close.focus({ preventScroll: true });
  }

  function closeLockSettings(){
    lockModal.hidden = true;
    lockPersonId = null;
    lockNotice = "";
    syncBodyScroll();
  }

  function requestOpenProfile(person){
    if (isLocked(person.id) && !isUnlocked(person.id)){
      openPinModal({
        personId: person.id,
        mode: "unlock",
        onSuccess: () => {
          showProfileCard(person);
          go("hello");
        }
      });
      return;
    }
    showProfileCard(person);
    go("hello");
  }

  /* ================= Category control panel ================= */
  function buildIconSelect(){
    editNewIcon.innerHTML = TOPIC_ICON_KEYS.map(key =>
      `<option value="${key}">${escapeHtml(TOPIC_ICON_LABELS[key] || key)}</option>`
    ).join("");
    editNewIcon.value = "sprout";
  }

  function renderEditPeople(){
    editPeople.innerHTML = FAMILY_ORDER.map(id => {
      const person = PERSON_BY_ID[id];
      return `<button class="edit-person${id === editingPerson ? " active" : ""}" type="button" data-edit-person="${id}">
        <span class="ep-face"><span class="avatar">${avatarSVG(person.av)}</span></span>
        <span class="ep-text"><b>${person.name}</b><small>${topicsFor(id).length} ${topicsFor(id).length === 1 ? "kind" : "kinds"}</small></span>
      </button>`;
    }).join("");
  }

  function renderEditTopics(){
    const topics = topicsFor(editingPerson);
    editTopics.innerHTML = topics.map(t => `
      <div class="edit-topic">
        <span class="et-icon">${topicIcon(t.icon)}</span>
        <input class="et-input" type="text" value="${escapeHtml(t.label)}" maxlength="32" data-edit-label="${t.key}" aria-label="Category name for ${escapeHtml(t.label)}" />
        <button class="et-remove" type="button" data-remove-topic="${t.key}" aria-label="Remove ${escapeHtml(t.label)}" title="Remove category" ${topics.length <= 1 ? "disabled" : ""}>×</button>
      </div>`).join("");
  }

  function refreshAfterTopicEdit(){
    updateGardenMood();
    sfx("bloom");
    if (!currentPerson) return;
    window.clearTimeout(liveRefreshTimer);
    liveRefreshTimer = window.setTimeout(() => {
      if (!currentPerson) return;
      closeRatePanel();
      renderProfileStats(currentPerson);
      renderGiveSection(currentPerson);
      animateScore();
    }, 110);
  }

  function openEditPanel(trigger){
    lastEditTrigger = trigger || null;
    let defaultId = FAMILY_ORDER[0];
    if (currentScreen === "hello" && currentPerson) defaultId = currentPerson.id;
    else if (currentGroup && PEOPLE[currentGroup] && PEOPLE[currentGroup].people[0]) defaultId = PEOPLE[currentGroup].people[0].id;
    editingPerson = defaultId;
    if (!editNewIcon.options.length) buildIconSelect();
    editNewLabel.value = "";
    renderEditPeople();
    renderEditTopics();
    editModal.hidden = false;
    document.body.classList.add("editing");
    const close = editModal.querySelector(".edit-close");
    if (close) close.focus({ preventScroll: true });
  }

  function closeEditPanel(){
    editModal.hidden = true;
    document.body.classList.remove("editing");
    if (lastEditTrigger && typeof lastEditTrigger.focus === "function"){
      lastEditTrigger.focus({ preventScroll: true });
    }
    lastEditTrigger = null;
  }

  function saveTopicLabelSoon(){
    window.clearTimeout(topicSaveTimer);
    topicSaveTimer = window.setTimeout(saveTopicStore, 160);
  }

  function setTopicLabel(key, value){
    const list = editableTopicsFor(editingPerson);
    const topic = list.find(t => t.key === key);
    if (!topic) return;
    const clean = value.replace(/\s+/g, " ").slice(0, 32);
    if (!clean.trim()) return;
    topic.label = clean;
    saveTopicLabelSoon();
    refreshAfterTopicEdit();
  }

  function normalizeTopicLabel(input, key){
    const list = editableTopicsFor(editingPerson);
    const topic = list.find(t => t.key === key);
    if (!topic) return;
    const clean = input.value.trim().replace(/\s+/g, " ").slice(0, 32);
    if (!clean){
      input.value = topic.label;
      return;
    }
    topic.label = clean;
    input.value = clean;
    saveTopicStore();
    refreshAfterTopicEdit();
  }

  function addTopic(){
    const label = editNewLabel.value.trim().replace(/\s+/g, " ").slice(0, 32);
    if (!label){
      editNewLabel.focus();
      return;
    }
    const list = editableTopicsFor(editingPerson);
    const base = slugify(label) || "leaf";
    let key = base;
    let n = 2;
    while (list.some(t => t.key === key)) key = base + "-" + (n++);
    list.push({ key, label, icon: editNewIcon.value || "sprout" });
    saveTopicStore();
    editNewLabel.value = "";
    renderEditPeople();
    renderEditTopics();
    refreshAfterTopicEdit();
    editNewLabel.focus();
  }

  function removeTopic(key){
    const list = editableTopicsFor(editingPerson);
    if (list.length <= 1) return;
    const index = list.findIndex(t => t.key === key);
    if (index < 0) return;
    list.splice(index, 1);
    saveTopicStore();
    renderEditPeople();
    renderEditTopics();
    refreshAfterTopicEdit();
  }

  function resetTopics(){
    delete topicStore[editingPerson];
    saveTopicStore();
    renderEditPeople();
    renderEditTopics();
    refreshAfterTopicEdit();
  }

  /* ================= Editable bio ================= */
  function caretToEnd(el){
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    const sel = window.getSelection();
    if (!sel) return;
    sel.removeAllRanges();
    sel.addRange(range);
  }

  bioText.addEventListener("input", () => {
    if (!currentPerson) return;
    let text = bioText.textContent.replace(/\u00a0/g, " ");
    if (text.length > 240){
      text = text.slice(0, 240);
      bioText.textContent = text;
      caretToEnd(bioText);
    }
    bioSet(currentPerson.id, text);
    showBioSaved();
  });

  bioText.addEventListener("paste", (e) => {
    const data = e.clipboardData || window.clipboardData;
    if (!data) return;
    e.preventDefault();
    const plain = data.getData("text/plain").replace(/\r/g, "").slice(0, 240);
    try {
      document.execCommand("insertText", false, plain);
    } catch (err) {
      const sel = window.getSelection();
      if (sel && sel.rangeCount){
        sel.deleteFromDocument();
        const node = document.createTextNode(plain);
        sel.getRangeAt(0).insertNode(node);
        sel.collapseToEnd();
      }
    }
    bioText.dispatchEvent(new Event("input", { bubbles: true }));
  });

  bioText.addEventListener("blur", () => {
    if (!currentPerson) return;
    if (bioText.textContent.trim() === ""){
      bioText.textContent = "";
      bioSet(currentPerson.id, "");
    }
  });

  /* ================= Events ================= */
  document.addEventListener("click", (e) => {
    const openEditBtn = e.target.closest("[data-open-edit]");
    if (openEditBtn){
      openEditPanel(openEditBtn);
      return;
    }

    const editCloseBtn = e.target.closest("[data-edit-close]");
    if (editCloseBtn && editModal.contains(editCloseBtn)){
      closeEditPanel();
      return;
    }

    const editPersonBtn = e.target.closest("[data-edit-person]");
    if (editPersonBtn && editModal.contains(editPersonBtn)){
      editingPerson = editPersonBtn.dataset.editPerson;
      renderEditPeople();
      renderEditTopics();
      return;
    }

    const removeTopicBtn = e.target.closest("[data-remove-topic]");
    if (removeTopicBtn && editModal.contains(removeTopicBtn)){
      removeTopic(removeTopicBtn.dataset.removeTopic);
      return;
    }

    const progressCurrentBtn = e.target.closest("[data-progress-current]");
    if (progressCurrentBtn && currentPerson){
      requestOpenProgress(currentPerson.id);
      return;
    }

    const lockCurrentBtn = e.target.closest("[data-lock-current]");
    if (lockCurrentBtn && currentPerson){
      openLockSettings(currentPerson.id);
      return;
    }

    const progressProfileBtn = e.target.closest("[data-progress-profile]");
    if (progressProfileBtn){
      requestOpenProgress(progressProfileBtn.dataset.progressProfile);
      return;
    }

    const lockProfileBtn = e.target.closest("[data-lock-profile]");
    if (lockProfileBtn){
      openLockSettings(lockProfileBtn.dataset.lockProfile);
      return;
    }

    const progressCloseBtn = e.target.closest("[data-progress-close]");
    if (progressCloseBtn && progressModal.contains(progressCloseBtn)){
      closeProgress();
      return;
    }

    const rangeBtn = e.target.closest("[data-range]");
    if (rangeBtn && progressModal.contains(rangeBtn)){
      const raw = rangeBtn.dataset.range;
      const range = raw === "all" ? "all" : Number(raw);
      if (range === "all" || (Number.isFinite(range) && range > 0)){
        progressState.range = range;
        renderProgress();
      }
      return;
    }

    const modeBtn = e.target.closest("[data-mode]");
    if (modeBtn && progressModal.contains(modeBtn)){
      if (modeBtn.dataset.mode === "daily" || modeBtn.dataset.mode === "total"){
        progressState.mode = modeBtn.dataset.mode;
        renderProgress();
      }
      return;
    }

    const legendBtn = e.target.closest("[data-legend]");
    if (legendBtn && progressModal.contains(legendBtn)){
      const key = legendBtn.dataset.legend;
      if (progressState.hidden.has(key)) progressState.hidden.delete(key);
      else progressState.hidden.add(key);
      renderProgress();
      return;
    }

    const lockCloseBtn = e.target.closest("[data-lock-close]");
    if (lockCloseBtn && lockModal.contains(lockCloseBtn)){
      closeLockSettings();
      return;
    }

    const lockActionBtn = e.target.closest("[data-lock-action]");
    if (lockActionBtn && lockModal.contains(lockActionBtn) && lockPersonId){
      const action = lockActionBtn.dataset.lockAction;
      const personId = lockPersonId;
      if (action === "set" || action === "change" || action === "remove"){
        openPinModal({
          personId,
          mode: action,
          onSuccess: (message) => {
            lockNotice = message || "";
            renderLockSettings();
          }
        });
      } else if (action === "locknow"){
        setUnlocked(personId, false);
        lockNotice = "This profile is locked again. You will need the PIN next time.";
        renderLockSettings();
        refreshAfterLockChange();
      }
      return;
    }

    const pinCloseBtn = e.target.closest("[data-pin-close]");
    if (pinCloseBtn && pinModal.contains(pinCloseBtn)){
      closePinModal();
      return;
    }

    const pinKeyBtn = e.target.closest("[data-pin-key]");
    if (pinKeyBtn && pinModal.contains(pinKeyBtn)){
      pinPress(pinKeyBtn.dataset.pinKey);
      return;
    }

    const crownBtn = e.target.closest("[data-crown-open]");
    if (crownBtn){
      const person = PERSON_BY_ID[crownBtn.dataset.crownOpen];
      if (person){
        sfx("crown");
        const groupKey = Object.keys(PEOPLE).find(key => PEOPLE[key].people.some(p => p.id === person.id));
        if (groupKey) currentGroup = groupKey;
        requestOpenProfile(person);
      }
      return;
    }

    const groupBtn = e.target.closest("[data-group]");
    if (groupBtn){
      showProfiles(groupBtn.dataset.group);
      go("profiles");
      return;
    }

    const profileBtn = e.target.closest("[data-profile]");
    if (profileBtn && currentGroup){
      const person = PEOPLE[currentGroup].people.find(p => p.id === profileBtn.dataset.profile);
      if (person) requestOpenProfile(person);
      return;
    }

    const giveBtn = e.target.closest("[data-give]");
    if (giveBtn && currentPerson){
      const target = PERSON_BY_ID[giveBtn.dataset.give];
      if (target) openRatePanel(target);
      return;
    }

    const stepBtn = e.target.closest("[data-step]");
    if (stepBtn && draft && activeGive && ratePanel.contains(stepBtn)){
      const row = stepBtn.closest(".rate-row");
      if (!row) return;
      const key = row.dataset.topic;
      const delta = Number(stepBtn.dataset.step) || 0;
      draft[key] = clampLeaves((Number(draft[key]) || 0) + delta);
      sfx("step", delta);
      updateRateUI(PERSON_BY_ID[activeGive]);
      return;
    }

    const sendBtn = e.target.closest("[data-rate-send]");
    if (sendBtn && ratePanel.contains(sendBtn)){
      sendRating();
      return;
    }

    const closeBtn = e.target.closest("[data-rate-close]");
    if (closeBtn && ratePanel.contains(closeBtn)){
      closeRatePanel();
      return;
    }

    const goBtn = e.target.closest("[data-go]");
    if (goBtn){
      go(goBtn.dataset.go);
      return;
    }

    const backBtn = e.target.closest("[data-back]");
    if (backBtn){
      go(currentScreen === "hello" ? "profiles" : "welcome");
    }
  });

  editTopics.addEventListener("input", (e) => {
    const input = e.target.closest("[data-edit-label]");
    if (input) setTopicLabel(input.dataset.editLabel, input.value);
  });

  editTopics.addEventListener("change", (e) => {
    const input = e.target.closest("[data-edit-label]");
    if (input) normalizeTopicLabel(input, input.dataset.editLabel);
  });

  editAdd.addEventListener("click", addTopic);
  editReset.addEventListener("click", resetTopics);

  editNewLabel.addEventListener("keydown", (e) => {
    if (e.key === "Enter"){
      e.preventDefault();
      addTopic();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (!pinModal.hidden){
      if (/^\d$/.test(e.key)){
        e.preventDefault();
        pinPress(e.key);
        return;
      }
      if (e.key === "Backspace"){
        e.preventDefault();
        pinPress("back");
        return;
      }
      if (e.key === "Escape"){
        e.preventDefault();
        closePinModal();
        return;
      }
    }
    if (e.key === "Escape"){
      if (!lockModal.hidden){
        closeLockSettings();
        return;
      }
      if (!progressModal.hidden){
        closeProgress();
        return;
      }
      if (!editModal.hidden){
        closeEditPanel();
        return;
      }
      if (!ratePanel.hidden){
        closeRatePanel();
        return;
      }
      if (document.activeElement === bioText){
        bioText.blur();
        return;
      }
      if (currentScreen === "hello") go("profiles");
      else if (currentScreen === "profiles") go("welcome");
    }
  });

  /* Leaf burst on press */
  document.addEventListener("pointerdown", (e) => {
    const btn = e.target.closest("button");
    if (btn && !btn.disabled && !btn.matches(".leaf-step, [data-rate-send], [data-pin-key], [data-crown-open], #soundToggle, [data-intro-skip]")){
      sfx("tap");
    }
    if (REDUCED) return;
    if (!btn) return;
    const x = e.clientX, y = e.clientY;
    const layer = document.getElementById("burstLayer");
    for (let i = 0; i < 7; i++){
      const el = document.createElement("span");
      el.className = "burst-leaf" + (Math.random() < 0.3 ? " petal" : "");
      el.style.left = x + "px";
      el.style.top = y + "px";
      const angle = Math.random() * Math.PI * 2;
      const dist = 26 + Math.random() * 54;
      el.style.setProperty("--dx", (Math.cos(angle) * dist).toFixed(1) + "px");
      el.style.setProperty("--dy", (Math.sin(angle) * dist - 12).toFixed(1) + "px");
      el.style.setProperty("--rot", (Math.random() * 260 - 130).toFixed(0) + "deg");
      el.style.width = (7 + Math.random() * 6).toFixed(1) + "px";
      el.style.height = (10 + Math.random() * 8).toFixed(1) + "px";
      el.addEventListener("animationend", () => el.remove(), { once: true });
      layer.appendChild(el);
    }
  }, { passive: true });

  /* Prevent stuck hidden screens if focus lands inside one */
  document.addEventListener("focusin", (e) => {
    const hiddenScreen = e.target.closest('.screen[aria-hidden="true"]');
    if (hiddenScreen) e.target.blur();
  });

  /* ================= Startup animation ================= */
  const intro = document.getElementById("intro");
  let introTimer = 0;

  function dismissIntro(fromUser){
    if (!intro || intro.classList.contains("leaving")) return;
    if (fromUser === true) sfx("welcome");
    window.clearTimeout(introTimer);
    intro.classList.add("leaving");
    intro.setAttribute("aria-hidden", "true");
    document.body.classList.remove("intro-open");
    window.setTimeout(() => { intro.hidden = true; }, REDUCED ? 30 : 720);
  }

  if (intro){
    document.body.classList.add("intro-open");
    const skip = intro.querySelector("[data-intro-skip]");
    if (skip) skip.addEventListener("click", (e) => { e.stopPropagation(); dismissIntro(true); });
    intro.addEventListener("click", () => dismissIntro(true));
    introTimer = window.setTimeout(dismissIntro, REDUCED ? 450 : 2400);
  }

  updateGardenMood();

})();
