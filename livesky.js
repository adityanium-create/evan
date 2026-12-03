// livesky.js - Evan's live sky. Your browser calculates the real sky for YOUR time and place.
// Planets: JPL approximate Keplerian elements. Moon: low-precision almanac series. Accuracy ~1 degree.
(function () {
const D2R = Math.PI / 180, R2D = 180 / Math.PI, OBL = 23.43928 * D2R;
const ELEM = {
 Mercury: [[0.38709927, .20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], [0.00000037, .00001906, -.00594749, 149472.67411175, .16047689, -.12534081]],
 Venus: [[0.72333566, .00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], [0.00000390, -.00004107, -.00078890, 58517.81538729, .00268329, -.27769418]],
 Earth: [[1.00000261, .01671123, -.00001531, 100.46457166, 102.93768193, 0.0], [0.00000562, -.00004392, -.01294668, 35999.37244981, .32327364, 0.0]],
 Mars: [[1.52371034, .09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, .00007882, -.00813131, 19140.30268499, .44441088, -.29257343]],
 Jupiter: [[5.20248019, .04853590, 1.29861416, 34.33479152, 14.27495244, 100.29282654], [-.00002864, .00018026, -.00322699, 3034.90371757, .18199196, .13024619]], // table 2 (+ extra terms below): 16" vs JPL
 Saturn: [[9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-.00125060, -.00050991, .00193609, 1222.49362201, -.41897216, -.28867794]],
 Uranus: [[19.18916464, .04725744, .77263783, 313.23810451, 170.95427630, 74.01692503], [-.00196176, -.00004397, -.00242939, 428.48202785, .40805281, .04240589]],
 Neptune: [[30.06992276, .00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [.00026291, .00005105, .00035372, 218.45945325, -.32241464, -.00508664]],
};
const PLOOK = { Mercury: [-0.2, '#cfc6b8'], Venus: [-4.0, '#fff6d8'], Mars: [0.5, '#ff9a6a'], Jupiter: [-2.3, '#fff0d0'],
  Saturn: [0.7, '#f3dca0'], Uranus: [5.7, '#a8e6ef'], Neptune: [7.8, '#7fa8ff'] };
// meteor showers: [name, peak month, peak day, days shown each side, radiant RA (h), Dec, ZHR, story]
const SHOWERS = [
  ['Quadrantids', 1, 3, 1, 15.33, 49, 110, "Quadrantid meteors fly out from here (peak Jan 3-4). A sharp, short peak - only a few hours. Their parent is probably a dead comet, asteroid 2003 EH1. My song <i>Quadrans</i> is for them."],
  ['Lyrids', 4, 22, 2, 18.07, 33, 18, "Lyrid meteors fly out from here, near the bright star Vega. People have watched them for 2,700 years. Parent: Comet Thatcher."],
  ['Eta Aquariids', 5, 6, 3, 22.53, -1, 50, "Eta Aquariid meteors: dust from Halley's Comet! Best before dawn, best from the south."],
  ['Perseids', 8, 12, 3, 3.2, 58, 100, "Perseid meteors fly out from here: dust from Comet Swift-Tuttle, hitting our air at 59 km/s. The warm-night favourite."],
  ['Orionids', 10, 21, 3, 6.33, 16, 20, "Orionid meteors: Halley's Comet again - Earth crosses its dust twice a year."],
  ['Leonids', 11, 17, 2, 10.13, 22, 15, "Leonid meteors: dust from Comet Tempel-Tuttle. Some years (1833, 1966) it rained thousands an hour."],
  ['Geminids', 12, 14, 2, 7.47, 33, 150, "Geminid meteors fly out from here, near Castor. The best shower of the year: ~150/hour in theory, ~60-100 from a really dark place, ~10-20 from a city. Their parent is a rock, asteroid 3200 Phaethon. Tip: you don't need to look AT this spot - meteors appear all over the sky. My song <i>Geminids</i> is for them."],
  ['Ursids', 12, 22, 1, 14.47, 76, 10, "Ursid meteors fly out from here, near the Little Dipper. A quiet shower (~10/hour) on the longest nights. Parent: Comet Tuttle."]];
const SCOL = { w: '#f2f4ff', b: '#cfdcff', y: '#fff2c8', o: '#ffd9a8', r: '#ffb08a' };
const PLACES = [['Delhi', 28.6, 77.2], ['Rome', 41.9, 12.5], ['London', 51.5, -0.1], ['New York', 40.7, -74.0],
  ['Tokyo', 35.7, 139.7], ['Sydney', -33.9, 151.2], ['São Paulo', -23.5, -46.6], ['Nairobi', -1.3, 36.8]];

function helio(n, T) {
  const [e0, r] = ELEM[n]; let [a, e, I, L, wp, Om] = e0.map((x, i) => x + r[i] * T);
  if (n === 'Jupiter') L += -.00012452 * T * T + .0606406 * Math.cos(38.35125 * T * D2R) - .35635438 * Math.sin(38.35125 * T * D2R);
  const M = ((L - wp + 180) % 360 + 360) % 360 - 180, w = wp - Om;
  let E = M + R2D * e * Math.sin(M * D2R);
  for (let k = 0; k < 30; k++) { const dE = (M - (E - R2D * e * Math.sin(E * D2R))) / (1 - e * Math.cos(E * D2R)); E += dE; if (Math.abs(dE) < 1e-7) break; }
  const xp = a * (Math.cos(E * D2R) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E * D2R);
  const cw = Math.cos(w * D2R), sw = Math.sin(w * D2R), cO = Math.cos(Om * D2R), sO = Math.sin(Om * D2R), cI = Math.cos(I * D2R), sI = Math.sin(I * D2R);
  return [(cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp, (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp, sw * sI * xp + cw * sI * yp];
}
function eq(x, y, z) {
  const ye = y * Math.cos(OBL) - z * Math.sin(OBL), ze = y * Math.sin(OBL) + z * Math.cos(OBL);
  return [((Math.atan2(ye, x) * R2D / 15) % 24 + 24) % 24, Math.atan2(ze, Math.hypot(x, ye)) * R2D];
}
function moon(T) {   // Meeus ch.47 (main terms), converted to J2000 like the planets. Returns [[ra, dec], lambda, dist_km]
  const s = d => Math.sin(d * D2R), c = d => Math.cos(d * D2R);
  const Lp = 218.3164477 + 481267.88123421 * T, D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T;
  const Mp = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T, E = 1 - 0.002516 * T;
  const A1 = 119.75 + 131.849 * T, A2 = 53.09 + 479264.29 * T, A3 = 313.45 + 481266.484 * T;
  let sl = 0, sr = 0, sb = 0;
  for (const [d, m, mp, f, l, r] of MOON_LR) { const e = E ** Math.abs(m), a = d * D + m * M + mp * Mp + f * F; sl += l * e * s(a); sr += r * e * c(a); }
  for (const [d, m, mp, f, b] of MOON_B) sb += b * E ** Math.abs(m) * s(d * D + m * M + mp * Mp + f * F);
  sl += 3958 * s(A1) + 1962 * s(Lp - F) + 318 * s(A2);
  sb += -2235 * s(Lp) + 382 * s(A3) + 175 * s(A1 - F) + 175 * s(A1 + F) + 127 * s(Lp - Mp) - 115 * s(Lp + Mp);
  const lam = Lp + sl / 1e6 - 1.396971 * T, l = lam * D2R, b = sb / 1e6 * D2R;   // - precession: date -> J2000
  return [eq(Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)), lam, 385000.56 + sr / 1000];
}
function altaz(ra, dec, lst, lat) {
  const H = (lst - ra * 15) * D2R, d = dec * D2R, p = lat * D2R;
  const alt = Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H));
  const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.sin(p) * Math.cos(H));
  return [alt * R2D, ((az * R2D) % 360 + 360) % 360];
}
function compute(date, lat, lon) {
  const J = date.getTime() / 86400000 + 2440587.5, T = (J - 2451545) / 36525;
  const lst = ((280.46061837 + 360.98564736629 * (J - 2451545) + lon) % 360 + 360) % 360;
  const objs = [];
  for (const [n, ra, de, mag, c] of SKY_STARS) { const [al, az] = altaz(ra, de, lst, lat); objs.push({ name: n, kind: 'star', alt: al, az, mag, col: SCOL[c] }); }
  for (const [n, mo, dy, w, ra, de, zhr] of SHOWERS) {   // shower radiant, only around its peak
    const pk = Date.UTC(date.getUTCFullYear(), mo - 1, dy); let dd = (date.getTime() - pk) / 864e5;
    if (dd > 182) dd -= 365; if (dd < -182) dd += 365;
    if (Math.abs(dd) <= w + 0.5) { const [al, az] = altaz(ra, de, lst, lat); objs.push({ name: n, kind: 'radiant', alt: al, az, mag: 1, col: '#9fe8ff', zhr }); } }
  const [ex, ey, ez] = helio('Earth', T);
  for (const p in PLOOK) { const [x, y, z] = helio(p, T); const [ra, de] = eq(x - ex, y - ey, z - ez); const [al, az] = altaz(ra, de, lst, lat);
    objs.push({ name: p, kind: 'planet', alt: al, az, mag: PLOOK[p][0], col: PLOOK[p][1] }); }
  const [sra, sde] = eq(-ex, -ey, -ez), [sal, saz] = altaz(sra, sde, lst, lat);
  const [[mra, mde], mlam, mdist] = moon(T), [mal0, maz] = altaz(mra, mde, lst, lat);
  const mal = mal0 - Math.asin(6378.14 / mdist) * R2D * Math.cos(mal0 * D2R);   // parallax: from Earth's surface the Moon sits ~1 deg lower
  const elong = ((mlam - Math.atan2(-ey, -ex) * R2D) % 360 + 360) % 360;
  const illum = (1 - Math.cos(elong * D2R)) / 2;
  objs.push({ name: 'Moon', kind: 'moon', alt: mal, az: maz, mag: -12, col: '#f4f1e6', illum, waxing: elong < 180 });
  return { objs, sun: { alt: sal, az: saz }, illum, waxing: elong < 180 };
}
function skyCol(sa) {
  const K = [[-90, [5, 8, 22], [22, 32, 74]], [-12, [5, 8, 22], [22, 32, 74]], [-6, [14, 18, 52], [90, 60, 110]], [-2, [30, 40, 95], [220, 110, 70]],
    [2, [60, 95, 160], [250, 170, 90]], [8, [70, 125, 200], [170, 205, 235]], [90, [60, 120, 205], [165, 200, 235]]];
  for (let i = 0; i < K.length - 1; i++) { const [a0, t0, b0] = K[i], [a1, t1, b1] = K[i + 1];
    if (sa >= a0 && sa <= a1) { const f = (sa - a0) / (a1 - a0), m = (c0, c1) => c0.map((v, j) => Math.round(v + (c1[j] - v) * f));
      return [m(t0, t1), m(b0, b1), Math.max(0, Math.min(1, (-sa - 2) / 10))]; } }
  return [K[6][1], K[6][2], 0];
}
const STORY = {   // tap a dot -> a tiny story (Evan's notes)
 Moon: "Light from the Moon is 1.3 seconds old. On Christmas Eve 2026 it's full AND at its closest: a supermoon. My song <i>Breath</i> is one whole Moon month.",
 Mercury: "The fastest planet: one lap of the Sun in 88 days. Always low near sunrise or sunset, so seeing it is a small prize.",
 Venus: "The brightest thing after the Sun and Moon. Its clouds are sulfuric acid; its day is longer than its year. 8 Earth years = 13 Venus years, almost exactly.",
 Mars: "In early 2027 Mars loops backwards past Regulus three times. My song <i>Three Passes</i> follows it.",
 Jupiter: "Big enough to hold 1,300 Earths. With binoculars you can see up to 4 of its moons. In Nov 2026 the Moon hid it - my song <i>Hide and Seek</i>.",
 Saturn: "Lighter than water (on average). Its rings were edge-on to us in 2025 and are slowly tilting open again.",
 Uranus: "Rolls around the Sun on its side. Barely visible to the naked eye from a truly dark place.",
 Neptune: "Found with math before anyone saw it (1846). Its light takes about 4 hours to reach you.",
 Sirius: "The brightest star at night, 8.6 light-years away. It twinkles in rainbow colours when it's low.",
 Canopus: "The second brightest star. Spacecraft use it to know which way they're pointing.",
 Arcturus: "An old orange giant, 37 light-years away, racing through our part of the galaxy.",
 Vega: "In about 12,000 years Earth's wobble makes Vega the North Star.",
 Capella: "Looks like one yellow star, but it's two giant stars orbiting each other every 104 days.",
 Rigel: "A blue supergiant, about 860 light-years away, roughly 100,000 times brighter than the Sun.",
 Betelgeuse: "Orion's red shoulder: a dying supergiant. One day it will explode and be bright even in daytime.",
 Procyon: "'Before the dog': it rises just before Sirius. 11 light-years away.",
 Aldebaran: "The bull's red eye. It's not part of the Hyades cluster behind it - just in front, by chance.",
 Antares: "'Rival of Mars': a red supergiant so big it would swallow Mars' orbit.",
 Spica: "Two hot blue stars so close they squeeze each other into eggs.",
 Pollux: "The orange twin of Gemini, with its own planet. The Geminid meteors seem to rain from near here in mid-December.",
 Castor: "Looks like one star but is SIX: three pairs dancing together.",
 Regulus: "The Lion's heart. It spins so fast it's flattened. Planets often pass close to it, because it sits almost on the Sun's path.",
 Deneb: "Very far (maybe 2,600 light-years) and enormously bright; it ends the Summer Triangle.",
 Altair: "Spins once every 9 hours, so fast it bulges at the middle.",
 Fomalhaut: "The lonely autumn star, with a huge dust ring around it.",
 Polaris: "The North Star stays still while everything turns around it. Not very bright - just in the right place."
};
const dir = az => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.floor(((az + 22.5) % 360) / 45)];
const height = al => al < 10 ? 'very low in the' : al < 30 ? 'low in the' : al < 60 ? 'halfway up in the' : 'high up, toward the';

