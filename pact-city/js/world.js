/* PACiTy: the weather, the citizens and the mythical visitors. Pure rules, no drawing. Nothing in here depends on a score. */
(function (root) {
  'use strict';
  const WEATHER = [
    { id: 'clear', name: 'Clear', text: 'Sun, and a few slow clouds.' },
    { id: 'breeze', name: 'Windy', text: 'Petals and leaves stream past, banners snap, boats lean over.' },
    { id: 'clouds', name: 'Overcast', text: 'Soft flat light, slow cloud shadows over the roofs.' },
    { id: 'rain', name: 'Rain', text: 'Wet, shining streets, rings on the ponds, everyone under an umbrella.' },
    { id: 'storm', name: 'Thunderstorm', text: 'Dark sky, high waves, distant lightning. The glow is slow and soft, never a flash.' },
    { id: 'fog', name: 'Mist', text: 'Only the upper roofs rise out of a white sea. Lanterns glow through it.' },
    { id: 'snow', name: 'Snow', text: 'Roofs and trees slowly turn white, and stay white for a day.' },
    { id: 'sunshower', name: 'Sunshower and rainbow', text: 'A few last drops in the sun, and a rainbow. It follows rain, and needs daylight.' },
  ];
  /* Every four hours the sky decides what comes next. From each weather, the chances out of 100; what is not listed cannot follow.
     Every weather can stay, the rainbow least of all. The numbers were solved so that storms, mist and rainbows each take 5% of the time.
     A rainbow needs daylight: after dark the rain goes on instead, and a rainbow that would have stayed clears up. */
  const NEXT = {
    clear: { clear: 40, breeze: 27, clouds: 24, fog: 9 },
    breeze: { clear: 58, breeze: 20, clouds: 22 },
    clouds: { clear: 18, breeze: 8, clouds: 15, rain: 33, storm: 10, fog: 2, snow: 14 },
    rain: { clouds: 11, rain: 20, storm: 17, fog: 5, sunshower: 47 },
    storm: { clouds: 19, rain: 69, storm: 12 },
    fog: { clear: 68, clouds: 17, fog: 15 },
    snow: { clear: 37, clouds: 28, snow: 35 },
    sunshower: { clear: 67, breeze: 19, clouds: 9, sunshower: 5 }
  };
  const SPELL = 4, daylight = b => b >= 1 && b <= 4; // spells 04:00 to 20:00
  const settle = (from, to, b) => to === 'sunshower' && !daylight(b) ? from === 'rain' ? 'rain' : 'clear' : to;
  function nextWeather(from, spell, r) { // r: 0 to 1
    let x = r * 100, to = from; for (const [w, n] of Object.entries(NEXT[from])) { to = w; if ((x -= n) < 0) break; } return settle(from, to, spell);
  }
  { // the share of the time that the table gives to each weather
    let v = { clear: 1 }, all = {}; for (let d = 0; d < 120; d++) { all = {}; for (let b = 0; b < 6; b++) { const n = {}; for (const a in v) for (const [w, q] of Object.entries(NEXT[a])) { const to = settle(a, w, b); n[to] = (n[to] || 0) + v[a] * q / 100; } v = n; for (const w in v) all[w] = (all[w] || 0) + v[w] * 100 / 6; } }
    for (const w of WEATHER) w.share = all[w.id];
  }
  /* The four times are the ones on the game's own light button, so that every creature can be reached with it. */
  const TIMES = [['dawn', 'Dawn', '05:00 to 09:00'], ['day', 'Day', '09:00 to 16:00'], ['golden', 'Golden hour', '16:00 to 19:00'], ['night', 'Night', '19:00 to 05:00']], timeOf = h => h >= 5 && h < 9 ? 'dawn' : h >= 9 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'golden' : 'night';
  const RARITY = { common: .3, uncommon: .3, rare: .35, legendary: .15 }; // chance per spell of weather, until it has been found; after that, always
  const c = (id, name, rarity, place, when, w, t, more) => ({ id, name, rarity, place, when, test: q => w.includes(q.w) && t.includes(q.t) && (!more || more(q)) });
  const CREATURES = [
    c('tanuki', 'Tanuki', 'common', 'Among the boats, in the one with the red sail', 'Clear or overcast, by day', ['clear', 'clouds'], ['day']),
    c('rabbitcat', 'Rabbit cat', 'common', 'Asleep between the white stones under the cherry tree by the shore', 'Windy, at dawn', ['breeze'], ['dawn']),
    c('kappa', 'Kappa', 'common', 'In the lily pond by the shore, only the eyes above water', 'Rain, at any time', ['rain'], ['dawn', 'day', 'golden', 'night']),
    c('bat', 'Paper bat', 'common', 'Hanging among the lanterns of the wayside shrine', 'Overcast, at night', ['clouds'], ['night']),
    c('lanterncat', 'Lantern cat', 'uncommon', 'Two ears over the basket of the flying lantern', 'Clear or windy, at golden hour', ['clear', 'breeze'], ['golden']),
    c('devils', 'Little devils', 'uncommon', 'Posing as roof ornaments on the wayside shrine', 'Thunderstorm, from dawn to golden hour', ['storm'], ['dawn', 'day', 'golden']),
    c('tengu', 'Tengu', 'uncommon', 'Balancing on your tallest tower, or on the tallest cedar', 'Windy, by day', ['breeze'], ['day']),
    c('fairy', 'Tree fairy', 'uncommon', 'One firefly that has wings', 'Mist, at golden hour or night', ['fog'], ['golden', 'night']),
    c('comet', 'Comet carp', 'rare', 'A slow shooting star, with fins', 'Clear, at night', ['clear'], ['night']),
    c('moonrabbit', 'Moon rabbit', 'rare', 'A shadow among the craters of the moon', 'Clear, at night, within two days of the real full moon', ['clear'], ['night'], q => q.moon),
    c('angel', 'Angel', 'rare', 'White on white, at the edge of a cloud', 'Dawn or day, when rain or a storm has just cleared', ['clear', 'breeze', 'clouds'], ['dawn', 'day'], q => ['rain', 'storm', 'sunshower'].includes(q.before)),
    c('snowspirit', 'Snow spirit', 'rare', 'Behind the stone lantern by the shore, just outside its light', 'Snow, at night', ['snow'], ['night']),
    c('rabbitgod', 'Rabbit god', 'rare', 'Two ears on top of the red sea gate', 'Clear, at dawn', ['clear'], ['dawn']),
    c('phoenix', 'Phoenix', 'rare', 'In place of a golden ornament, on the roof of a landmark', 'Clear, by day, if you have a landmark', ['clear'], ['day'], q => q.landmark),
    c('foxes', 'Fox wedding', 'legendary', 'By the wayside shrine, under a tree or beside the old boat', 'Sunshower, from dawn to golden hour', ['sunshower'], ['dawn', 'day', 'golden']),
    c('dragon', 'Sea dragon', 'legendary', 'A head between the waves, off the coast', 'Thunderstorm, at night', ['storm'], ['night']),
  ];
  const PEOPLE = [['gardener', 'The gardener'], ['painter', 'The painter'], ['traveller', 'The traveller'], ['courier', 'The courier'], ['student', 'The student'], ['musician', 'The musician'], ['keeper', 'The lantern keeper'], ['cat', 'The cat in a raincoat']];

  /* ---- the sky of one city, saved with it: { seed, n: the spell it stands at, now, before, snow: the last spell with snow } ---- */
  const spellOf = d => Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / (SPELL * 36e5)); // four local hours; spell % 6 is the part of the day
  const roll = (seed, n, what) => { let h = (seed ^ Math.imul(n, 2654435761)) >>> 0; for (const q of what) h = Math.imul(h ^ q.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const KNOWN = new Set(WEATHER.map(w => w.id)), WET = ['rain', 'storm', 'sunshower'];
  const cleanSky = o => (o && Number.isInteger(o.seed) && Number.isInteger(o.n) && KNOWN.has(o.now) && KNOWN.has(o.before) ? { seed: o.seed >>> 0, n: o.n, now: o.now, before: o.before, snow: Number.isInteger(o.snow) ? o.snow : -99 } : null);
  function advance(sky, n, seed = 1) { // brings the sky up to spell n, one step at a time, as if the city had been open all along
    let s = cleanSky(sky) || { seed: seed >>> 0, n, now: 'clear', before: 'clear', snow: -99 };
    if (n - s.n > 400) s = { ...s, n: n - 400, now: 'clear', before: 'clear' }; if (n < s.n) return { ...s, n, snow: s.snow > n ? -99 : s.snow }; s = { ...s };
    while (s.n < n) { s.n++; s.before = s.now; s.now = nextWeather(s.now, ((s.n % 6) + 6) % 6, roll(s.seed, s.n, 'sky')); if (s.now === 'snow') s.snow = s.n; else if (WET.includes(s.now)) s.snow = -99; }
    return s;
  }
  const white = s => s.now === 'snow' || s.n - s.snow <= 6; // snow lies for a day after the last flake, unless rain takes it
  const fullMoon = d => { const age = ((d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % 29.530588; return Math.abs(age - 14.765) <= 2; };
  /* Who is out? q: { w, before, t, moon, landmark }. Everyone found before whose hour it is, and at most one more, in hiding. */
  function visitors(sky, found, q) {
    const fit = CREATURES.filter(c => c.test(q)), known = fit.filter(c => found[c.id]).map(c => ({ id: c.id, hidden: false }));
    const near = fit.filter(c => !found[c.id] && roll(sky.seed, sky.n, c.id) < RARITY[c.rarity]).sort((a, b) => RARITY[a.rarity] - RARITY[b.rarity] || roll(sky.seed, sky.n, a.id) - roll(sky.seed, sky.n, b.id))[0];
    return near ? [...known, { id: near.id, hidden: true }] : known;
  }
  const cleanFound = o => { const out = {}; for (const c of CREATURES) if (o && typeof o === 'object' && Object.hasOwn(o, c.id) && /^\d{4}-\d{2}-\d{2}$/.test(o[c.id])) out[c.id] = o[c.id]; return out; };

  const api = { WEATHER, CREATURES, PEOPLE, RARITY, TIMES, timeOf, NEXT, SPELL, nextWeather, spellOf, roll, cleanSky, advance, white, fullMoon, visitors, cleanFound };
  if (typeof module !== 'undefined') module.exports = api; else root.World = api;
})(typeof window !== 'undefined' ? window : globalThis);
