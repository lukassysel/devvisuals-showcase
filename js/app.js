// Metropolis Tower – vzorek: fasáda → patro → byt → místnost. Video je vždy přes celý rám a jeho krajní snímky sedí na ostré obrázky.
const VW = 1928, VH = 1076, IMG = 'assets/img/', VID = 'assets/video/';
const $ = (s, r = document) => r.querySelector(s);
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const kc = n => new Intl.NumberFormat('cs-CZ').format(n) + ' Kč';
const m2 = n => String(n).replace('.', ',') + ' m²';
const body = document.body, frame = $('#frame'), hot = $('#hot'), pins = $('#pins');
const HI = (window.devicePixelRatio || 1) > 1.2 || innerWidth > VW;
let D, state = 'boot', flat = null, busy = false;

/* ---------- rám: stejný výřez pro obrázky, video i hotspoty ---------- */
function fit() {
  const s = Math.max(innerWidth / VW, innerHeight / VH);
  frame.style.width = VW * s + 'px'; frame.style.height = VH * s + 'px';
  frame.style.transform = 'translate(-50%,-50%)';
}
addEventListener('resize', fit); fit();

/* ---------- obrázky ---------- */
const stills = [$('#stillA'), $('#stillB')]; let cur = 0; const cache = {};
function img(name, hi) {
  const k = name + (hi ? '-3856' : '-1928');
  return cache[k] || (cache[k] = new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.src = IMG + k + '.webp'; (i.decode ? i.decode() : new Promise(r => i.onload = r)).then(() => ok(i.src), no); }));
}
async function show(name, instant) {
  const src = await img(name, false), a = stills[cur], b = stills[cur ^= 1];
  b.dataset.name = name; b.src = src; try { await b.decode(); } catch (e) {}
  for (const s of [a, b]) s.style.transition = instant ? 'none' : '';
  b.getAnimations().forEach(x => x.cancel()); a.getAnimations().forEach(x => x.cancel());
  b.classList.add('on'); a.classList.remove('on'); b.style.zIndex = 1; a.style.zIndex = 0;
  if (HI) img(name, true).then(async hi => { if (b.dataset.name === name && stills[cur] === b) { b.src = hi; } }).catch(() => {});
  return [a, b];
}

