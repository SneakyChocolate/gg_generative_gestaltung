const $ = (sel, root = document) => root.querySelector(sel);
const byId = Object.fromEntries(EFFECTS.map(e => [e.id, e]));
let tipCount = 0;

function hint(label, text, cls = 'term', title = '') {
  const id = `tip-${++tipCount}`;
  return `<button type="button" class="${cls}" interestfor="${id}" popovertarget="${id}" popovertargetaction="show" aria-expanded="false">${label}</button>`
    + `<span popover="hint" id="${id}" class="tip" role="tooltip">${title ? `<b>${title}</b>` : ''}${text}</span>`;
}

function format(text) {
  return text
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, term, shown) => {
      const def = GLOSSARY[term];
      return def ? hint(shown || term, def, 'term', term) : (shown || term);
    })
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/==(.+?)==/g, '<mark>$1</mark>');
}

const plain = text => text.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, t, s) => s || t).replace(/\*\*|==/g, '');

function badges(e, interactive = true) {
  const make = (map, key, prefix) => {
    const item = map[key];
    if (!item) return '';
    return interactive
      ? hint(item.label, item.tip, `badge ${prefix}-${key}`)
      : `<span class="badge ${prefix}-${key}">${item.label}</span>`;
  };
  return `<div class="badges">${make(LAYERS, e.layer, 'layer')}${make(TRUTH, e.truth, 'truth')}</div>`;
}

const groupStyle = g => `--c:${GROUPS[g].color};--gc:${GROUPS[g].color}`;

/* ---------- Grafiken ---------- */

const svg = (body, h = 200) => `<svg viewBox="0 0 320 ${h}" role="img" aria-hidden="true">${body}</svg>`;
const arrowDef = `<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#646b78"/></marker></defs>`;