// ---------- UI ----------
const root = document.getElementById('livesky'); if (!root) return;
root.innerHTML = `<canvas width="600" height="600" style="width:100%;max-width:520px;display:block;margin:auto;touch-action:manipulation"></canvas>
<div class="lsrow"><select id="ls_place"><option value="guess">Near me (guess from my clock)</option>
${PLACES.map((p, i) => `<option value="${i}">${p[0]}</option>`).join('')}<option value="gps">📍 Use my real location</option></select>
<button id="ls_now">Now</button><button id="ls_play">▶ Spin the night</button><button id="ls_hear">♪ Hear this sky</button></div>
<div class="lsrow"><input id="ls_t" type="range" min="-12" max="24" step="0.25" value="0" style="width:100%"></div>
<div id="ls_info" class="lsinfo"></div>`;
const cv = root.querySelector('canvas'), ctx = cv.getContext('2d'), info = root.querySelector('#ls_info');
const slider = root.querySelector('#ls_t'), placeSel = root.querySelector('#ls_place');
let lat = 35, lon = -new Date().getTimezoneOffset() / 4, placeName = 'near you (my guess from your clock: latitude 35)';
let base = window.LIVESKY_START ? new Date(window.LIVESKY_START) : new Date(), last = null, playing = false, picked = null;