/* ---------- videa: stáhnout do paměti, připravit na prvním snímku ---------- */
const clips = {};
function clip(name) {
  if (clips[name]) return clips[name];
  const c = clips[name] = { ready: false };
  c.p = (async () => {
    const r = await fetch(VID + name + '.mp4'); if (!r.ok) throw 0;
    const blob = new Blob([await r.arrayBuffer()], { type: 'video/mp4' });
    const v = el('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.disablePictureInPicture = true;
    v.src = URL.createObjectURL(blob); $('#videos').append(v);
    await new Promise((ok, no) => { v.addEventListener('canplaythrough', ok, { once: true }); v.addEventListener('error', no, { once: true }); v.load(); setTimeout(no, 15000); });
    try { await v.play(); v.pause(); } catch (e) {}
    v.currentTime = 0; c.el = v; c.ready = true;
  })().catch(() => { c.failed = true; });
  return c;
}
async function play(name) {
  const c = clip(name);
  if (!c.ready && !c.failed) await Promise.race([c.p, wait(6000)]);   // klik dřív, než se klip stáhl: počkat na něj, ne přeskočit let
  if (!c.ready) return false;
  const v = c.el; v.classList.remove('fade');
  const first = new Promise(r => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(() => r()) : v.addEventListener('playing', r, { once: true }));
  const done = new Promise(r => { v.addEventListener('ended', r, { once: true }); setTimeout(r, (v.duration || 3) * 1000 + 1200); });
  try { await v.play(); } catch (e) { return false; }
  await first; v.style.transition = 'opacity .12s linear'; v.classList.add('on'); await done; v.style.transition = '';
  return async () => { v.classList.add('fade'); v.classList.remove('on'); await wait(280); v.currentTime = 0; };
}

/* ---------- přechody ---------- */
async function fly(name, target) {                       // video, na konci ostrý obrázek pod ním
  const pre = img(target, false); const end = await play(name); await pre;
  if (!end) { await show(target, false); await wait(300); return; }
  await show(target, true); await end();
}
async function zoom(target, fx, fy, inward) {             // webová animace patro ↔ byt
  await img(target, false);
  const [a, b] = await show(target, true); a.classList.add('on');
  const T = 760, E = 'cubic-bezier(.6,0,.2,1)', o = fx + '% ' + fy + '%';
  const big = 2.7, small = .8;
  if (inward) { a.style.transformOrigin = o; b.style.transformOrigin = '50% 50%'; }
  else { b.style.transformOrigin = o; a.style.transformOrigin = '50% 50%'; }
  const A = a.animate(inward ? [{ transform: 'scale(1)', opacity: 1 }, { transform: `scale(${big})`, opacity: 0 }] : [{ transform: 'scale(1)', opacity: 1 }, { transform: `scale(${small})`, opacity: 0 }], { duration: T, easing: E, fill: 'forwards' });
  const B = b.animate(inward ? [{ transform: `scale(${small})`, opacity: 0 }, { transform: 'scale(1)', opacity: 1 }] : [{ transform: `scale(${big})`, opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: T, easing: E, fill: 'forwards' });
  await Promise.all([A.finished, B.finished]);
  a.style.transition = 'none'; a.classList.remove('on'); A.cancel(); B.cancel();
}
async function go(to, f) {
  if (busy || (to === state && f === flat)) return; busy = true; body.classList.add('busy'); hot.innerHTML = ''; pins.innerHTML = '';
  await wait(160);
  const step = async (s, ff) => {
    if (state === 'facade' && s === 'floor') await fly('fly-facade-floor', 'floor-8');
    else if (state === 'floor' && s === 'facade') await fly('fly-facade-floor-rev', 'facade');
    else if (state === 'floor' && s === 'flat') await fly(ff.fly, ff.img);
    else if (state === 'flat' && s === 'floor') await fly(flat.fly + '-rev', 'floor-8');
    state = s; flat = s === 'flat' ? ff : null;
  };
  const order = ['facade', 'floor', 'flat'];
  if (state === 'flat' && to === 'facade' && clip(`fly-flat-${flat.id}-facade`).ready) { await fly(`fly-flat-${flat.id}-facade`, 'facade'); state = 'facade'; flat = null; }
  if (state === 'flat' && to === 'flat') { await step('floor'); await step('flat', f); }
  else while (state !== to) { const i = order.indexOf(state), j = order.indexOf(to); await step(order[i + Math.sign(j - i)], f); }
  enter(); busy = false; body.classList.remove('busy');
}

/* ---------- rozhraní stavů ---------- */
const NS = 'http://www.w3.org/2000/svg';
function poly(pts, cls, on) {
  const p = document.createElementNS(NS, 'polygon'); p.setAttribute('points', pts.map(q => q.join(',')).join(' ')); p.setAttribute('class', cls);
  p.addEventListener('click', on); hot.append(p); return p;
}
function pin(x, y, html, cls, on, i = 0) {
  const p = el('button', 'pin ' + cls, html); p.type = 'button'; p.style.left = x + '%'; p.style.top = y + '%'; p.addEventListener('click', on); pins.append(p);
  setTimeout(() => p.classList.add('on'), 120 + i * 70); return p;
}
function enter() {
  body.dataset.state = state; hot.innerHTML = ''; pins.innerHTML = '';
  const F = D.floor, cr = $('#crumbs'); cr.innerHTML = '';
  const crumb = (t, on, c) => { const b = el('button', c ? 'cur' : '', t); b.type = 'button'; if (!c) b.onclick = on; cr.append(b); };
  crumb('Budova', () => go('facade'), state === 'facade');
  if (state !== 'facade') crumb(F.n + '. patro', () => go('floor'), state === 'floor');
  if (state === 'flat') crumb(flat.name, null, true);
  if (state === 'facade') {
    const p = poly(F.band, 'idle', () => go('floor')), card = $('#floorCard');
    card.onmouseenter = () => p.classList.add('hover'); card.onmouseleave = () => p.classList.remove('hover');
    $('#hint').textContent = 'Vyberte patro na fasádě';
    for (const f of D.flats) { clip(f.fly); clip(f.fly + '-rev'); img(f.img, false); }
  } else if (state === 'floor') {
    D.flats.forEach((f, i) => { const p = poly(f.poly, 'idle', () => go('flat', f)); const b = pin(f.focus[0], f.focus[1], `${f.name.replace('Byt ', '')} · ${f.layout} · ${m2(f.area)}`, 'unit', () => go('flat', f), i); b.onmouseenter = () => p.classList.add('hover'); b.onmouseleave = () => p.classList.remove('hover'); });
    $('#hint').textContent = 'Vyberte byt';
  } else {
    flat.pins.forEach((r, i) => pin(r.x, r.y, `<i>${i + 1}</i>${r.label} <small>${m2(r.area)}</small>`, '', () => openRoom(flat, r), i));
    $('#hint').textContent = 'Vyberte místnost a rozhlédněte se';
    const st = { available: 'Volný', reserved: 'Rezervace', sold: 'Prodáno' }[flat.status] || '';
    $('#panel').innerHTML = `<div><div class="eyebrow">${F.n}. patro · ${st}</div><h2>${flat.name}</h2></div>
      <div class="price">${flat.price ? kc(flat.price) : 'Cena na vyžádání'}</div>
      <div class="facts"><div><b>${flat.layout}</b><span>dispozice</span></div><div><b>${m2(flat.area)}</b><span>plocha bytu</span></div><div><b>${m2(flat.outdoor)}</b><span>balkon / terasa</span></div><div><b>${flat.orientation.join(' · ')}</b><span>orientace</span></div></div>
      <button class="plan" type="button"><img src="${IMG}plan-${flat.id}.webp" alt="Půdorys bytu"><span>Půdorys developera · zvětšit</span></button>
      <button class="cta" type="button">Domluvit prohlídku</button>`;
    $('#panel .plan').onclick = () => { $('#plan img').src = `${IMG}plan-${flat.id}.webp`; $('#plan').classList.add('on'); };
    $('#panel').dataset.at = flat.panel || 'tl';
    clip(`fly-flat-${flat.id}-facade`);
    for (const r of flat.pins) new Image().src = `${IMG}room-${flat.id}-${r.room}.webp`;
  }
  history.replaceState(null, '', state === 'facade' ? '#' : state === 'floor' ? '#floor' : '#flat-' + flat.id);
}

/* ---------- místnost: karta s panoramatem ---------- */
const room = $('#room'), pano = $('.pano'), pimg = $('.pano img'); let P = null;
function openRoom(f, r) {
  pimg.onload = () => {
    const range = Math.max(0, pimg.offsetWidth - pano.offsetWidth);
    P = { x: range / 2, v: 0, range, drag: false, t0: performance.now(), auto: true, last: 0 };
    room.classList.add('on'); room.setAttribute('aria-hidden', 'false'); $('.drag').classList.remove('off'); requestAnimationFrame(tick);
  };
  pimg.src = `${IMG}room-${f.id}-${r.room}.webp`;
  $('.roomMeta small').textContent = `${D.floor.n}. patro · ${f.name}`; $('.roomMeta b').textContent = r.label; $('.roomMeta span').textContent = m2(r.area);
}
function closeRoom() { room.classList.remove('on'); room.setAttribute('aria-hidden', 'true'); P = null; }
function tick(t) {
  if (!P) return;
  if (!P.drag) {
    if (P.auto) { const k = (t - P.t0) / 1000; P.x = P.range / 2 + Math.sin(k * .22) * P.range * .42; }
    else { P.x += P.v; P.v *= .94; if (Math.abs(P.v) < .05) P.v = 0; }
  }
  P.x = Math.min(P.range, Math.max(0, P.x));
  pimg.style.transform = `translate3d(${-P.x}px,0,0)`;
  $('.scrub i').style.left = (P.range ? P.x / P.range : .5) * 66 + '%';
  requestAnimationFrame(tick);
}
pano.addEventListener('pointerdown', e => { if (!P) return; pano.setPointerCapture(e.pointerId); P.drag = true; P.auto = false; P.last = e.clientX; P.v = 0; $('.drag').classList.add('off'); });
pano.addEventListener('pointermove', e => { if (!P || !P.drag) return; const d = P.last - e.clientX; P.last = e.clientX; P.x += d; P.v = d; });
const up = () => { if (P) P.drag = false; }; pano.addEventListener('pointerup', up); pano.addEventListener('pointercancel', up);
pano.addEventListener('wheel', e => { if (!P) return; e.preventDefault(); P.auto = false; P.x += e.deltaX || e.deltaY; }, { passive: false });
$('#plan').onclick = () => $('#plan').classList.remove('on');
$('.x').onclick = closeRoom; room.addEventListener('click', e => { if (e.target === room) closeRoom(); });
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if ($('#plan').classList.contains('on')) $('#plan').classList.remove('on'); else if (P) closeRoom(); else if (state === 'flat') go('floor'); else if (state === 'floor') go('facade'); });

