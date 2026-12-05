import {geometryDemoMarkup} from '../features/poscan/geometry-demo.js';
/* Magic numbers throughout are design tuned. Change them and the look drifts. */
export function mountWhyAsteroid() {
  const canvas = document.getElementById("why-asteroid-canvas");
  if (!canvas) return () => {};
  let stopped = false;
  let onResize = () => {};
  let raf = 0;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const accent = () => document.documentElement.dataset.theme === 'dark' ? '#c4a5ff' : '#6841c8';

  const norm = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  };

  const hash3 = (x, y, z) => {
    const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
    return s - Math.floor(s);
  };

  const vnoise = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const sm = (t) => t * t * (3 - 2 * t);
    const u = sm(x - xi), v = sm(y - yi), w = sm(z - zi);
    const lerp = (a, b, t) => a + (b - a) * t;
    return lerp(
      lerp(lerp(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), u),
           lerp(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), u), v),
      lerp(lerp(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), u),
           lerp(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), u), v),
      w
    );
  };

  const fbm = (x, y, z) => {
    let n = 0, amp = 0.5, f = 1;
    for (let o = 0; o < 4; o++) {
      n += amp * (vnoise(x * f, y * f, z * f) - 0.5);
      amp *= 0.5;
      f *= 2.1;
    }
    return n;
  };

  const t0 = (1 + Math.sqrt(5)) / 2;
  let verts = [
    [-1, t0, 0], [1, t0, 0], [-1, -t0, 0], [1, -t0, 0],
    [0, -1, t0], [0, 1, t0], [0, -1, -t0], [0, 1, -t0],
    [t0, 0, -1], [t0, 0, 1], [-t0, 0, -1], [-t0, 0, 1]
  ].map(norm);
  let faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
  ];
  for (let s = 0; s < 3; s++) {
    const cache = new Map();
    const mid = (a, b) => {
      const key = a < b ? a + '_' + b : b + '_' + a;
      if (cache.has(key)) return cache.get(key);
      verts.push(norm([
        (verts[a][0] + verts[b][0]) / 2,
        (verts[a][1] + verts[b][1]) / 2,
        (verts[a][2] + verts[b][2]) / 2
      ]));
      cache.set(key, verts.length - 1);
      return verts.length - 1;
    };
    const next = [];
    for (const [a, b, c] of faces) {
      const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
      next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    faces = next;
  }
  verts = verts.map((v) => {
    const r = 1 + fbm(v[0] * 1.8 + 3.7, v[1] * 1.8 + 1.3, v[2] * 1.8 + 2.9) * 0.55;
    return [v[0] * r, v[1] * r, v[2] * r];
  });
  const eset = new Set();
  for (const [a, b, c] of faces) {
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      eset.add(p < q ? p + '_' + q : q + '_' + p);
    }
  }
  const edges = [...eset].map((k) => k.split('_').map(Number));
  const n = verts.length;

  const makeView = (canvas, opts) => {
    const ctx = canvas.getContext('2d');
    const px = new Float32Array(n), py = new Float32Array(n), pz = new Float32Array(n);
    let w = 0, h = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = opts.fixed ? window.innerWidth : canvas.clientWidth;
      h = opts.fixed ? window.innerHeight : canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener('resize', resize);
    onResize = resize;
    resize();

    const stars = opts.stars
      ? Array.from({ length: 150 }, () => ({
          x: Math.random(), y: Math.random(),
          r: 0.4 + Math.random() * 1.1, p: Math.random() * 6.283
        }))
      : [];

    return (t) => {
      const ac = accent();
      const ar = parseInt(ac.slice(1, 3), 16);
      const ag = parseInt(ac.slice(3, 5), 16);
      const ab = parseInt(ac.slice(5, 7), 16);

      ctx.clearRect(0, 0, w, h);

      for (const s of stars) {
        const a = 0.10 + 0.22 * (0.5 + 0.5 * Math.sin(t * 0.6 + s.p));
        ctx.fillStyle = `rgba(205,214,228,${a.toFixed(3)})`;
        ctx.fillRect(s.x * w, s.y * h, s.r, s.r);
      }

      const cx = w * (opts.cx || 0.5), cy = h * opts.cy, R = Math.min(w, h) * opts.R;
      const ry = t * opts.speed, rx = 0.5 + Math.sin(t * 0.07) * 0.08;
      const cosy = Math.cos(ry), siny = Math.sin(ry);
      const cosx = Math.cos(rx), sinx = Math.sin(rx);
      const d = 3.4;
      for (let i = 0; i < n; i++) {
        const v = verts[i];
        const x1 = v[0] * cosy + v[2] * siny;
        const z1 = -v[0] * siny + v[2] * cosy;
        const y2 = v[1] * cosx - z1 * sinx;
        const z2 = v[1] * sinx + z1 * cosx;
        const s = d / (d - z2);
        px[i] = cx + x1 * s * R;
        py[i] = cy + y2 * s * R;
        pz[i] = z2;
      }

      /* Alpha buckets batch strokes, one path per bucket beats one per edge. */
      const buckets = [[], [], [], [], [], []];
      for (const e of edges) {
        const zAvg = (pz[e[0]] + pz[e[1]]) / 2;
        const nd = Math.max(0, Math.min(1, (zAvg + 1.6) / 3.2));
        buckets[Math.min(5, Math.floor(nd * 6))].push(e);
      }
      ctx.lineWidth = 1;
      for (let b = 0; b < 6; b++) {
        if (!buckets[b].length) continue;
        const a = opts.base + Math.pow((b + 0.5) / 6, 1.6) * opts.gain;
        ctx.strokeStyle = `rgba(${ar},${ag},${ab},${a.toFixed(3)})`;
        ctx.beginPath();
        for (const e of buckets[b]) {
          ctx.moveTo(px[e[0]], py[e[0]]);
          ctx.lineTo(px[e[1]], py[e[1]]);
        }
        ctx.stroke();
      }
    };
  };

  const drawSky = makeView(canvas,
    { fixed: false, stars: false, cy: 0.5, R: 0.34, speed: 0.12, base: 0.07, gain: 0.48 });

  if (reduced) { drawSky(0); return () => { stopped = true; window.removeEventListener('resize', onResize); }; }
  const loop = (ms) => {
    if (stopped) return;
    drawSky(ms * 0.001);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return () => { stopped = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); };
}