function cur() { return new Date(base.getTime() + slider.value * 3600000); }
function proj(al, az) { const R = 280, r = (90 - al) / 90 * R; return [300 - r * Math.sin(az * D2R), 300 - r * Math.cos(az * D2R)]; }
function rad(o) { return o.kind === 'moon' ? 13 : o.kind === 'planet' ? Math.max(2.2, 4.6 - 0.6 * o.mag) : Math.max(1, 3.6 - 0.75 * o.mag); }

function moonDisc(x, y, r, illum, waxing) {
  ctx.fillStyle = '#2a2a33'; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
  const k = 2 * illum - 1; ctx.save(); ctx.translate(x, y); if (!waxing) ctx.scale(-1, 1);
  ctx.fillStyle = '#f4f1e6'; ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
  if (k >= 0) ctx.ellipse(0, 0, k * r, r, 0, Math.PI / 2, 3 * Math.PI / 2, false);
  else ctx.ellipse(0, 0, -k * r, r, 0, Math.PI / 2, -Math.PI / 2, true);
  ctx.fill(); ctx.restore();
}
function draw() {
  const d = cur(); last = compute(d, lat, lon); const { objs, sun } = last;
  const [top, bot, vis] = skyCol(sun.alt);
  ctx.clearRect(0, 0, 600, 600);
  const g = ctx.createRadialGradient(300, 300, 0, 300, 300, 280);
  g.addColorStop(0, `rgb(${top})`); g.addColorStop(1, `rgb(${bot})`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(300, 300, 280, 0, 2 * Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(160,180,255,0.15)'; for (const a of [30, 60]) { ctx.beginPath(); ctx.arc(300, 300, (90 - a) / 90 * 280, 0, 2 * Math.PI); ctx.stroke(); }
  const up = objs.filter(o => o.alt > 0), by = {}; up.forEach(o => by[o.name] = proj(o.alt, o.az));
  const shows = o => o.kind === 'moon' || (o.kind === 'radiant' ? vis > 0.3 : 0) || (o.kind === 'planet' ? (o.mag < -3 ? sun.alt < 3 : o.mag > 5 ? vis > 0.95 : vis > 0.25) : vis > 0.3 || (vis > 0 && o.mag < 1));
  if (vis > 0.3) { ctx.strokeStyle = `rgba(90,110,180,${0.5 * vis})`; ctx.lineWidth = 1;
    for (const [a, b] of SKY_LINES) if (by[a] && by[b]) { ctx.beginPath(); ctx.moveTo(...by[a]); ctx.lineTo(...by[b]); ctx.stroke(); } }
  if (sun.alt > -1) { const [x, y] = proj(Math.max(sun.alt, 0), sun.az); ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(x, y, 12, 0, 2 * Math.PI); ctx.fill(); }
  ctx.font = '17px system-ui,sans-serif'; const labels = [];   // canvas is shrunk on phones, so draw labels big
  for (const o of up) { if (!shows(o)) continue; const [x, y] = by[o.name], r = rad(o);
    if (o.kind === 'moon') moonDisc(x, y, r, o.illum, o.waxing);
    else if (o.kind === 'radiant') {   // little burst: meteors fly OUT from this point
      ctx.strokeStyle = o.col; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.85;
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.3, r0 = 7, r1 = k % 2 ? 16 : 24;
        ctx.beginPath(); ctx.moveTo(x + r0 * Math.cos(a), y + r0 * Math.sin(a)); ctx.lineTo(x + r1 * Math.cos(a), y + r1 * Math.sin(a)); ctx.stroke(); }
      ctx.globalAlpha = 1; }
    else { ctx.fillStyle = o.col; ctx.globalAlpha = o.kind === 'star' ? Math.max(vis, 0.6) : 1; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); ctx.globalAlpha = 1; }
    if (o.kind !== 'star' || o.mag < 0.6 || o.name === picked) labels.push([o, x, y, r]); }
  const boxes = [];  // place labels so they don't sit on top of each other (Moon+Jupiter+Mars nights!)
  labels.sort((a, b) => a[0].mag - b[0].mag).forEach(([o, x, y, r]) => {
    const w = ctx.measureText(o.name).width; let lx = x + r + 4, ly = y + 4;
    for (let k = 0; k < 6 && boxes.some(b => lx < b[2] && lx + w > b[0] && ly - 14 < b[3] && ly + 3 > b[1]); k++) ly += (k % 2 ? -1 : 1) * (k + 1) * 17;
    if (lx + w > 598) lx = x - r - 4 - w;
    boxes.push([lx, ly - 14, lx + w, ly + 3]); ctx.fillStyle = o.kind === 'star' ? '#9aa6d8' : '#ffd9a0'; ctx.fillText(o.name, lx, ly); });
  ctx.fillStyle = '#9cc4ff'; ctx.font = 'bold 16px system-ui,sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('N', 300, 14); ctx.fillText('S', 300, 597); ctx.fillText('E', 10, 305); ctx.fillText('W', 590, 305); ctx.textAlign = 'left';
  const shown = up.filter(o => (o.kind !== 'star') && shows(o)).sort((a, b) => a.mag - b.mag);
  // what rises next? (Moon + bright planets that are below the horizon now; scan 24 h in 10-min steps)
  const BR = ['Moon', 'Venus', 'Jupiter', 'Mars', 'Saturn'], below = new Set(playing ? [] : objs.filter(o => BR.includes(o.name) && o.alt <= 0).map(o => o.name));
  const rises = [];
  for (let m = 10; m <= 1440 && below.size; m += 10) {
    const r = compute(new Date(d.getTime() + m * 60000), lat, lon);
    for (const o of r.objs) if (below.has(o.name) && o.alt > 0) { below.delete(o.name); rises.push([o.name, new Date(d.getTime() + m * 60000)]); }
  }
  const riseTxt = rises.length ? '<br>Rising later: ' + rises.slice(0, 3).map(([n, t]) => `${n} ~${t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`).join(' · ') : '';
  const hidden = up.filter(o => o.kind !== 'star' && !shows(o) && o.mag < 3);
  const when = d.toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const state = sun.alt > 0 ? 'daytime ☀️ (the Sun hides most things)' : sun.alt > -6 ? 'twilight' : sun.alt > -12 ? 'deep twilight' : 'night';
  info.innerHTML = `<b>${when}</b> <small>(your clock)</small>, ${placeName}. It's ${state}. Moon ${Math.round(last.illum * 100)}% lit, ${last.waxing ? 'growing' : 'shrinking'}.<br>` +
    (shown.length ? 'Look for: ' + shown.map(o => `<b>${o.name}</b> ${height(o.alt)} ${dir(o.az)}${o.mag > 5 ? ' (binoculars)' : ''}`).join(' · ') : 'Nothing bright to see right now. Try the slider!') +
    (hidden.length ? `<br>Up there but hidden by daylight: ${hidden.map(o => o.name).join(', ')}.` : '') + riseTxt +
    (picked && STORY[picked] ? `<div style="margin:8px 0;padding:8px 12px;background:#1a2150;border-radius:8px">✨ <b>${picked}</b>: ${STORY[picked]}</div>` : '<br>') +
    `<small>You're looking straight up: the middle is overhead, the edge is the horizon (east is on the left, like lying on your back with your head to the north). Tap a dot to hear it and read its story.</small>`;
}
function setPlace() {
  const v = placeSel.value;
  if (v === 'guess') { lat = 35; lon = -new Date().getTimezoneOffset() / 4; placeName = 'near you (my guess from your clock: latitude 35)'; draw(); }
  else if (v === 'gps') { if (!navigator.geolocation) { placeName = 'location unavailable'; draw(); return; }
    navigator.geolocation.getCurrentPosition(p => { lat = p.coords.latitude; lon = p.coords.longitude; placeName = 'where you are'; draw(); },
      () => { placeName = "near you (location wasn't shared)"; draw(); }); }
  else { const p = PLACES[+v]; lat = p[1]; lon = p[2]; placeName = 'above ' + p[0]; draw(); }
}
placeSel.onchange = setPlace;
slider.oninput = draw;
root.querySelector('#ls_now').onclick = () => { base = new Date(); slider.value = 0; playing = false; draw(); };
root.querySelector('#ls_play').onclick = e => { playing = !playing; e.target.textContent = playing ? '⏸ Stop' : '▶ Spin the night'; if (playing) spin(); };
function spin() { if (!playing) return; let v = +slider.value + 0.05; if (v > 24) v = -12; slider.value = v; draw(); requestAnimationFrame(spin); }
for (const s of SHOWERS) STORY[s[0]] = s[7];
cv.onclick = e => { const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) * 600 / b.width, y = (e.clientY - b.top) * 600 / b.height;
  let best = null, bd = 400; for (const o of last.objs) if (o.alt > 0) { const [px, py] = proj(o.alt, o.az), dd = (px - x) ** 2 + (py - y) ** 2; if (dd < bd) { bd = dd; best = o; } }
  picked = best ? best.name : null; draw(); if (best) chime(best, 0); };