/* ---------- start ---------- */
(async () => {
  D = await (await fetch('data/sample.json')).json();
  const F = D.floor;
  $('#floorCard').innerHTML = `<small>Vyberte patro</small><h2>${F.n}. patro</h2><dl><dt>Bytů na patře</dt><dd>${F.units}</dd><dt>Volných</dt><dd>${F.free}</dd><dt>Cena od</dt><dd>${kc(F.from)}</dd></dl><button type="button">Zobrazit patro</button>`;
  $('#floorCard button').onclick = () => go('floor');
  const h = location.hash, f = D.flats.find(x => h === '#flat-' + x.id);
  state = f ? 'flat' : h === '#floor' ? 'floor' : 'facade'; flat = f || null;
  // načítací obrazovka: před vstupem stáhnout vše, co je potřeba pro plynulý průchod (obrázky stavů, všechny lety, půdorysy)
  const one = src => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = src; });
  const jobs = [img('facade', false), img('floor-8', false), clip('fly-facade-floor').p, clip('fly-facade-floor-rev').p];
  for (const x of D.flats) jobs.push(img(x.img, false), clip(x.fly).p, clip(x.fly + '-rev').p, clip(`fly-flat-${x.id}-facade`).p, one(`${IMG}plan-${x.id}.webp`));
  let n = 0; const L = $('#loader');
  const tick = () => { const k = ++n / jobs.length; L.style.setProperty('--p', k); $('#loader span').textContent = Math.round(k * 100) + ' %'; };
  await Promise.race([Promise.all(jobs.map(j => Promise.resolve(j).catch(() => {}).then(tick))), wait(45000)]);   // pojistka: po 45 s pustit dál s tím, co je
  await show(f ? f.img : state === 'floor' ? 'floor-8' : 'facade', true);
  enter(); await wait(250); L.classList.add('off');
  for (const x of D.flats) for (const r of x.pins) new Image().src = `${IMG}room-${x.id}-${r.room}.webp`;    // místnosti až na pozadí
})();