function seeded(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const DIAGRAMS = {
  absorption() {
    const curve = (s, color, label, dy) => {
      const pts = Array.from({ length: 51 }, (_, i) => {
        const d = i * 2;
        return `${40 + d * 2.2},${170 - Math.exp(-s * d) * 140}`;
      }).join(' ');
      return `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.6"/>`
        + `<text x="266" y="${174 - Math.exp(-s * 100) * 140 + dy}" class="b" style="fill:${color}">${label}</text>`;
    };
    return svg(`
      <text x="40" y="16" class="b">Wie viel Licht übrig bleibt</text>
      <line x1="40" y1="170" x2="260" y2="170" class="soft"/><line x1="40" y1="30" x2="40" y2="170" class="soft"/>
      <text x="40" y="188">0</text><text x="260" y="188" text-anchor="end">100 Einheiten Wasser</text>
      <text x="34" y="34" text-anchor="end">100 %</text><text x="34" y="170" text-anchor="end">0</text>
      ${curve(0.06, '#e03131', 'Rot', -2)}${curve(0.018, '#2f9e44', 'Grün', 4)}${curve(0.013, '#1c7ed6', 'Blau', -2)}`);
  },

  snell() {
    let wave = 'M10,40';
    for (let x = 10; x <= 310; x += 5) wave += ` L${x},${40 + Math.sin(x * 0.12) * 2.5}`;
    return svg(`${arrowDef}
      <rect x="10" y="10" width="300" height="30" fill="#e9f2ff"/>
      <text x="160" y="28" text-anchor="middle">Luft (Himmel)</text>
      <path d="${wave}" class="ink"/>
      <polygon points="160,168 36,40 284,40" class="accl"/>
      <line x1="160" y1="168" x2="36" y2="40" class="acc"/><line x1="160" y1="168" x2="284" y2="40" class="acc"/>
      <line x1="160" y1="168" x2="160" y2="46" class="soft dash"/>
      <path d="M128,135 A45,45 0 0 1 192,135" class="ink"/>
      <text x="160" y="114" text-anchor="middle" class="b">≈ 97°</text>
      <text x="160" y="64" text-anchor="middle" class="b">Fenster: Himmel</text>
      <text x="14" y="110">Spiegel</text><text x="306" y="110" text-anchor="end">Spiegel</text>
      <circle cx="160" cy="174" r="7" fill="#1b1f27"/><text x="174" y="190">Auge</text>`);
  },

  godrays() {
    const rays = [-0.55, -0.3, -0.08, 0.18, 0.42].map(a => {
      const x1 = 230 + Math.sin(a - 0.05) * 220, y1 = 40 + Math.cos(a - 0.05) * 220;
      const x2 = 230 + Math.sin(a + 0.05) * 220, y2 = 40 + Math.cos(a + 0.05) * 220;
      return `<polygon points="230,40 ${x1},${y1} ${x2},${y2}" class="accl"/>`;
    }).join('');
    const samples = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      return `<circle cx="${70 + (230 - 70) * t}" cy="${165 + (40 - 165) * t}" r="2.4" class="accf"/>`;
    }).join('');
    return svg(`
      <defs><clipPath id="scr"><rect x="20" y="15" width="280" height="170" rx="8"/></clipPath></defs>
      <rect x="20" y="15" width="280" height="170" rx="8" fill="#0f2530"/>
      <g clip-path="url(#scr)">${rays}</g>
      <ellipse cx="160" cy="100" rx="26" ry="9" fill="#000"/><ellipse cx="118" cy="62" rx="18" ry="6" fill="#000"/>
      <circle cx="230" cy="40" r="11" fill="#fff"/>
      <line x1="70" y1="165" x2="230" y2="40" stroke="#fff" stroke-dasharray="3 4" stroke-width="1"/>
      ${samples}
      <circle cx="70" cy="165" r="5" fill="#fff"/>
      <text x="80" y="178" style="fill:#fff">Pixel sammelt Licht</text>
      <text x="246" y="44" style="fill:#fff">Sonne</text>
      <text x="190" y="116" style="fill:#cfd6df">Objekt = schwarz</text>`);
  },

  caustics() {
    return '<canvas width="192" height="120" data-caustics></canvas>';
  },

  flow() {
    const psi = (x, y) => Math.sin(x * 0.03) * Math.cos(y * 0.045) + 0.6 * Math.sin((x + y * 1.3) * 0.022);
    let out = '';
    for (let gx = 0; gx < 13; gx++) {
      for (let gy = 0; gy < 8; gy++) {
        const x = 22 + gx * 23, y = 20 + gy * 23;
        const e = 0.5;
        const vx = (psi(x, y + e) - psi(x, y - e)) / (2 * e);
        const vy = -(psi(x + e, y) - psi(x - e, y)) / (2 * e);
        const len = Math.hypot(vx, vy) || 1;
        const s = 7 + 5 * Math.min(len * 25, 1);
        out += `<line x1="${x - vx / len * s / 2}" y1="${y - vy / len * s / 2}" x2="${x + vx / len * s / 2}" y2="${y + vy / len * s / 2}" stroke="var(--c)" stroke-width="1.8" marker-end="url(#ahc)"/>`;
      }
    }
    return svg(`<defs><marker id="ahc" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--c)"/></marker></defs>${out}`);
  },

  fishmodel() {
    const radius = s => Math.pow(Math.sin(Math.PI * Math.pow(s, 0.65)), 0.7) * 0.86 + 0.14 * s * s * s;
    const X = s => 40 + s * 210, top = [], bottom = [];
    for (let i = 0; i <= 40; i++) {
      const s = i / 40;
      top.push(`${X(s)},${90 - radius(s) * 46}`);
      bottom.push(`${X(s)},${90 + radius(s) * 42}`);
    }
    const rings = Array.from({ length: 15 }, (_, i) => {
      const s = i / 14, r = radius(s);
      return `<ellipse cx="${X(s)}" cy="${90 - r * 2}" rx="${Math.max(r * 6, 0.5)}" ry="${r * 44}" class="soft"/>`;
    }).join('');
    const ring = Array.from({ length: 10 }, (_, j) => {
      const a = (j / 10) * Math.PI * 2;
      return `<circle cx="${272 + Math.sin(a) * 14}" cy="${170 + Math.cos(a) * 20}" r="2.6" class="accf"/>`;
    }).join('');
    return svg(`
      <polygon points="${X(1)},90 ${X(1) + 34},62 ${X(1) + 26},90 ${X(1) + 34},118" class="accl"/>
      <polyline points="${top.join(' ')}" class="acc"/><polyline points="${bottom.join(' ')}" class="acc"/>
      ${rings}
      <circle cx="${X(0.09)}" cy="86" r="5" fill="#1b1f27"/>
      <text x="40" y="160" class="b">14 Ringe</text><text x="40" y="176">Radius aus einer Formel</text>
      <ellipse cx="272" cy="170" rx="14" ry="20" class="soft dash"/>${ring}
      <text x="250" y="200" text-anchor="middle">1 Ring = 10 Punkte</text>`, 205);
  },

  swim() {
    const line = (phase, cls) => {
      const pts = Array.from({ length: 30 }, (_, i) => {
        const z = i / 29;
        const back = Math.max(0, z - 0.25) / 0.75;
        return `${40 + z * 230},${55 + Math.sin(phase - z * 5) * 22 * back * back}`;
      }).join(' ');
      return `<polyline points="${pts}" class="${cls}" stroke-linecap="round"/>`;
    };
    const fishAt = (x, y, rot, label) =>
      `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse rx="22" ry="11" fill="none" class="acc"/><line x1="0" y1="-11" x2="0" y2="-20" class="acc"/></g><text x="${x}" y="${y + 34}" text-anchor="middle">${label}</text>`;
    return svg(`
      ${line(0.0, 'soft')}${line(1.6, 'soft')}${line(3.2, 'acc')}
      <circle cx="40" cy="55" r="5" fill="#1b1f27"/>
      <text x="40" y="20" class="b">Von oben: Welle läuft zum Schwanz</text>
      <text x="270" y="100" text-anchor="end">Kopf ruhig, Schwanz schlägt</text>
      <line x1="10" y1="118" x2="310" y2="118" class="soft"/>
      <text x="40" y="140" class="b">Von vorne:</text>
      ${fishAt(70, 172, 0, 'geradeaus')}${fishAt(160, 172, -24, 'Linkskurve')}${fishAt(250, 172, 24, 'Rechtskurve')}`, 215);
  },

  fresnel() {
    const normals = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      const x = 200 + Math.cos(a) * 62, y = 100 + Math.sin(a) * 62;
      return `<line x1="${x}" y1="${y}" x2="${200 + Math.cos(a) * 84}" y2="${100 + Math.sin(a) * 84}" class="soft" marker-end="url(#ah)"/>`;
    }).join('');
    return svg(`${arrowDef}
      <circle cx="200" cy="100" r="62" fill="#f3f5f8" stroke="#c9ced6"/>
      <path d="M155,57 A62,62 0 0 1 245,57" stroke="var(--c)" stroke-width="7" fill="none" stroke-linecap="round" opacity=".85"/>
      <path d="M155,143 A62,62 0 0 0 245,143" stroke="var(--c)" stroke-width="7" fill="none" stroke-linecap="round" opacity=".85"/>
      ${normals}
      <circle cx="30" cy="100" r="7" fill="#1b1f27"/><text x="22" y="124">Kamera</text>
      <line x1="40" y1="100" x2="132" y2="100" class="ink dash" marker-end="url(#ah)"/>
      <text x="200" y="104" text-anchor="middle">Mitte: normal</text>
      <text x="200" y="18" text-anchor="middle" class="b">Rand: hell</text>`);
  },

  seabed() {
    const r = seeded(4);
    const corners = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2 + r() * 0.4, d = 50 + r() * 8;
      return `${85 + Math.cos(a) * d},${100 + Math.sin(a) * d}`;
    }).join(' ');
    const cuts = `<polygon points="${corners}" class="acc"/>`;
    return svg(`${arrowDef}
      <circle cx="85" cy="100" r="58" class="soft dash"/>${cuts}
      <text x="85" y="186" text-anchor="middle">Kugel + 8 Schnitte</text>
      <line x1="160" y1="100" x2="196" y2="100" class="ink" marker-end="url(#ah)"/>
      <path d="M232,62 Q262,48 286,70 Q304,92 290,122 Q276,148 246,144 Q214,140 210,112 Q206,78 232,62 Z" class="accl" stroke="var(--c)" stroke-width="2"/>
      <text x="256" y="186" text-anchor="middle">gerundet + Rauschen</text>`);
  },

  plants() {
    return svg(`${arrowDef}
      <rect x="60" y="30" width="14" height="140" class="soft" fill="#f3f5f8"/>
      <text x="67" y="190" text-anchor="middle">flache Fläche</text>
      <line x1="110" y1="100" x2="150" y2="100" class="ink" marker-end="url(#ah)"/>
      <path d="M212,170 C210,130 214,92 236,60 C246,46 258,36 270,30 C256,44 248,58 242,72 C226,104 222,138 224,170 Z" class="accl" stroke="var(--c)" stroke-width="2"/>
      <line x1="272" y1="58" x2="302" y2="46" class="soft" marker-end="url(#ah)"/>
      <line x1="264" y1="86" x2="288" y2="78" class="soft" marker-end="url(#ah)"/>
      <text x="218" y="190" text-anchor="middle">gebogen, spitz, schwingt</text>
      <text x="300" y="30" text-anchor="end">Strömung</text>`);
  },

  translucency() {
    const sunRays = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return `<line x1="${272 + Math.cos(a) * 16}" y1="${36 + Math.sin(a) * 16}" x2="${272 + Math.cos(a) * 23}" y2="${36 + Math.sin(a) * 23}" stroke="#f59f00" stroke-width="2"/>`;
    }).join('');
    return svg(`
      <defs><radialGradient id="glow"><stop offset="0" stop-color="#8ce99a" stop-opacity=".9"/><stop offset="1" stop-color="#8ce99a" stop-opacity="0"/></radialGradient></defs>
      <circle cx="272" cy="36" r="11" fill="#fcc419"/>${sunRays}
      <line x1="44" y1="170" x2="272" y2="36" class="soft dash"/>
      <circle cx="158" cy="103" r="46" fill="url(#glow)"/>
      <ellipse cx="158" cy="103" rx="13" ry="40" transform="rotate(32 158 103)" fill="#2f9e44" opacity=".85"/>
      <circle cx="44" cy="170" r="7" fill="#1b1f27"/><text x="56" y="190">Kamera</text>
      <text x="196" y="150">Leuchtet, wenn Kamera,</text><text x="196" y="166">Blatt und Sonne</text><text x="196" y="182">auf einer Linie liegen</text>`);
  },

  vent() {
    const r = seeded(9);
    const dots = Array.from({ length: 26 }, (_, i) => {
      const k = i / 25;
      const x = 245 + (r() - 0.5) * k * 60, y = 176 - k * 140, s = 1.5 + r() * 4 * (0.4 + k);
      return `<circle cx="${x}" cy="${y}" r="${s}" fill="none" stroke="var(--c)" stroke-width="1.3"/>`;
    }).join('');
    return svg(`
      <defs><radialGradient id="bub"><stop offset=".55" stop-color="#cfe6f0" stop-opacity="0"/><stop offset=".9" stop-color="#9cc9da" stop-opacity=".9"/><stop offset="1" stop-color="#9cc9da" stop-opacity="0"/></radialGradient></defs>
      <rect x="20" y="30" width="150" height="140" rx="10" fill="#0f2530"/>
      <circle cx="95" cy="100" r="54" fill="url(#bub)"/>
      <ellipse cx="76" cy="78" rx="12" ry="9" fill="#fff" opacity=".95"/>
      <ellipse cx="104" cy="134" rx="16" ry="6" fill="#ffd8a8" opacity=".55"/>
      <text x="95" y="190" text-anchor="middle">1 Punkt = gemalte Blase</text>
      ${dots}
      <ellipse cx="245" cy="188" rx="22" ry="5" fill="#ff922b" opacity=".7"/>
      <text x="245" y="20" text-anchor="middle">steigt + verteilt sich</text>`, 200);
  },

  snow() {
    const r = seeded(3);
    const dots = Array.from({ length: 70 }, () => `<circle cx="${70 + r() * 180}" cy="${25 + r() * 150}" r="${1 + r() * 1.8}" fill="#9aa1ad"/>`).join('');
    return svg(`${arrowDef}
      <rect x="70" y="25" width="180" height="150" rx="6" class="ink dash"/>
      ${dots}
      <g transform="translate(160 100)"><rect x="-14" y="-9" width="22" height="18" rx="3" fill="#1b1f27"/><polygon points="8,-6 18,-11 18,11 8,6" fill="#1b1f27"/></g>
      <path d="M250,60 C290,60 300,14 160,12 C30,14 30,60 70,60" class="acc" marker-end="url(#ah)"/>
      <text x="160" y="194" text-anchor="middle">Würfel wandert mit der Kamera</text>`, 200);
  },

  bloom() {
    const panel = (x, inner, label) => `<rect x="${x}" y="40" width="88" height="88" rx="8" fill="#0f2530"/>${inner}<text x="${x + 44}" y="150" text-anchor="middle">${label}</text>`;
    return svg(`${arrowDef}
      <defs><radialGradient id="blm"><stop offset="0" stop-color="#ffe8b0"/><stop offset="1" stop-color="#ffe8b0" stop-opacity="0"/></radialGradient></defs>
      ${panel(10, '<circle cx="54" cy="84" r="9" fill="#fff4d6"/><rect x="24" y="108" width="60" height="10" fill="#1f4a5c"/>', 'Original')}
      ${panel(116, '<circle cx="160" cy="84" r="34" fill="url(#blm)"/>', 'nur Helles, weich')}
      ${panel(222, '<circle cx="266" cy="84" r="34" fill="url(#blm)"/><circle cx="266" cy="84" r="9" fill="#fff"/><rect x="236" y="108" width="60" height="10" fill="#1f4a5c"/>', 'addiert')}
      <line x1="100" y1="84" x2="113" y2="84" class="ink" marker-end="url(#ah)"/>
      <line x1="206" y1="84" x2="219" y2="84" class="ink" marker-end="url(#ah)"/>`, 170);
  },

  gtao() {
    const rays = (cx, cy, blockedFrom) => Array.from({ length: 9 }, (_, i) => {
      const a = Math.PI + (i / 8) * Math.PI;
      const blocked = a > blockedFrom;
      const len = blocked ? 22 : 40;
      return `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(a) * len}" y2="${cy + Math.sin(a) * len}" stroke="${blocked ? '#d64545' : 'var(--c)'}" stroke-width="1.8"/>`;
    }).join('');
    return svg(`
      <line x1="10" y1="150" x2="310" y2="150" class="ink"/>
      <path d="M150,150 C150,90 250,80 262,150 Z" fill="#c9ced6"/>
      ${rays(140, 149, Math.PI * 1.55)}${rays(45, 149, 9)}
      <text x="45" y="176" text-anchor="middle">frei: hell</text>
      <text x="112" y="176">verdeckt: dunkler</text>
      <text x="206" y="130" text-anchor="middle">Stein</text>`, 190);
  },

  lens() {
    const steps = ['Szene', 'GTAO', 'God Rays', 'Bloom', 'Wabern', 'Vignette', 'Ausgabe'];
    return svg(`${arrowDef}${steps.map((s, i) => {
      const row = i < 4 ? 0 : 1, col = row ? i - 4 : i;
      const x = 12 + col * 76 + (row ? 38 : 0), y = 40 + row * 80;
      const arrow = i < steps.length - 1 && i !== 3 ? `<line x1="${x + 66}" y1="${y + 18}" x2="${x + 75}" y2="${y + 18}" class="ink" marker-end="url(#ah)"/>` : '';
      return `<rect x="${x}" y="${y}" width="64" height="36" rx="8" ${i ? 'class="accl" stroke="var(--c)"' : 'fill="#f3f5f8" stroke="#c9ced6"'}/><text x="${x + 32}" y="${y + 22}" text-anchor="middle" class="b">${s}</text>${arrow}`;
    }).join('')}
      <path d="M262,78 C262,100 80,96 82,118" class="ink" marker-end="url(#ah)"/>
      <text x="160" y="22" text-anchor="middle">P schaltet alles nach „Szene“ ab</text>`, 170);
  },

  brain() {
    const col = (x, n, label, total) => Array.from({ length: n }, (_, i) => ({ x, y: 100 + (i - (n - 1) / 2) * (n > 6 ? 17 : 26) }));
    const a = col(50, 9), b = col(160, 6), c = col(270, 3);
    const lines = (p, q) => p.flatMap(u => q.map(v => `<line x1="${u.x}" y1="${u.y}" x2="${v.x}" y2="${v.y}" stroke="#dfe3e8" stroke-width=".8"/>`)).join('');
    const nodes = (p, fill) => p.map(u => `<circle cx="${u.x}" cy="${u.y}" r="6" fill="${fill}" stroke="#fff" stroke-width="1.5"/>`).join('');
    return svg(`${lines(a, b)}${lines(b, c)}${nodes(a, '#9aa1ad')}${nodes(b, 'var(--c)')}${nodes(c, '#1b1f27')}
      <text x="50" y="190" text-anchor="middle" class="b">18 Eingänge</text>
      <text x="160" y="190" text-anchor="middle" class="b">12 Neuronen</text>
      <text x="270" y="190" text-anchor="middle" class="b">3 = Schub</text>
      <text x="286" y="78">x</text><text x="286" y="104">y</text><text x="286" y="130">z</text>`, 200);
  },

  hunt() {
    return svg(`${arrowDef}
      <ellipse cx="78" cy="110" rx="62" ry="36" class="accl" stroke="var(--c)" stroke-dasharray="4 4"/>
      <polygon points="122,110 86,94 86,126" fill="#e03131"/>
      <circle cx="212" cy="70" r="7" fill="#f59f00"/>
      <line x1="212" y1="70" x2="262" y2="52" class="ink" marker-end="url(#ah)"/>
      <text x="268" y="50">Beute</text>
      <circle cx="246" cy="58" r="4" fill="none" stroke="#e03131" stroke-width="2"/>
      <line x1="124" y1="108" x2="240" y2="60" stroke="#e03131" stroke-dasharray="4 4" stroke-width="1.6" marker-end="url(#ah)"/>
      <text x="176" y="102" class="b" style="fill:#e03131">zielt vor die Beute</text>
      <text x="40" y="168">Fangzone: hinten größer</text>`, 190);
  },
};

function causticsCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const img = ctx.createImageData(w, h);
  const fract = x => x - Math.floor(x);
  const hash = (x, y) => [fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453), fract(Math.sin(x * 269.5 + y * 183.3) * 43758.5453)];
  const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
  function edge(px, py, t) {
    const nx = Math.floor(px), ny = Math.floor(py), fx = px - nx, fy = py - ny;
    let f1 = 8, f2 = 8;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const [hx, hy] = hash(nx + i, ny + j);
      const ox = 0.5 + 0.5 * Math.sin(t + 6.2831 * hx), oy = 0.5 + 0.5 * Math.sin(t + 6.2831 * hy);
      const d = Math.hypot(i + ox - fx, j + oy - fy);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    return f2 - f1;
  }
  const layer = (px, py, t) => {
    const qx = px + 0.35 * Math.sin(py * 1.7 + t * 0.6), qy = py + 0.35 * Math.sin(px * 1.7 + t * 0.6);
    return Math.pow(1 - smooth(0, 0.4, edge(qx, qy, t)), 3);
  };
  function draw(time) {
    const t = time / 1000;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const wx = x / w * 36, wy = y / h * 22;
      const a = layer(wx * 0.22, wy * 0.22, t * 0.55);
      const bx = (0.8 * wx - 0.6 * wy) * 0.31 + 17.3, by = (0.6 * wx + 0.8 * wy) * 0.31 + 17.3;
      const b = layer(bx, by, -t * 0.8);
      const c = 0.5 * (a + b) + a * b;
      const k = (y * w + x) * 4;
      img.data[k] = 14 + c * 120; img.data[k + 1] = 42 + c * 190; img.data[k + 2] = 54 + c * 210; img.data[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { draw(0); return; }
  const loop = time => { draw(time); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}

/* ---------- Bausteine ---------- */

function compareBlock(e) {
  const [on, off] = e.compare;
  const [lOn, lOff] = e.compareLabels || ['mit', `ohne${e.key && e.key !== 'F' ? ` (Taste ${e.key})` : ''}`];
  return `<div class="compare" style="--pos:50%">
      <img src="img/${on}" alt="${e.title} an">
      <div class="after"><img src="img/${off}" alt="${e.title} aus"></div>
      <div class="divider"></div>
      <span class="tag l">${lOn}</span><span class="tag r">${lOff}</span>
    </div>
    <div class="compare-ctrl"><label for="cmp">Vergleich schieben</label><input id="cmp" type="range" min="0" max="100" value="50"></div>`;
}

function media(e) {
  if (e.compare) return compareBlock(e);
  if (e.image) return `<div class="shot"><img src="img/${e.image}" alt="${e.title}"></div>`;
  return '';
}

function wireCompare(root = document) {
  root.querySelectorAll('.compare').forEach(box => {
    const range = box.nextElementSibling?.querySelector('input[type="range"]');
    if (!range) return;
    const sync = () => box.style.setProperty('--pos', `${range.value}%`);
    range.addEventListener('input', sync);
    sync();
  });
}

function wireCanvas(root = document) {
  root.querySelectorAll('canvas[data-caustics]').forEach(causticsCanvas);
}

/* ---------- Seiten ---------- */

function renderIndex() {
  const groupsHtml = Object.entries(GROUPS).map(([g, info]) => {
    const cards = EFFECTS.filter(e => e.group === g).map(e => `
      <a class="card" href="effekt.html?id=${e.id}" style="${groupStyle(g)}">
        <div class="top"><div><h4>${e.title}</h4><span class="en">${e.en}</span></div>${e.key && e.key !== 'F' ? `<span class="key">${e.key}</span>` : ''}</div>
        <p>${format(e.line)}</p>
        ${badges(e, false)}
      </a>`).join('');
    const extras = (EXTRAS[g] || []).map(([label, tip]) => hint(label, tip, 'chip')).join('');
    return `<div class="group${g === 'ki' ? ' minor' : ''}" style="${groupStyle(g)}">
      <div class="group-head"><h3>${info.name}</h3><span>${info.note}</span></div>
      <div class="cards">${cards}</div>
      ${extras ? `<div class="extras"><span class="label">Außerdem:</span>${extras}</div>` : ''}
    </div>`;
  }).join('');

  const legendRow = (title, map, prefix) => `<div><span class="label">${title}</span>${Object.entries(map).map(([k, v]) => hint(v.label, v.tip, `badge ${prefix}-${k}`)).join('')}</div>`;
  const legend = legendRow('Wo?', LAYERS, 'layer') + legendRow('Wie echt?', TRUTH, 'truth');

  $('#app').innerHTML = `
  <header class="hero wrap">
    <div class="kicker">Hausaufgabe 5 · Spickzettel</div>
    <h1>Fischschwarm in der Tiefsee</h1>
    <p class="lead">${format('2000 Fische mit eigenem Gehirn, 15 Räuber und ein Unterwasser-Look, der ==nur aus Code== entsteht. Kein Modell, keine Textur, keine Bilddatei wird geladen.')}</p>
    <div class="hero-img"><img src="img/fresnel-an.jpg" alt="Räuber und Beutefische über dem Meeresboden"></div>
    <div class="facts">
      <div class="fact"><div class="num">2000 + 15</div><p>Beutefische und Räuber, in Zig/WebAssembly simuliert</p></div>
      <div class="fact"><div class="num">${EFFECTS.filter(e => e.group !== 'ki').length} Effekte</div><p>Licht, Wasser, Fische, Umgebung, Post-Processing</p></div>
      <div class="fact"><div class="num">0 Assets</div><p>Alles prozedural, alles in Echtzeit</p></div>
    </div>
  </header>

  <section id="sprechzettel" class="wrap">
    <div class="section-head"><h2>Sprechzettel für 3 Minuten</h2><p>Reihenfolge für die Live-Demo. Tasten in der App drücken.</p></div>
    <ol class="talk">${TALK.map(s => `<li><span class="time">${s.t}</span><div><h3>${s.title}</h3><p>${format(s.say)}</p></div><div class="keys">${s.keys.map(k => `<kbd>${k}</kbd>`).join('')}</div></li>`).join('')}</ol>
  </section>

  <section id="effekte" class="wrap">
    <div class="section-head"><h2>Alle Effekte</h2><p>Karte anklicken für die Erklärung. Über die Plaketten fahren für die Bedeutung.</p></div>
    <div class="legend">${legend}</div>
    ${groupsHtml}
  </section>

  <section id="tasten" class="wrap">
    <div class="section-head"><h2>Demo-Tasten</h2><p>Die meisten Effekte lassen sich live an- und ausschalten.</p></div>
    <div class="keygrid">${KEYS.map(([k, t]) => `<div><kbd>${k}</kbd>${t}</div>`).join('')}</div>
  </section>

  <section id="aufgabe" class="wrap">
    <div class="section-head"><h2>Die Fragen aus der Aufgabe</h2><p>Danach fragt der Prof am ehesten.</p></div>
    <div class="qa-list">${TASK.questions.map(([q, a]) => `<div class="qa"><h4>${q}</h4><p>${format(a)}</p></div>`).join('')}</div>
    <div class="crit">${TASK.criteria.map(([t, d]) => `<div><b>${t}</b>${d}</div>`).join('')}</div>
  </section>

  <section class="wrap">
    <div class="section-head"><h2>Selbst testen</h2><p>12 zufällige Fragen aus allen Effekten.</p></div>
    <div class="cta"><a class="btn primary" href="quiz.html">Quiz starten</a><a class="btn" href="effekt.html?id=${EFFECTS[0].id}">Alle Effekte durchklicken</a></div>
  </section>
  <footer class="wrap">Screenshots aus der laufenden Anwendung (ha5/index.html). Der ältere Bericht liegt unter <a href="../bericht-ha5.html">bericht-ha5.html</a>.</footer>`;
}

function renderDetail() {
  const id = new URLSearchParams(location.search).get('id');
  const e = byId[id] || EFFECTS[0];
  const i = EFFECTS.indexOf(e);
  const prev = EFFECTS[(i - 1 + EFFECTS.length) % EFFECTS.length];
  const next = EFFECTS[(i + 1) % EFFECTS.length];
  const g = GROUPS[e.group];
  document.title = `${e.title} · HA5`;
  document.body.style.cssText = groupStyle(e.group);

  const keyHint = e.key ? `<span class="keyhint"><kbd>${e.key}</kbd>${e.keyNote || 'an/aus in der App'}</span>` : '';
  const caption = e.diagram === 'caustics' ? 'Live: dasselbe Voronoi-Muster wie in der Szene' : '';

  $('#app').innerHTML = `
  <article class="detail wrap">
    <div class="crumbs"><a href="index.html#effekte">← Übersicht</a><span>·</span><span style="color:var(--c);font-weight:600">${g.name}</span><span class="pos">${i + 1} / ${EFFECTS.length}</span></div>
    <h1>${e.title}</h1>
    <p class="en">${e.en}</p>
    <div class="meta">${badges(e)}${keyHint}</div>
    <p class="lead">${format(e.line)}</p>

    <div class="block">${media(e)}</div>

    <div class="block">
      <h2>So funktioniert's</h2>
      <div class="how">
        <figure class="diagram" style="margin:0">${DIAGRAMS[e.diagram]()}${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>
        <ul>${e.how.map(h => `<li>${format(h)}</li>`).join('')}</ul>
      </div>
      ${e.extraImage ? `<figure class="extra-img" style="margin-left:0"><img src="img/${e.extraImage[0]}" alt="Textur"><figcaption class="caption">${e.extraImage[1]}</figcaption></figure>` : ''}
    </div>

    <div class="block">
      <h2>${e.truth ? `Echt oder Fake?` : 'Einordnung'}</h2>
      <div class="verdict">${badges({ truth: e.truth, layer: e.truth ? null : e.layer }, false)}<p>${format(e.verdict)}</p></div>
    </div>

    ${e.qa.length ? `<div class="block"><h2>Falls der Prof fragt</h2><div class="qa-list">${e.qa.map(([q, a]) => `<div class="qa"><h4>${q}</h4><p>${format(a)}</p></div>`).join('')}</div></div>` : ''}

    <div class="block"><details class="nerd"><summary>Für Nerds: Zahlen & Details</summary><ul>${e.deep.map(d => `<li>${format(d)}</li>`).join('')}</ul></details></div>

    <nav class="pager">
      <a href="effekt.html?id=${prev.id}"><small>← zurück</small><b>${prev.title}</b></a>
      <a class="next" href="effekt.html?id=${next.id}"><small>weiter →</small><b>${next.title}</b></a>
    </nav>
  </article>`;

  addEventListener('keydown', ev => {
    if (ev.target.closest('input, button')) return;
    if (ev.key === 'ArrowLeft') location.href = `effekt.html?id=${prev.id}`;
    if (ev.key === 'ArrowRight') location.href = `effekt.html?id=${next.id}`;
  });
}

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildQuestions() {
  const visual = EFFECTS.filter(e => e.group !== 'ki');
  const pool = [];
  EFFECTS.forEach(e => pool.push({ e, q: e.quiz.q, a: e.quiz.a, options: [e.quiz.a, ...e.quiz.wrong] }));
  visual.filter(e => e.compare && e.id !== 'lens').forEach(e => {
    const others = shuffle(visual.filter(o => o !== e)).slice(0, 3).map(o => o.title);
    pool.push({ e, q: 'Welcher Effekt ist im rechten Bild ausgeschaltet?', img: e.compare, a: e.title, options: [e.title, ...others] });
  });
  visual.filter(e => ['physik', 'naeherung', 'fake'].includes(e.truth)).forEach(e => {
    pool.push({ e, q: `Wie echt ist „${e.title}“?`, a: TRUTH[e.truth].label, options: ['Physik', 'Näherung', 'Gefaked'] });
  });
  visual.filter(e => ['material', 'post'].includes(e.layer)).forEach(e => {
    pool.push({ e, q: `Wo passiert „${e.title}“?`, a: LAYERS[e.layer].label, options: [LAYERS.material.label, LAYERS.post.label, LAYERS.geo.label, LAYERS.sim.label] });
  });
  return shuffle(pool).slice(0, 12).map(item => ({ ...item, options: item.options.length === 3 ? item.options : shuffle(item.options) }));
}

function renderQuiz() {
  let questions = buildQuestions();
  let index = 0, score = 0;
  const app = $('#app');

  function show() {
    if (index >= questions.length) return finish();
    const item = questions[index];
    document.body.style.cssText = groupStyle(item.e.group);
    app.innerHTML = `
    <div class="quiz wrap">
      <div class="quiz-card">
        <div class="quiz-progress"><div style="width:${index / questions.length * 100}%"></div></div>
        <p class="muted" style="margin:0 0 6px">Frage ${index + 1} von ${questions.length} · ${GROUPS[item.e.group].name}</p>
        <h2>${item.q}</h2>
        ${item.img ? `<div class="q-img"><div class="compare" style="--pos:50%"><img src="img/${item.img[0]}" alt=""><div class="after"><img src="img/${item.img[1]}" alt=""></div><div class="divider"></div><span class="tag l">an</span><span class="tag r">aus</span></div></div>` : ''}
        <div class="options">${item.options.map(o => `<button class="option" type="button">${o}</button>`).join('')}</div>
        <div class="feedback"></div>
        <div class="quiz-foot"><span class="muted">${score} richtig</span><button class="btn primary" type="button" id="next" hidden>Weiter</button></div>
      </div>
    </div>`;
    app.querySelectorAll('.option').forEach(btn => btn.addEventListener('click', () => answer(btn, item)));
  }

  function answer(btn, item) {
    const correct = btn.textContent === item.a;
    if (correct) score++;
    app.querySelectorAll('.option').forEach(b => {
      b.disabled = true;
      if (b.textContent === item.a) b.classList.add('right');
    });
    if (!correct) btn.classList.add('wrong');
    const fb = $('.feedback', app);
    fb.innerHTML = `<p><strong>${correct ? 'Richtig.' : `Richtig wäre: ${item.a}.`}</strong> ${format(item.e.line)}</p><a href="effekt.html?id=${item.e.id}">Mehr zu ${item.e.title} →</a>`;
    fb.classList.add('show');
    const next = $('#next', app);
    next.hidden = false;
    next.focus();
    next.addEventListener('click', () => { index++; show(); });
  }

  function finish() {
    document.body.style.cssText = '';
    const pct = score / questions.length;
    app.innerHTML = `
    <div class="quiz wrap"><div class="quiz-card" style="text-align:center">
      <div class="score">${score} / ${questions.length}</div>
      <p class="lead" style="margin:8px 0 22px">${pct >= 0.85 ? 'Sitzt. Du bist bereit.' : pct >= 0.6 ? 'Fast. Schau dir die falschen nochmal an.' : 'Nochmal durch die Effekte klicken, dann neue Runde.'}</p>
      <div class="cta" style="justify-content:center"><button class="btn primary" type="button" id="again">Neue Runde</button><a class="btn" href="index.html">Zur Übersicht</a></div>
    </div></div>`;
    $('#again').addEventListener('click', () => { questions = buildQuestions(); index = 0; score = 0; show(); });
  }

  show();
}

/* ---------- Tooltips: Fallbacks ---------- */

function wireTooltips() {
  document.addEventListener('toggle', ev => {
    const id = ev.target.id;
    if (!id) return;
    document.querySelectorAll(`[interestfor="${CSS.escape(id)}"]`).forEach(b => b.setAttribute('aria-expanded', ev.newState === 'open'));
  }, true);

  const probe = document.createElement('div');
  probe.popover = 'hint';
  if (probe.popover !== 'hint') {
    document.addEventListener('beforetoggle', ({ target, newState }) => {
      if (newState === 'open' && target.getAttribute('popover') === 'hint') target.popover = 'auto';
    }, true);
  }

  if (!('interestForElement' in HTMLButtonElement.prototype)) {
    import('https://unpkg.com/interestfor@latest').catch(() => {});
  }
}

const page = document.body.dataset.page;
if (page === 'index') renderIndex();
if (page === 'effekt') renderDetail();
if (page === 'quiz') renderQuiz();
wireCompare();
wireCanvas();
wireTooltips();