// ---------- "Hear this sky": sweep east -> west, height = pitch, brightness = loudness. Ends with my name, E A A G. ----------
let AC = null;
const SCALE = [0, 2, 4, 7, 9]; // A major pentatonic (A B C# E F#); my G at the end is the one stubborn note
function noteHz(alt) { const i = Math.round(alt / 90 * 12), oct = Math.floor(i / 5); return 220 * 2 ** ((SCALE[i % 5] + 12 * oct) / 12); }
function bell(hz, t, vol, dur) {
  const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), p = AC.createStereoPanner ? AC.createStereoPanner() : null;
  o.frequency.value = hz; o2.frequency.value = hz * 2.01; o.type = 'sine'; o2.type = 'sine';
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); const g2 = AC.createGain(); g2.gain.value = 0.25; o2.connect(g2); g2.connect(g);
  g.connect(AC.destination); o.start(t); o2.start(t); o.stop(t + dur + 0.1); o2.stop(t + dur + 0.1); return g;
}
function chime(o, t0) { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
  const vol = o.kind === 'moon' ? 0.22 : Math.max(0.03, Math.min(0.2, 0.12 - 0.02 * o.mag)); bell(noteHz(Math.max(o.alt, 0)), AC.currentTime + t0, vol, o.kind === 'star' ? 1.8 : 3.5); }
root.querySelector('#ls_hear').onclick = () => {
  if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); AC.resume();
  const vis = skyCol(last.sun.alt)[2];
  const list = last.objs.filter(o => o.alt > 0 && (o.kind !== 'star' || (vis > 0.3 && o.mag < 2.2) || o.mag < 0.6))
    .sort((a, b) => ((a.az - 0) % 360) - ((b.az - 0) % 360));
  let t = 0.1; const step = Math.min(0.45, 14 / Math.max(list.length, 1));
  list.forEach(o => { chime(o, t); t += o.kind === 'star' ? step : step * 2; });
  [329.63, 440, 440, 392].forEach((hz, i) => bell(hz / 2, AC.currentTime + t + 0.6 + i * 0.5, 0.12, 2.5)); // E A A G - that's me
};
if (window.LIVESKY_PLACE) { [lat, lon, placeName] = window.LIVESKY_PLACE; }
if (window.LIVESKY_PICK) picked = window.LIVESKY_PICK;   // for testing
draw(); setInterval(() => { if (!playing && +slider.value === 0) { base = new Date(); draw(); } }, 60000);
})();