// HOME PAGE: Edit the headline, call-to-action links, and homepage sections here.
// Visual spacing, colors, and responsive behavior are in src/styles/v2-design.css.
// Numen page templates: home.js
export function liveMiningMarkup(){return `<div class="v2-art v26-art"><div class="v26-stage"><div id="v29-connection" class="v29-connection" data-state="connecting" role="status">Connecting…</div><svg viewBox="0 0 640 400" class="v26-diagram" aria-label="How Numen works: miners create geometric proof, blocks join the chain, validators finalize blocks"><text x="320" y="17" class="v26-title">HOW NUMEN WORKS</text><text x="320" y="32" class="v26-subtitle">Proof of Scan (PoScan)</text><g class="v26-miners">${[210,320,430].map(x=>`<rect x="${x-19}" y="46" width="38" height="25" rx="3"/><path d="M${x} 71 v7 m-10 0 h20"/><path class="v26-flow" d="M${x} 85 Q${x} 105 320 139"/>`).join('')}</g><text x="320" y="101" class="v26-muted">MINERS</text><path class="v26-flow" d="M389 194 Q575 194 592 285 l-8 -7 m8 7 l3 -10"/><text x="520" y="187" class="v26-purple">New block</text><g class="v26-validators">${[50,140,230].map(x=>`<circle cx="${x}" cy="249" r="11"/><path d="M${x-5} 249 l4 4 l7 -8"/><path class="v26-vote" d="M${x} 263 v22"/>`).join('')}</g><text x="140" y="223" class="v26-green">VALIDATORS</text><g id="v25-chain"></g><g id="v26-brackets"></g></svg><canvas id="v2-mesh" aria-label="Real mined asteroid and recent block geometry"></canvas><div id="v29-orbit" tabindex="0" aria-label="Rotate asteroid with arrow keys; zoom with plus and minus"></div></div><div class="v25-stats"><div>Target block time<strong>10s</strong></div><div>Latest block<strong id="v25-latest">—</strong></div><div>Finalized block<strong id="v25-final">—</strong></div><div title="Mean observed time from first seeing a block to seeing it finalized; last 30 samples">Avg. finality time<strong id="v210-finality">Measuring…</strong></div></div><div class="v26-status"><small id="v2-mesh-detail" role="status"></small><button id="v2-pause" type="button">Pause</button></div></div>`;}
export function home(){return `<main id="main-content" class="numen-v2">
<section class="v2-split container v2-hero"><div class="v2-copy"><h1>A New Shape of<br class="v2-title-break"> Blockchain.</h1><p>Where geometry meets decentralized consensus.</p><div class="cta-row">${homeCTA('Start Mining','/mining',true)}${homeCTA('Get a Wallet','/numn')}${homeCTA('Buy NUMN','/numn')}</div></div>${liveMiningMarkup()}</section>
<section class="v2-split container v2-second"><div class="v2-copy"><h2>Scan. Verify. Tokenize.</h2><p>From 3D geometry to digital assets.</p><p>Explore Numen’s vision for geometric identity: registering and verifying physical scans and digital 3D models, and linking them to tokenized assets and decentralized markets. Physical authenticity requires independent evidence.</p><div class="cta-row">${homeCTA('Object Tokenization','/objects',true)}${homeCTA('Build with 3D','/build')}</div></div><div class="v2-art">${geometryDemoMarkup()}</div></section>
<section class="v2-track container" aria-label="Market trackers"><div class="tracker-window"><div class="tracker-belt"><div class="tracker-group">${homeMarketTrackers.map(([name,desc,url])=>url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${homeActiveTracker(name)}</a>`:`<span class="v2-pending">${homePendingTracker(name)}</span>`).join('')}</div><div class="tracker-group" aria-hidden="true">${homeMarketTrackers.map(([name,desc,url])=>url?`<a tabindex="-1" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${homeActiveTracker(name)}</a>`:`<span class="v2-pending">${homePendingTracker(name)}</span>`).join('')}</div></div></div></section></main>`}

const homeMarketTrackers = [
  [
    "CoinMarketCap",
    "DexScan",
    "https://dex.coinmarketcap.com/token/base/0xc947c4c1aa52d1651cee45d63c7f08aaa140adf3/"
  ],
  [
    "CoinGecko",
    "Market information",
    network.coingecko
  ],
  [
    "DefiLlama",
    "NUMN information",
    "https://defillama.com/token/NUMN#token-overview"
  ],
  [
    "DEX Screener",
    "NUMN information",
    "https://dexscreener.com/base/0x5602e17d192cd9ec52b839c1f8a32f29f55ee4b1"
  ],
  [
    "CryptoRank",
    "Listing link pending",
    null
  ],
  [
    "DEXTools",
    "NUMN/USDC on Base",
    "https://www.dextools.io/app/base/pair-explorer/0x81fc60b77e91699001fbb45265774ffc1767806d"
  ],
  [
    "GeckoTerminal",
    "NUMN/USDC on Base",
    "https://www.geckoterminal.com/base/pools/0x81fc60b77e91699001fbb45265774ffc1767806d"
  ],
  [
    "ChainList",
    "NUMN information",
    "https://chainlist.org/chain/32026"
  ],
  [
    "MiningPoolStats",
    "NUMN information",
    "https://miningpoolstats.stream/numen"
  ],
  [
    "minerstat",
    "NUMN information",
    "https://minerstat.com/coin/numn"
  ]
];
const homeWordmarks = {"DefiLlama": "/assets/trackers/defillama.webp", "DEX Screener": "/assets/trackers/dex-screener.webp", "CryptoRank": "/assets/trackers/cryptorank.webp", "ChainList": "/assets/trackers/chainlist.webp", "MiningPoolStats": "/assets/trackers/miningpoolstats.webp", "minerstat": "/assets/trackers/minerstat.webp"};
function homeActiveTracker(name){return homeWordmarks[name]?`<span class="tracker-wordmark"><img src="${homeWordmarks[name]}" alt="${esc(name)}" loading="lazy" decoding="async"></span>`:`${marketLogo(name)}<span>${esc(name)}</span>`;}
function homePendingTracker(name){return homeWordmarks[name]?`<span class="tracker-wordmark"><img src="${homeWordmarks[name]}" alt="${esc(name)}"><small>Coming soon</small></span>`:`${marketLogo(name)}<span>${esc(name)}<small>Coming soon</small></span>`;}
