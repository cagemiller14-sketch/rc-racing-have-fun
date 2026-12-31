"use strict";
// Rock crawling: the Boulder Ridge course and the way a rock crawler drives.
// The course is one height map. The real scanned rocks are pressed into it, so the wheels touch exactly what you see.
// A crawler has two solid axles on long springs: every wheel follows the rocks, the body leans on top, and it only pushes as hard as the tires grip.
const Crawl = (() => {
  const C = 4, PADG = 120, R0 = 0.93;                     // size of a square (world px), how far the map goes past the fence, tire radius (units)
  let on = false, W = 0, HH = 0, B = null, H = null, E = null, rocks = [], pebbles = [], tubes = [], stumps = [], spots = [], seed = 1;
  const rn = () => (seed = (seed*48271) % 2147483647)/2147483647;
  // rocks seen from above, 24 x 24 heights each (made from assets/nature/r_moss.bin)
  const STAMP = ["000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000004f5051504b3e2d00000000000000000000000000000000556264666463615a383436383e48413900000000000000005a6775798c816c6a6a6c5052555a5b6c666100000000000056717683a0afb1b6a58f897c6d76726e686259000000000059737e98b0b4b8b3aea2978d88746f6a645d570000000000597c93abb1b4b4aea49a918984767068615a540000000000597a91aab4b3afa89e958b837f776b66615b5300000000005a7890a8b2aca4a0998f847d777165615e5a5400000000005a778fa1afa09b978f887f787064615d5a574f0000000042637a8fa1a59a948d857a716a675d5a56520000000000004b6a7d8fa3a3918b877d756d665954514a00000000000000446c7d8fa1988a857f776e675f59534a000000000000000000677a8f9791877e766c685b5a514f4500000000000000000059778c928c84776f645c524741403d000000000000000000007a8a8d877f70696054473f3b390000000000000000000000788789857c71665f5448000000000000000000000000000000007776756e675d54000000000000000000000000000000000000006065645c540000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000",
    "000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000580000000000000000000000005f666a6e6c0000686664615f5d000000000000000000575f6b6d7273706d6c6c69676663616053000000000000535c6872747b7a757271716e6a6a6765645f00000000000059656b767a827e79787776736f6e6b6a6864000000000000616a737c8186827e7d7d7c7873716f6e6c6900000000006369737b85888b86848381807c78736f6b6b0000000000006a727983888c8f8c8b88868479756e6c6d6300000000000071788085898e9293918d8a7e78756f70706b000000000000787c7f868c90959795928c7d7c7575757673000000000048717b80878d929597989790817c79797b7c7c000000000000007b84888c8f909596968e86817e7d7f807d0000000000000000828687878a8d8c8e8d8c878481827a0000000000000000006d767e80807b7d7e7f7e7d7e786900000000000000000000006162616165686e706e6f6f670000000000000000000000000000000000575c6065000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000",
    "000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000333b3e3d0000000000000000000000000000000000002933373e413f403e3c3a000000000000000000000000000032373c414444454443413d00000000000000000000000000363a404648484849494845423f403d00000000000000002f3b404446494c4d4d4e4e4e4e4b4744410000000000003136404345474a4d4f5152525251504d4a46430000000000323f414446494c4f535456555453524f4c49460000000000363f4244474a4e5255575858555355524f4b48440000000038404346494d505357585a585553545251504c4800000000004145484b4f525558595a5754525251504e4600000000000042474a4d4f52555857564e4c4649433a2e0000000000000000454b4e51535455433832000000000000000000000000000000494c4f4d493e0000000000000000000000000000000000003c3e3b00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000002c3134383c3f4040404242413d3e4400000000000000000030302e2c34363e3d3e3e3f3f4042433f000000003e3c3a38332e000000000000000000000000000000000000003c3800000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"].map(s => { const a = new Float32Array(576); for (let i = 0; i < 576; i++) { const v = parseInt(s.substr(i*2, 2), 16); a[i] = v ? (v - 1)/200 - 0.1 : -9; } return a; });
  const ROCK_H = [0.825, 0.656, 0.346, 0.246];
  const isCrawler = id => !!carById(id).crawl;

  // ---------- the course ----------
  // u: distance along the course, as if one lap were 5800 long
  const ULEN = 5800, SEC = [
    { u0: 380,  u1: 930,  name: "Rock Garden" },
    { u0: 1010, u1: 1520, name: "Log Steps" },
    { u0: 1690, u1: 2060, name: "The Big Slab" },
    { u0: 2150, u1: 2640, name: "Root Hill" },
    { u0: 2720, u1: 3080, name: "Log Bridge" },
    { u0: 3120, u1: 3500, name: "The Drop Off" },
    { u0: 3570, u1: 3710, name: "Creek Crossing" },
    { u0: 3760, u1: 4270, name: "Boulder Pile" },
    { u0: 4330, u1: 4740, name: "Tire Twister" },
    { u0: 4980, u1: 5380, name: "Log Jam" },
  ];
  const win = (a, b, f, u) => sstep(a, a + f, u)*(1 - sstep(b - f, b, u));
  const lineOf = u => 50*Math.sin(u/165) + 18*Math.sin(u/71 + 1);               // the easier way through: the rocks on it are smaller
  const UP = [[1050, 1.0], [1140, 1.2], [1235, 1.35], [1330, 1.2], [1430, 1.5]], DOWN = [[3170, 1.3], [3270, 1.6], [3375, 1.4], [3480, 1.7]];
  const SLAB = [1775, 1918], EASE = [1, 1, -1, -1, -1], stepK = (k, i, lat) => k*(1 + 0.24*EASE[i]*Math.max(-1.12, Math.min(1.12, lat/100)));      // every log step is lower on one side: look before you climb
  const REST = UP.reduce((a, b) => a + b[1], 0) + 8.2 - 3.2 - DOWN.reduce((a, b) => a + b[1], 0) - 2.2;
  // the rough shape: hills and slabs
  function profile(u) {
    let h = 0; for (const [p, k] of UP) h += k*sstep(p - 34, p + 34, u);
    h += 8.2*sstep(SLAB[0], SLAB[1], u);                       // the big slab, about 40 degrees in the middle
    h -= 3.2*sstep(2700, 3060, u); for (const [p, k] of DOWN) h -= k*sstep(p - 34, p + 34, u);
    h -= 2.2*sstep(3490, 3575, u);
    h -= REST*sstep(4740, 4990, u);
    return h;
  }
  const stepA = i => [0.10, -0.14, 0.06, 0.16, -0.08][i], GULLY = 3.0, BR = [2790, 3010];
  // the exact shape inside the lane: lat is the distance from the middle (px), x, y the place on the map
  function lane(u, lat, x, y) {
    let h = 0;
    const edge2 = (p, k, i) => k*sstep(-5, 5, u - p + 26*(vnoise(lat/42 + i*7.3, i*3.1) - 0.5) + lat*0.10*(i%2 ? 1 : -1) + 7*(vnoise(lat/11 + 50, i*5.7) - 0.5));
    UP.forEach(([p, k], i) => { h += stepK(k, i, lat)*sstep(-7, 7, u - p - lat*stepA(i)) + (k - stepK(k, i, lat))*sstep(24, 74, u - p - lat*stepA(i)); });           // steps held up by logs
    h += 8.2*sstep(SLAB[0], SLAB[1], u + 18*(vnoise(lat/70, 4.4) - 0.5));
    h -= 3.2*sstep(2700, 3060, u); DOWN.forEach(([p, k], i) => { h -= edge2(p, k, i + 9); });
    h -= 2.2*sstep(3490, 3575, u); h -= REST*sstep(4740, 4990, u);
    h -= lat*S*0.45*win(2150, 2640, 110, u);                                      // side hill, about 24 degrees
h -= GULLY*sstep(BR[0] - 6, BR[0] + 72, u)*(1 - sstep(BR[1] - 72, BR[1] + 6, u))*(1 - 0.12*vnoise(x/40, y/40));      // the gully under the log bridge: fall in and you have to climb out
    h -= 1.15*win(3578, 3706, 52, u)*(1 - 0.25*vnoise(x/30, y/30));               // the creek
    h += 0.60*(1 + Math.cos((u - 4350)/98*Math.PI*2)*Math.sin(lat*Math.PI/25))*win(4330, 4740, 40, u);       // holes left and right in turn: this is where the axles twist
    // flat plates of rock with cracked edges, rougher in some parts
    const A = 1.2*win(370, 960, 90, u) + 0.4*win(1000, 1560, 60, u) + 0.42*win(1960, 2160, 50, u) + 0.55*win(2150, 2720, 80, u) + 0.35*win(3100, 3560, 60, u) + 1.4*win(3700, 4300, 90, u) + 0.25*win(4720, 5000, 60, u) + 0.2*win(5000, 5400, 60, u);
    if (A > 0.01) { const n = fbm(x/74 + 3.3, y/74 + 8.1, 3)*6, f = Math.floor(n), t = f + sstep(0.38, 0.62, n - f); h += A*(t/6 - 0.42)*1.6; }
    const flat = sstep(150, 420, Math.min(u, ULEN - u)); h += flat*(0.20*(fbm(x/30, y/30, 3) - 0.5) + 0.07*(vnoise(x/9, y/9) - 0.5));
    return h;
  }
  const uOf = s => s/LEN*ULEN, sFrom = u => u/ULEN*LEN;
  const idx = (x, y) => { const i = Math.max(0, Math.min(W - 1, Math.round((x + PADG)/C))), j = Math.max(0, Math.min(HH - 1, Math.round((y + PADG)/C))); return j*W + i; };
  function look(a, x, y) { const u = Math.max(0, Math.min(W - 1.001, (x + PADG)/C)), v = Math.max(0, Math.min(HH - 1.001, (y + PADG)/C)), i = u | 0, j = v | 0, fx = u - i, fy = v - j, k = j*W + i; return (a[k]*(1 - fx) + a[k+1]*fx)*(1 - fy) + (a[k+W]*(1 - fx) + a[k+W+1]*fx)*fy; }
  const inside = (x, y) => x > -PADG && y > -PADG && x < WORLD.w + PADG && y < WORLD.h + PADG;

  function bake(def) {
    on = def.kind === "crawl"; if (!on) { B = H = E = null; rocks = pebbles = tubes = stumps = spots = []; return; }
    seed = 90210; W = Math.ceil((WORLD.w + PADG*2)/C) + 1; HH = Math.ceil((WORLD.h + PADG*2)/C) + 1; B = new Float32Array(W*HH);
    // the land between the lanes takes its height from the lanes around it
    const K = 12, cw = Math.ceil(W/K) + 2, ch = Math.ceil(HH/K) + 2, land = new Float32Array(cw*ch), pts = []; for (let i = 0; i < N; i += 3) pts.push([T[i].x, T[i].y, profile(uOf(Ls[i]))]);
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const x = i*K*C - PADG, y = j*K*C - PADG; let s = 0, w = 0; for (const p of pts) { const dx = p[0] - x, dy = p[1] - y, d = dx*dx + dy*dy + 900, q = 1/(d*d); s += q*p[2]; w += q; }
      const d = trackDist(x, y), st = Math.hypot(x - T[0].x, y - T[0].y), n = fbm(x/150 + 7, y/150 + 2, 4)*5, f = Math.floor(n);
      land[j*cw + i] = s/w + sstep(130, 330, d)*sstep(420, 800, st)*(4.6*(f + sstep(0.3, 0.7, n - f))/5 - 0.7)*sstep(-20, 240, Math.min(x, y, WORLD.w - x, WORLD.h - y));
    }
    const TX = new Float32Array(N), TY = new Float32Array(N); for (let i = 0; i < N; i++) { TX[i] = T[i].x; TY[i] = T[i].y; }
    for (let j = 0; j < HH; j++) for (let i = 0; i < W; i++) {
      const x = i*C - PADG, y = j*C - PADG, a = i/K | 0, b = j/K | 0, fx = i/K - a, fy = j/K - b, q = b*cw + a, d = trackDist(x, y);
      let h = (land[q]*(1 - fx) + land[q+1]*fx)*(1 - fy) + (land[q+cw]*(1 - fx) + land[q+cw+1]*fx)*fy;
      if (d < 180) {
        let bd = 1e9, bi = 0; for (let k = 0; k < N; k++) { const dx = TX[k] - x, dy = TY[k] - y, e = dx*dx + dy*dy; if (e < bd) { bd = e; bi = k; } }
        const t = T[bi], cs = Math.cos(t.a), sn = Math.sin(t.a), lat = -(x - t.x)*sn + (y - t.y)*cs, s = ((Ls[bi] + (x - t.x)*cs + (y - t.y)*sn) % LEN + LEN) % LEN, u = uOf(s);
        const l = lane(u, Math.max(-150, Math.min(150, lat)), x, y); h = l + (h - l)*sstep(106, 172, Math.sqrt(bd));
      }
      B[j*W + i] = h;
    }
    placeRocks(); H = B.slice(); for (const r of rocks) stamp(r); placeWood();
    // what a wheel feels: the round tire rests on the highest thing under it
    E = H.slice(); const disc = [], n = Math.floor(R0*10/C); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const d = Math.hypot(i, j)*C*S; if ((i || j) && d < R0*0.985) disc.push([j*W + i, R0 - Math.sqrt(R0*R0 - d*d)]); }
    for (let j = n; j < HH - n; j++) for (let i = n; i < W - n; i++) { if (trackDist(i*C - PADG, j*C - PADG) > 230) continue; const k = j*W + i; let m = H[k]; for (const [o, dr] of disc) { const v = H[k + o] - dr; if (v > m) m = v; } E[k] = m; }
    findSpots();
  }
  function add(s, lat, k, size, up, yaw) {               // up: how far it sticks out of the ground (units)
    const p = trackAt(s), x = p.x - Math.sin(p.a)*lat, y = p.y + Math.cos(p.a)*lat, sy = 0.85 + rn()*0.35, full = size*sy*ROCK_H[k];
    rocks.push({ x, y, k, s: size, sy: size*sy, yaw: yaw ?? rn()*6.283, yy: look(B, x, y) - Math.max(full*0.12, full - up), solid: false });
  }
  function placeRocks() {
    rocks = []; pebbles = []; const inLane = (u, n, a, b, ease) => { for (let i = 0; i < n; i++) { const v = u[0] + (u[1] - u[0])*(i + rn())/n, lat = (rn()*2 - 1)*100, off = Math.abs(lat - lineOf(v)), easy = sstep(14, 46, off), k = rn() < 0.36 ? 2 : rn() < 0.5 ? 1 : 0, wide = 2.3 + rn()*1.5; let up = (a + (b - a)*Math.pow(rn(), 1.3))*(ease + (1 - ease)*easy);
      up = Math.min(up, Math.max(0.72, (off - 12)*S/(0.5*wide)));      // the big ones stand beside the easier line, never on it: there is always a way through
      add(sFrom(v), lat, k, Math.max(1.7, up*wide), up); } };
    inLane([400, 930], 108, 0.45, 1.95, 0.45); inLane([1000, 1540], 14, 0.2, 0.5, 0.6); inLane([1980, 2140], 8, 0.3, 0.8, 0.5); inLane([2170, 2640], 34, 0.3, 1.1, 0.45);
    inLane([2800, 3000], 14, 0.3, 0.9, 1); inLane([3120, 3560], 26, 0.3, 1.0, 0.6); inLane([3585, 3700], 16, 0.25, 0.6, 0.7); inLane([3760, 4270], 100, 0.6, 2.6, 0.42); inLane([4760, 4960], 8, 0.25, 0.6, 0.6); inLane([5380, 5450], 4, 0.2, 0.4, 0.6);
    // the edge of the course: big boulders, with gaps to look through
    for (let u = 340; u < 5420; u += 34) for (const sd of [-1, 1]) { if (rn() < 0.42) continue; const wild = 0.6 + 0.4*win(2700, 3100, 40, u) + 0.3*win(3700, 4300, 40, u), size = 3 + 6.5*Math.pow(rn(), 1.6)*wild, p = trackAt(sFrom(u)), lat = sd*(116 + size*3.2 + rn()*26); if (trackDist(p.x - Math.sin(p.a)*lat, p.y + Math.cos(p.a)*lat) > 104 + size*3) add(sFrom(u), lat, rn()*3 | 0, size, size*(0.28 + rn()*0.2)); }
    // loose stones, only to look at
    for (let i = 0; i < 620; i++) { const u = 330 + rn()*5120, lat = (rn()*2 - 1)*165, p = trackAt(sFrom(u)), x = p.x - Math.sin(p.a)*lat, y = p.y + Math.cos(p.a)*lat, s = 0.28 + rn()*rn()*0.75; pebbles.push({ x, y, k: rn()*3 | 0, s, sy: s, yaw: rn()*6.283, yy: look(B, x, y) - s*0.1, solid: false }); }
  }
  function stamp(r) {
    const R = r.s*0.6/S, c = Math.cos(r.yaw), s = Math.sin(r.yaw), g = STAMP[r.k], i0 = Math.max(0, Math.floor((r.x - R*1.42 + PADG)/C)), i1 = Math.min(W - 1, Math.ceil((r.x + R*1.42 + PADG)/C)), j0 = Math.max(0, Math.floor((r.y - R*1.42 + PADG)/C)), j1 = Math.min(HH - 1, Math.ceil((r.y + R*1.42 + PADG)/C));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = (i*C - PADG - r.x)*S/r.s, dy = (j*C - PADG - r.y)*S/r.s, u = (c*dx - s*dy + 0.6)/1.2*24 - 0.5, v = (s*dx + c*dy + 0.6)/1.2*24 - 0.5;     // turned back into the picture of the rock
      if (u < 0 || v < 0 || u > 22.99 || v > 22.99) continue; const a = u | 0, b = v | 0, fu = u - a, fv = v - b, q = b*24 + a; let m = 0, w = 0;
      for (const [o, z] of [[0, (1-fu)*(1-fv)], [1, fu*(1-fv)], [24, (1-fu)*fv], [25, fu*fv]]) if (g[q+o] > -1) { m += g[q+o]*z; w += z; }
      if (w > 0.45) { const h = r.yy + m/w*r.sy, k = j*W + i; if (h > H[k]) H[k] = h; }
    }
  }
  // ---------- logs, sticks, roots, stumps and old tires ----------
  const place = (u, lat) => { const p = trackAt(sFrom(u)); return [p.x - Math.sin(p.a)*lat, p.y + Math.cos(p.a)*lat, p.a]; };
  // press a round thing into the height map. pts: [x, y, height of its middle, radius]
  function press(pts) {
    for (let n = 0; n + 1 < pts.length; n++) { const [ax, ay, ah, ar] = pts[n], [bx, by, bh, br] = pts[n+1], R = Math.max(ar, br)/S + 3, dx = bx - ax, dy = by - ay, L2 = dx*dx + dy*dy || 1;
      for (let j = Math.max(0, Math.floor((Math.min(ay, by) - R + PADG)/C)); j <= Math.min(HH - 1, Math.ceil((Math.max(ay, by) + R + PADG)/C)); j++) for (let i = Math.max(0, Math.floor((Math.min(ax, bx) - R + PADG)/C)); i <= Math.min(W - 1, Math.ceil((Math.max(ax, bx) + R + PADG)/C)); i++) {
        const x = i*C - PADG, y = j*C - PADG, f = Math.max(0, Math.min(1, ((x - ax)*dx + (y - ay)*dy)/L2)), r = ar + (br - ar)*f, d = Math.max(0, Math.hypot(x - ax - dx*f, y - ay - dy*f)*S - 0.12); if (d >= r) continue;
        const h = ah + (bh - ah)*f + Math.sqrt(r*r - d*d), k = j*W + i; if (h > H[k]) H[k] = h; } }
  }
  function tube(kind, pts, solid = true) { if (solid) press(pts); tubes.push({ kind, pts }); }
  // a straight stick or log from one place to another. It lies on whatever is under it. sink: how deep, in parts of its thickness
  function lay(kind, x0, y0, x1, y1, r0, r1, sink, bend = 0) {
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0)/12)), g = [], nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny) || 1, wob = rn()*6; for (let i = 0; i <= n; i++) { const f = i/n, o = Math.sin(f*Math.PI)*bend + Math.sin(f*7 + wob)*bend*0.25, x = x0 + (x1 - x0)*f + nx/l*o, y = y0 + (y1 - y0)*f + ny/l*o; g.push([x, y, look(H, x, y), r0 + (r1 - r0)*f]); }
    let a = g[0][2], b = g[n][2], up = 0; g.forEach((p, i) => { up = Math.max(up, p[2] - (a + (b - a)*i/n)); }); up *= 0.55;                     // stiff: it bridges the hollows and rests on the high spots
    tube(kind, g.map((p, i) => [p[0], p[1], a + (b - a)*i/n + up + p[3]*(1 - 2*sink), p[3]]));
  }
  function stick(u, lat, len, r, ang) { const [x, y, a] = place(u, lat), d = ang + a, c = Math.cos(d)*len/S/2, s = Math.sin(d)*len/S/2; lay(rn() < 0.45 ? "bare" : "bark", x - c, y - s, x + c, y + s, r, r*0.45, 0.15, len*1.1*(rn() - 0.5)); if (len > 4.5 && rn() < 0.7) { const f = 0.1 + rn()*0.2, q = d + (rn() < 0.5 ? 0.7 : -0.7), m = len*0.35/S; lay("bark", x + c*f, y + s*f, x + c*f + Math.cos(q)*m, y + s*f + Math.sin(q)*m, r*0.6, r*0.25, 0.1, 3); } }
  function stump(x, y, r, up) { const h = look(B, x, y); stumps.push({ x, y, r, top: h + up, base: h - 1 }); press([[x, y, h + up - r, r], [x + 0.1, y, h + up - r, r]]); const R = r*10; for (let j = -R; j <= R; j += C) for (let i = -R; i <= R; i += C) if (Math.hypot(i, j) < R - 1) { const k = idx(x + i, y + j); H[k] = Math.max(H[k], h + up); }
    const n = 4 + (rn()*3 | 0), a0 = rn()*6.28; for (let q = 0; q < n; q++) root(x, y, a0 + q/n*6.28 + (rn() - 0.5)*0.6, r*0.42, 2.5 + rn()*3.5); }
  // a root winds over the ground, half in it, and gets thinner
  function root(x, y, a, r, len) { const pts = [], n = Math.ceil(len/0.7); let px = x, py = y; for (let i = 0; i <= n; i++) { const f = i/n, q = r*(1 - f*0.8); pts.push([px, py, look(B, px, py) + q*(0.45 - f*0.75), q]); a += (rn() - 0.5)*0.75; px += Math.cos(a)*7; py += Math.sin(a)*7; } tube("bark", pts); }
  function placeWood() {
    tubes = []; stumps = [];
    // log steps: two logs hold up the edge of every step
    UP.forEach(([p, k], i) => { const r = 0.40 + rn()*0.08, base = profile(p - 50), l = 112, A = place(p + l*stepA(i) - 3, l), Z = place(p - l*stepA(i) - 3, -l); for (let q = 0; q < 2; q++) if (k > 0.8 + q*0.5) tube("bark", [[A[0], A[1], base + r*(0.4 + q*1.5*(1 + 0.24*EASE[i])), r*0.95], [Z[0], Z[1], base + r*(0.4 + q*1.5*(1 - 0.24*EASE[i])), r*0.88]], false); tube("bark", [[A[0], A[1], base + stepK(k, i, l) - r*0.72, r], [Z[0], Z[1], base + stepK(k, i, -l) - r*0.72, r*0.92]]);
      for (const q of [-96, -34, 30, 94]) { const [x, y] = place(p + q*stepA(i) - 9, q); tube("bare", [[x, y, base - 0.8, 0.13], [x + 0.1, y, base + stepK(k, i, q)*0.75, 0.11]], false); } });
    // the bridge: two long logs, and short ones side by side on top
    { const h0 = profile(BR[0] - 8), h1 = profile(BR[1] + 8), at2 = (u, lat, h, r) => { const [x, y] = place(u, lat); return [x, y, h, r]; }, hOf = u => h0 + (h1 - h0)*(u - BR[0] + 8)/(BR[1] - BR[0] + 16) + 0.05;
      for (const q of [-25, 25]) { const pts = []; for (let i = 0; i <= 8; i++) { const u = BR[0] - 16 + (BR[1] - BR[0] + 32)*i/8; pts.push(at2(u, q, hOf(u) - 0.72, 0.36)); } tube("bark", pts, false); for (const f of [0.3, 0.7]) { const u = BR[0] + (BR[1] - BR[0])*f, [x, y] = place(u, q); tube("bark", [[x, y, look(B, x, y) - 0.6, 0.27], [x + 0.1, y, hOf(u) - 1.0, 0.25]], false); } }
      for (let u = BR[0] - 10; u <= BR[1] + 10; u += 5.3*ULEN/LEN) { const j = (rn() - 0.5)*7, t = (rn() - 0.5)*2.4, r = 0.24 + rn()*0.05, h = hOf(u) - 0.16 + (rn() - 0.5)*0.07; tube(rn() < 0.3 ? "bare" : "bark", [at2(u + t, 38 + j, h, r), at2(u - t, -38 + j, h, r*0.94)]); } }
    // roots from the trees above the side hill, stumps
    for (const [u, l] of [[2200, -122], [2290, -118], [2395, -126], [2480, -119], [2575, -124]]) { const [x, y, a] = place(u, l); stump(x, y, 0.95 + rn()*0.5, 0.8 + rn()*0.6); for (let k = 0; k < 4; k++) root(x, y, a + Math.PI/2 + (k - 1.5)*0.42, 0.26 + rn()*0.10, 13 + rn()*7); }
    for (const [u, l] of [[640, 58], [820, -66], [1590, 60], [1620, -40], [2090, 52], [3890, -78], [4800, 34], [4900, -48]]) { const [x, y] = place(u, l + (rn() - 0.5)*14); stump(x, y, 0.65 + rn()*0.4, 0.45 + rn()*0.4); }
    // the twister: old tires, half in the ground, left and right in turn
    [[4365, -34], [4410, 40], [4462, -46], [4512, 30], [4560, -28], [4610, 44], [4660, -40], [4705, 26]].forEach(([u, l], i) => { const [x, y, a] = place(u, l), R = 1.25 + rn()*0.25, r = 0.44, g = look(B, x, y), pts = [], q = a + Math.PI/2 + (rn() - 0.5)*0.5; for (let k = 0; k <= 10; k++) { const w = k/10*Math.PI, c = Math.cos(w)*R/S; pts.push([x + Math.cos(q)*c, y + Math.sin(q)*c, g - 0.75 + Math.sin(w)*R, r]); } tube("tire", pts); if (i%3 === 1) { const [x2, y2] = place(u + 22, -l*0.6), g2 = look(B, x2, y2), o = []; for (let k = 0; k <= 16; k++) o.push([x2 + Math.cos(k/8*Math.PI)*12, y2 + Math.sin(k/8*Math.PI)*12, g2 + 0.12, 0.42]); tube("tire", o); } });
    // the log jam: big logs across the lane, then a heap of sticks
    [[4990, 0.46, 0.10], [5060, 0.64, -0.16], [5135, 0.56, 0.2], [5215, 0.76, -0.06]].forEach(([u, r, t], i) => { const a = place(u + 118*t, 118), b = place(u - 118*t, -118); lay("bark", a[0], a[1], b[0], b[1], r*1.05, r*0.85, 0.28, 5); if (i%2) { const c = place(u + 118*t + 15, 110), d = place(u + 12*t + 15, 8); lay("bark", c[0], c[1], d[0], d[1], r*0.6, r*0.5, 0.2, 3); } });
    for (let i = 0; i < 64; i++) stick(5325 + (rn() + rn() - 1)*42, (rn()*2 - 1)*95, 4 + rn()*6, 0.10 + rn()*0.13, Math.PI/2 + (rn() - 0.5)*1.7);
    // branches here and there
    for (let i = 0; i < 26; i++) stick(420 + rn()*500, (rn()*2 - 1)*95, 3 + rn()*5, 0.08 + rn()*0.10, rn()*6.28);
    for (let i = 0; i < 16; i++) stick(1960 + rn()*180, (rn()*2 - 1)*90, 3 + rn()*5, 0.08 + rn()*0.10, rn()*6.28);
    for (let i = 0; i < 24; i++) stick(3760 + rn()*980, (rn()*2 - 1)*95, 3 + rn()*5, 0.08 + rn()*0.12, rn()*6.28);
    for (let i = 0; i < 90; i++) stick(340 + rn()*5060, (rn() < 0.5 ? -1 : 1)*(104 + rn()*60), 1.5 + rn()*4.5, 0.05 + rn()*0.09, rn()*6.28);
    for (const [u, l, w] of [[560, 40, 0.5], [3860, -20, 1.1], [4090, 45, -0.7]]) { const a = place(u - 46*w, l - 55), b = place(u + 46*w, l + 55); lay("bark", a[0], a[1], b[0], b[1], 0.42, 0.34, 0.2, 5); }
    for (const l of [-70, 10, 78]) { const a = place(3560, l), b = place(3716, l + 18); if (l !== 10) lay("bare", a[0], a[1], b[0], b[1], 0.26, 0.20, 0.3, 6); }      // two thin trunks over the creek
  }
  // all wood is one mesh. aK: along, around, what it is (0 bark, 1 sawn end, 2 bare wood, 3 rubber)
  const WOOD = { vDecl: "attribute vec3 aK; varying vec3 vK;", vMain: "vK = aK;", fDecl: "varying vec3 vK; float wH;", color: `
    vec4 a1 = texture2D(uN, vec2(vK.x*.16, vK.y)), a2 = texture2D(uN, vec2(vK.x*.42 + .3, vK.y*3.)), a3 = texture2D(uN, vWP.xz*.03); vec3 c; float up = normalize(vWN).y;
    if (vK.z < .5) { float rg = smoothstep(.26, .74, a1.r*.40 + a2.g*.35 + texture2D(uN, vec2(vK.x*.9, vK.y*5.)).b*.25); c = mix(vec3(.050, .036, .026), mix(vec3(.185, .135, .095), vec3(.23, .205, .175), a3.g), rg); c = mix(c, vec3(.10, .125, .035)*(.6 + a2.r), smoothstep(.52, .66, a3.b*.6 + a1.b*.4)*smoothstep(.2, .8, up)*.8); wH = rg; }
    else if (vK.z < 1.5) { float rr = length(vK.xy), an = atan(vK.y, vK.x); float ring = .5 + .5*sin(rr*(58. + a3.g*8.) + a3.r*6. + sin(an*3.)*.8); c = mix(vec3(.47, .32, .18), vec3(.30, .185, .095), ring*.55); c *= .72 + .28*smoothstep(1., 0., abs(fract(an*1.1 + .3) - .5)*14.*rr + .2); c = mix(c, vec3(.25, .22, .19), .25 + a2.r*.3); wH = ring*.2; }
    else if (vK.z < 2.5) { float gr = a1.g*.45 + a2.b*.55; c = mix(vec3(.17, .125, .085), vec3(.43, .36, .28), smoothstep(.32, .66, gr)); wH = gr*.6; }
    else { float ac = fract(vK.y/3.*2.), tr = smoothstep(.10, .2, fract(vK.x*2.2 + step(.5, ac)*.5))*smoothstep(.02, .10, fract(ac*2.)); c = mix(vec3(.006), vec3(.038, .037, .036), tr); c = mix(c, vec3(.26, .22, .17), smoothstep(.35, .7, a3.r + a2.g*.2 - .1)*.55*smoothstep(-.2, .9, up)); wH = tr; }
    diffuseColor.rgb = c;`, rough: "roughnessFactor = .93;" };
  function buildWood() {
    const P = [], K = [], I = [], sd = [5, 8, 12][Q], v = () => new THREE.Vector3(), t = v(), u = v(), w = v(), code = { bark: 0, bare: 2, tire: 3 };
    const go = (pts, kind, caps) => { let along = 0; const n = pts.length, base0 = P.length/3, m = Math.max(sd, 0) + 1; const seedK = (pts[0][0]*0.13 + pts[0][2]) % 9; u.set(0, 0, 0);
      for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], p = pts[i]; t.set((b[0] - a[0])*S, b[2] - a[2], (b[1] - a[1])*S).normalize(); if (!i) u.set(0, 1, 0).addScaledVector(t, -t.y).lengthSq() < 0.02 && u.set(1, 0, 0); u.addScaledVector(t, -u.dot(t)).normalize(); w.crossVectors(t, u); if (i) along += Math.hypot((p[0] - pts[i-1][0])*S, p[2] - pts[i-1][2], (p[1] - pts[i-1][1])*S);
        for (let k = 0; k < m; k++) { const an = k/sd*6.28318, q = p[3]*(kind === 3 ? 1 : 0.93 + 0.12*vnoise(Math.cos(an)*1.3 + seedK, along*0.55 + Math.sin(an)*1.3)), c = Math.cos(an)*q, s = Math.sin(an)*q; P.push(p[0]*S + u.x*c + w.x*s, p[2] + u.y*c + w.y*s, p[1]*S + u.z*c + w.z*s); K.push(along + seedK, k/sd*Math.max(1, Math.round(p[3]*5)), kind); }
        if (i) for (let k = 0; k < sd; k++) { const x = base0 + (i - 1)*m + k; I.push(x, x + 1, x + m, x + m, x + 1, x + m + 1); } }
      if (caps) for (const e of [0, n - 1]) { const p = pts[e], b = P.length/3; P.push(p[0]*S, p[2], p[1]*S); K.push(0, 0, 1); for (let k = 0; k <= sd; k++) { const j = (base0 + e*m + k)*3; P.push(P[j], P[j+1], P[j+2]); K.push(Math.cos(k/sd*6.283)*p[3], Math.sin(k/sd*6.283)*p[3], 1); } for (let k = 1; k <= sd; k++) e ? I.push(b, b + k, b + k + 1) : I.push(b, b + k + 1, b + k); } };
    for (const o of tubes) { let pts = o.pts; if (pts.length === 2 && Q) { const [a, b] = pts; pts = []; const n = Math.max(2, Math.min(24, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1])/12))); for (let i = 0; i <= n; i++) pts.push(a.map((z, k) => z + (b[k] - z)*i/n)); } if (!Q && pts.length > 9) pts = pts.filter((_, i) => !(i%3) || i === pts.length - 1); go(pts, code[o.kind], o.kind !== "tire" && pts[0][3] > 0.09); }
    for (const s of stumps) go([[s.x, s.y, s.base, s.r*1.7], [s.x, s.y, s.base + 1, s.r*1.28], [s.x, s.y, s.base + 1 + (s.top - s.base - 1)*0.45, s.r*1.04], [s.x, s.y, s.top, s.r]], 0, true);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aK", new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, wMat("crwood", { roughness: 0.93, metalness: 0, envMapIntensity: 0.6 }, WOOD)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; world.add(m);
  }
  // the creek: clear and shallow at the edge, darker where it is deep
  function buildWater() {
    const [cx, cy] = place(3642, 0), lvl = profile(3642) - 0.42, n = 48, P = [], Cc = [], I = [], ok = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = cx + (i/n - 0.5)*400, y = cy + (j/n - 0.5)*400, q = nearest(x, y, -1), u = uOf(sOf(x, y, q.i)), d = lvl - look(B, x, y); P.push(x*S, lvl, y*S); ok.push(u > 3560 && u < 3724 && q.dist < 170); const a = sstep(-0.05, 0.55, d); Cc.push(0.11 - a*0.06, 0.13 - a*0.055, 0.105 - a*0.045, Math.max(0, Math.min(1, d*6))*(0.42 + a*0.42)); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j*(n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if (ok[a] && ok[b] && ok[c] && ok[d]) I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(Cc, 4)); g.setIndex(I); g.computeVertexNormals();
    const mt = LOW ? new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, depthWrite: false, shininess: 120 }) : new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.06, metalness: 0, envMapIntensity: 1.5 });
    if (!LOW) mt.onBeforeCompile = s => { s.uniforms.uTime = U.time; s.uniforms.uNz = { value: waterN() }; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vW2;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW2 = position.xz;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vW2; uniform float uTime; uniform sampler2D uNz;").replace("#include <normal_fragment_maps>", "vec2 rp = texture2D(uNz, vW2*.11 + vec2(uTime*.045, uTime*.02)).xy + texture2D(uNz, vW2*.23 - vec2(uTime*.03, -uTime*.05)).xy - 1.; normal = normalize(normal + (viewMatrix*vec4(rp.x*.16, 0., rp.y*.16, 0.)).xyz);"); };
    const m = new THREE.Mesh(g, mt); m.renderOrder = 2; m.receiveShadow = true; world.add(m);
  }
  let waterNTex = null;
  const waterN = () => { if (waterNTex) return waterNTex; const n = 128, d = new Uint8Array(n*n*4), h = (i, j) => { let s = 0; for (const [a, b, p, k] of [[3, 2, 0, 1], [-5, 4, 1, .7], [7, 6, 2, .45], [2, -9, 4, .4], [11, -3, 5, .3]]) s += k*Math.sin((i*a + j*b)/n*6.28318 + p); return s; }; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j*n + i)*4; d[k] = 128 + (h(i + 1, j) - h(i - 1, j))*90; d[k+1] = 128 + (h(i, j + 1) - h(i, j - 1))*90; d[k+2] = d[k+3] = 255; } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.userData.shared = true; t.needsUpdate = true; return waterNTex = t; };

  // flat places beside the rocks where people can stand and look
  function findSpots() {
    spots = []; for (let u = 420; u < 5400; u += 46) for (const sd of [-1, 1]) for (const l of [138, 156, 176, 200]) {
      const p = trackAt(sFrom(u)), x = p.x - Math.sin(p.a)*sd*l, y = p.y + Math.cos(p.a)*sd*l; if (x < 20 || y < 20 || x > WORLD.w - 20 || y > WORLD.h - 20 || trackDist(x, y) < l - 12) continue;
      const h = look(H, x, y); let bad = 0; for (let k = 0; k < 8; k++) bad = Math.max(bad, Math.abs(look(H, x + Math.cos(k*0.785)*14, y + Math.sin(k*0.785)*14) - h));
      if (bad < 0.9) { spots.push({ x, y, h, u, a: Math.atan2(p.x - x, p.y - y) }); break; }
    }
  }
  const height = (x, y) => inside(x, y) ? look(H, x, y) : terrainH(x, y), ground = (x, y) => look(B, x, y), wheelH = (x, y) => look(E, x, y);

  let spot = null;
  function spotCam(x, y) { const d = o => Math.hypot(o.x - x, o.y - y), ok = spots.filter(o => !o.used); let b = null, bd = 1e9; for (const o of ok.length ? ok : spots) { const k = Math.abs(d(o) - 130); if (k < bd) { bd = k; b = o; } } if (!spot || !spots.includes(spot) || Math.abs(d(spot) - 130) > bd + 70) spot = b; return spot ? { x: spot.x*S, y: spot.h + 5.6, z: spot.y*S } : standPos(); }

  // ---------- drawing the rock ----------
  const MAT = { vDecl: "attribute vec2 aK; varying vec2 vK;", vMain: "vK = aK;", fDecl: `varying vec2 vK; vec3 gN2; float gDirt;
    vec3 cTri(sampler2D t, vec3 p, vec3 w) { return texture2D(t, p.zy).rgb*w.x + texture2D(t, p.xz).rgb*w.y + texture2D(t, p.xy).rgb*w.z; }`, color: `
    vec3 N = normalize(vWN), w = pow(abs(N), vec3(4.)); w /= w.x + w.y + w.z; float cd = distance(cameraPosition, vWP), nr = 1. - smoothstep(14., 60., cd);
    vec4 n1 = texture2D(uN, vWP.xz*.0075), n2 = texture2D(uN, vWP.xz*.052 + .3), n3 = texture2D(uN, vec2(vWP.x + vWP.z, vWP.y*3.)*.06);
    vec3 big = cTri(uR, vWP*.047, w), fine = cTri(uR, vWP*.19 + .37, w); float lum = wLum(big)*.62 + wLum(fine)*.38;
    // granite: warm grey, rusty in places, dark streaks down the faces
    vec3 g = mix(uR1, uR2, smoothstep(.36, .66, n1.r*.7 + n2.g*.3)); g = mix(g, uR3, smoothstep(.58, .78, n1.b*.6 + n3.r*.4)*.75);
    g *= .30 + lum*3.9; g *= .86 + n2.b*.28; g *= mix(1., .62, (1. - w.y)*smoothstep(.42, .7, n3.g));
    #ifndef LOWQ
      vec2 sp = vWP.xz*7.; float sl = fract(sin(dot(floor(sp), vec2(12.99, 78.23)))*43758.5); g *= 1. + (sl - .5)*.30*nr*w.y;       // mineral grains
    #endif
    float lich = smoothstep(.60, .70, n2.r*.65 + n1.g*.35)*smoothstep(.35, .7, N.y)*(1. - vK.y); g = mix(g, vec3(.20, .215, .13)*(.6 + lum*2.), lich*.42);
    // gravel and dust lie in the hollows and on the flat bits; tires leave dark rubber on the edges that stick out
    vec3 gv = mix(texture2D(uD, vWP.xz/uScale.y).rgb, texture2D(uD, vWP.xz/uScale.y*.31 + .2).rgb, .35)*uDT*(.80 + n1.g*.45);
    float d = texture2D(uDist, (vWP.xz*10. + uDG.x)/uDG.yz + uDG.w/uDG.yz).r*1000.;
    gDirt = smoothstep(.10, -.16, vK.x + (n2.g - .5)*.34 + (lum - .16)*.5)*smoothstep(.72, .93, N.y); gDirt = max(gDirt, smoothstep(.40, .62, n1.b*.5 + n2.r*.5 + sstepOut(d))*smoothstep(.86, .97, N.y));
    vec3 duff = texture2D(uG, vWP.xz/uScale.x).rgb*mix(uTA, uTB, n1.r)*(.62 + n2.b*.6); gv = mix(gv, duff, smoothstep(128., 190., d + (n2.g - .5)*50.));
    g = mix(g, gv, gDirt);
    float rub = vK.y*smoothstep(.02, .20, vK.x + (n2.b - .5)*.10)*smoothstep(.40, .62, texture2D(uN, vWP.xz*.16).r); g *= 1. - .50*rub;
    g *= mix(.46, 1., smoothstep(-.55, .10, vK.x));                       // shade in cracks and under ledges
    diffuseColor.rgb = g; gN2 = N;
    #ifndef LOWQ
    { vec3 a = texture2D(uGn, vWP.zy*.047).xyz*2. - 1., b = texture2D(uGn, vWP.xz*.047).xyz*2. - 1., c = texture2D(uGn, vWP.xy*.047).xyz*2. - 1., b2 = texture2D(uGn, vWP.xz*.19 + .37).xyz*2. - 1., a2 = texture2D(uGn, vWP.zy*.19 + .37).xyz*2. - 1., c2 = texture2D(uGn, vWP.xy*.19 + .37).xyz*2. - 1.;
      vec2 gx = texture2D(uDn, vWP.xz/uScale.y).xy*2. - 1.; float k = (1. - gDirt)*1.15; vec3 o = vec3(0.); o.zy += (a.xy + a2.xy*.7)*w.x*k; o.xz += (b.xy + b2.xy*.7)*w.y*k + gx*gDirt*.8*nr; o.xy += (c.xy + c2.xy*.7)*w.z*k; gN2 = normalize(N + o*(1. - smoothstep(60., 160., cd)*.7)); }
    #endif`,
    rough: "roughnessFactor = mix(.80 - lum*.35, .97, gDirt);", normal: "normal = normalize((viewMatrix*vec4(gN2, 0.)).xyz);" };
  MAT.fDecl += "\nfloat sstepOut(float d) { return smoothstep(110., 175., d)*.34; }";
  function build() {                                  // the ground: small squares on the course, big ones around it
    const mat = wMat("crag", { roughness: 0.85, metalness: 0, envMapIntensity: 0.7 }, MAT), near = Q === 2 ? 1 : 2, BL = 64;
    // hollows (-) and edges (+): height against the mean height around it
    const cav = new Float32Array(W*HH), tmp = new Float32Array(W*HH), rB = 5; for (let j = 0; j < HH; j++) { let s = 0; for (let i = -rB; i < W; i++) { if (i + rB < W) s += H[j*W + i + rB]; if (i - rB - 1 >= 0) s -= H[j*W + i - rB - 1]; if (i >= 0) tmp[j*W + i] = s/(Math.min(W - 1, i + rB) - Math.max(0, i - rB) + 1); } }
    for (let i = 0; i < W; i++) { let s = 0; for (let j = -rB; j < HH; j++) { if (j + rB < HH) s += tmp[(j + rB)*W + i]; if (j - rB - 1 >= 0) s -= tmp[(j - rB - 1)*W + i]; if (j >= 0) cav[j*W + i] = B[j*W + i] - s/(Math.min(HH - 1, j + rB) - Math.max(0, j - rB) + 1); } }
    for (let tj = 0; tj < HH - 1; tj += BL) for (let ti = 0; ti < W - 1; ti += BL) {
      let md = 1e9; for (let b = 0; b <= 4; b++) for (let a = 0; a <= 4; a++) md = Math.min(md, trackDist((ti + a*BL/4)*C - PADG, (tj + b*BL/4)*C - PADG));
      const st = md < 104 ? near : md < 175 ? 2 : md < 420 ? 4 : 8, xs = [], ys = []; for (let i = ti; i < Math.min(W - 1, ti + BL); i += st) xs.push(i); xs.push(Math.min(W - 1, ti + BL)); for (let j = tj; j < Math.min(HH - 1, tj + BL); j += st) ys.push(j); ys.push(Math.min(HH - 1, tj + BL));
      const nx = xs.length + 2, ny = ys.length + 2, P = new Float32Array(nx*ny*3), Nn = new Float32Array(nx*ny*3), A = new Float32Array(nx*ny*2), ix = []; let q = 0;
      for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++, q++) {       // the outer ring hangs down, so no gap shows between big and small squares
        const i = xs[Math.max(0, Math.min(xs.length - 1, a - 1))], j = ys[Math.max(0, Math.min(ys.length - 1, b - 1))], k = j*W + i, sk = !a || !b || a === nx - 1 || b === ny - 1, e = Math.max(1, st >> 1);
        P[q*3] = (i*C - PADG)*S; P[q*3+1] = B[k] - (sk ? 1.6 : 0); P[q*3+2] = (j*C - PADG)*S;
        const l = Math.max(0, i - e), r = Math.min(W - 1, i + e), t = Math.max(0, j - e), d = Math.min(HH - 1, j + e), gx = (B[j*W + r] - B[j*W + l])/((r - l)*C*S), gy2 = (B[d*W + i] - B[t*W + i])/((d - t)*C*S), m = 1/Math.hypot(gx, 1, gy2); Nn[q*3] = -gx*m; Nn[q*3+1] = m; Nn[q*3+2] = -gy2*m;
        A[q*2] = cav[k]; A[q*2+1] = 1 - sstep(70, 112, trackDist(i*C - PADG, j*C - PADG));
        if (a && b) ix.push(q - nx - 1, q - 1, q - nx, q - nx, q - 1, q);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(Nn, 3)); g.setAttribute("aK", new THREE.BufferAttribute(A, 2)); g.setIndex(ix); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; world.add(m);
    }
  }
  const swap = [];      // rocks: all the detail close by, a lighter model far away
  function detail() { if (Q < 2) return; for (const s of swap) { const b = s.m.boundingSphere, d = b ? camera.position.distanceTo(b.center) - b.radius : 0, g = d < 16 ? s.hi : s.lo; if (s.m.geometry !== g) s.m.geometry = g; s.m.castShadow = d < 60; } }
  const drawRocks = () => { buildWood(); buildWater(); swap.length = 0; natRocks("moss", rocks, 0xd9e0ea, false, { swap }); if (Q > 0) natRocks("moss", Q === 2 ? pebbles : pebbles.filter((_, i) => i%2), 0xd9e0ea, false, { small: true }); };

  // ---------- how a crawler drives ----------
  const G2 = 70, K1 = { f: 80, r: 92 }, CD = { f: 8.6, r: 9.4 }, KR = { f: 62, r: 104 }, CR = 8.5, HCG = 1.08, IP = 1.15, IR = 0.62, TILT_MAX = 0.52, DROOP = 0.5, BUMP = 0.62;
  const fresh = () => ({ z: 0, vz: 0, p: 0, pv: 0, q: 0, qv: 0, w: 0, s: [0, 0, 0, 0], sl: [0, 0], ax: [{ u: 0, f: 0 }, { u: 0, f: 0 }], air: [0, 0, 0, 0], over: 0, belly: 0, slip: 0, yr: 0 });
  // put a car down on the rocks, resting on its wheels
  function settle(c) {
    const sp = carById(c.car || me.car), w = c.cw = fresh(), fx = Math.cos(c.a), fy = Math.sin(c.a), h = [];
    for (let i = 0; i < 4; i++) { const X = sp.wx[i >> 1], Z = sp.wz[i >> 1]*(i & 1 ? -1 : 1); h.push(wheelH(c.x + (fx*X - fy*Z)/S, c.y + (fy*X + fx*Z)/S)); }
    const f = (h[0] + h[1])/2, r = (h[2] + h[3])/2; w.p = Math.atan((f - r)/(sp.wx[0] - sp.wx[1])); w.q = (Math.atan((h[0] - h[1])/(2*sp.wz[0])) + Math.atan((h[2] - h[3])/(2*sp.wz[1])))/2; w.z = r - sp.wx[1]*Math.sin(w.p) + 0.05;
    c.z = c.gh = c.lastGh = w.z; c.pitch = w.p; c.rollG = w.q; return w;
  }
  // floor it and the tires spin: a spinning tire holds much less than one that rolls. Easy is kinder, Pro is not
  const SPIN = { easy: 0.22, normal: 0.52, pro: 0.58 };
  const grip = () => 1.16*(WX === "rain" ? 0.84 : WX === "snow" ? 0.72 : 1);
  let spinT = 0;
  function step(c, inp, dt, locked, n) {
    const sp = carById(c.car || me.car), w = c.cw || settle(c), g = G2, easy = assist === "easy", tune = Math.sqrt(PH.maxF/sp.phys.vMax || 1);
    const gas = locked ? 0 : inp.gas, brk = locked ? 0 : inp.brk, vTop = sp.crawl.top*Math.max(0.9, Math.min(1.25, tune)), mu = grip()*(easy ? 1.12 : 1), dig = !locked && inp.drift;
    c.thr = gas || -brk; c.steer += (( locked ? 0 : inp.s) - c.steer)*Math.min(1, dt*7);
    const fx = Math.cos(c.a), fy = Math.sin(c.a); let v = c.vx*fx + c.vy*fy, vl = -c.vx*fy + c.vy*fx;
    // the motor turns all four wheels together. Let go and it holds itself, also on a steep slope
    const want = gas > 0 ? gas*vTop : brk > 0 ? -brk*vTop*0.6 : 0; const wind = want === 0 || want*w.w < 0 ? 300 : 75, lose = SPIN[assist] ?? 0.52; w.w += Math.max(-wind*dt, Math.min(wind*dt, want - w.w));
    const sp_ = Math.sin(w.p), cp = Math.cos(w.p), sq = Math.sin(w.q), cq = Math.cos(w.q); let Fz = 0, Tp = 0, Tq = 0, Ff = 0, Fl = 0, load = 0, slip = 0, fShare = 0;
    for (let e = 0; e < 2; e++) {
      const X = sp.wx[e], Z = sp.wz[e], k = e ? "r" : "f", bx = c.x + fx*X*cp/S, by = c.y + fy*X*cp/S, rx = -fy*Z*cq/S, ry = fx*Z*cq/S, hR = wheelH(bx + rx, by + ry), hL = wheelH(bx - rx, by - ry), d = 1.2;
      // slope under each wheel, along the car and across it
      const gR = (wheelH(bx + rx + fx*d, by + ry + fy*d) - wheelH(bx + rx - fx*d, by + ry - fy*d))/(2*d*S), gL = (wheelH(bx - rx + fx*d, by - ry + fy*d) - wheelH(bx - rx - fx*d, by - ry - fy*d))/(2*d*S);
      const lR = (wheelH(bx + rx - fy*d, by + ry + fx*d) - wheelH(bx + rx + fy*d, by + ry - fx*d))/(2*d*S), lL = (wheelH(bx - rx - fy*d, by - ry + fx*d) - wheelH(bx - rx + fy*d, by - ry - fx*d))/(2*d*S);
      const zx = w.z + X*sp_; let f = Math.atan2(hR - hL, 2*Z*cq) - w.q, u = (hR + hL)/2 - zx, airR = false, airL = false;
      if (f > TILT_MAX) { f = TILT_MAX; u = hR - Z*Math.sin(w.q + f) - zx; airL = true; } else if (f < -TILT_MAX) { f = -TILT_MAX; u = hL + Z*Math.sin(w.q + f) - zx; airR = true; }
      if (u < -DROOP) { u = -DROOP; airR = airL = true; }
      const rate = Math.max(-14, Math.min(14, (gR + gL)/2*v*S)) - (w.vz + X*w.pv), rateQ = Math.max(-9, Math.min(9, (gR - gL)*v*S/(2*Z))) - w.qv;
      let F = airR && airL ? 0 : K1[k]*(u + g/2/K1[k]) + CD[k]*rate + (u > BUMP*0.7 ? 900*(u - BUMP*0.7) : 0); F = Math.max(0, Math.min(g*2.6, F));
      const lim = F*Z*cq; let Tr = airR && airL ? 0 : KR[k]*f + CR*rateQ; if (airR) Tr = -lim; else if (airL) Tr = lim; Tr = Math.max(-lim, Math.min(lim, Tr));
      const nR = Math.max(0, F/2 + Tr/(2*Z)), nL = Math.max(0, F/2 - Tr/(2*Z)); if (nR < 0.4) airR = true; if (nL < 0.4) airL = true;
      Fz += F; Tp += X*cp*F; Tq += Tr; load += F; if (!e) fShare = F;
      // every wheel pushes along its own bit of rock, never harder than it grips
      const ww = e && dig ? 0 : w.w;
      for (let r = 0; r < 2; r++) { const i = e*2 + r, nn = r ? nL : nR, t = Math.max(-3, Math.min(3, r ? gL : gR)), tl = Math.max(-1.6, Math.min(1.6, r ? lL : lR)), sl = ww - v*Math.sqrt(1 + t*t);
        w.s[i] = Math.max(-1, Math.min(1, w.s[i] + (sl - Math.abs(sl)*w.s[i])*dt/1.3)); const fr = Math.max(-mu, Math.min(mu, mu*w.s[i] + sl*0.012))*(1 - lose*Math.max(sstep(14, 40, Math.abs(sl)), sstep(34, 52, Math.abs(ww))*sstep(0.28, 0.6, Math.abs(t))));      // fast wheels on steep rock chatter and break loose
        Ff += nn*(fr - t)/Math.max(0.45, 1 + fr*t); Fl -= nn*tl; if (nn > 2) slip = Math.max(slip, Math.abs(sl)); w.air[i] = r ? airL : airR; }
      w.ax[e].u += (u - w.ax[e].u)*Math.min(1, dt*60); w.ax[e].f += (f - w.ax[e].f)*Math.min(1, dt*60);
    }
    // sideways the tires hold too, until the hill is too steep for them
    w.sl[0] = Math.max(-1, Math.min(1, w.sl[0] + (-vl - Math.abs(vl)*w.sl[0])*dt/1.3)); const muL = mu*Math.sqrt(Math.max(0.15, 1 - (Math.min(1, slip/40)**2)*0.6)); Fl += load*Math.max(-muL, Math.min(muL, muL*w.sl[0] - vl*0.05));
    // the skid plate: the belly can hang on a rock
    let belly = 0; const by0 = sp.crawl.belly; for (const X of [-1.0, 0, 1.0, sp.wx[0] + 0.7, sp.wx[1] - 0.5]) {
      const px = c.x + fx*X*cp/S, py = c.y + fy*X*cp/S, pen = height(px, py) - (w.z + X*sp_ + by0 + (Math.abs(X) > 1.5 ? 0.25 : 0)); if (pen <= 0) continue;
      const F = Math.min(g*1.6, 420*pen + Math.max(-20, -9*(w.vz + X*w.pv))), t = Math.max(-1.2, Math.min(1.2, (height(px + fx*3, py + fy*3) - height(px - fx*3, py - fy*3))/(6*S))); if (F <= 0) continue;
      Fz += F; Tp += X*F; Ff -= F*(0.42*Math.max(-1, Math.min(1, v/6)) + t*0.8); Fl -= F*0.4*Math.max(-1, Math.min(1, vl/6)); belly = Math.max(belly, F/g); }
    w.belly = belly; w.slip += (Math.min(1, slip/60) - w.slip)*Math.min(1, dt*10);
    // the body: up and down, nose, lean. The high centre is what tips it over
    const hc = HCG*(easy ? 0.86 : 1); w.vz += (Fz - g)*dt; w.pv += (Tp + g*hc*Math.sin(w.p) + Math.max(-g, Math.min(g, Ff))*hc*0.55)/IP*dt; w.qv += (Tq + g*hc*0.8*Math.sin(w.q) + Math.max(-g*0.5, Math.min(g*0.5, Fl*0.25))*hc)/IR*dt;
    w.pv *= Math.exp(-0.9*dt); w.qv *= Math.exp(-0.9*dt); w.pv = Math.max(-7, Math.min(7, w.pv)); w.qv = Math.max(-7, Math.min(7, w.qv));
    w.z += w.vz*dt; w.p += w.pv*dt; w.q += w.qv*dt;
    if (w.over > 0 || Math.abs(w.q) > 1.0 || Math.abs(w.p) > 1.12) {          // over it goes: it lies on its side for a moment, then somebody sets it back on its wheels
      if (!w.over && c === me && state !== "menu") { flash("ROLLED OVER!", 1100); emit("crash", { impact: 9 }); shake = 0.35; }
      w.over += dt; if (Math.abs(w.q) > 1.0 || Math.abs(w.p) < 1.12) { if (Math.abs(w.q) > 1.52) { w.q = Math.sign(w.q)*1.52; w.qv *= -0.2; } else w.qv += Math.sign(w.q)*16*dt; } else { if (Math.abs(w.p) > 1.5) { w.p = Math.sign(w.p)*1.5; w.pv *= -0.2; } }
      v *= Math.exp(-3*dt); vl *= Math.exp(-3*dt); const floor = height(c.x, c.y) + 0.2; if (w.z < floor) { w.z = floor; w.vz = Math.max(0, w.vz); }
      if (w.over > 1.7) { rightUp(c, w.over); return; }
    }
    v += Ff/S*dt; vl += Fl/S*dt; v = Math.max(-vTop*2.2, Math.min(vTop*2.2, v)); vl = Math.max(-160, Math.min(160, vl));
    if (!want && Math.abs(v) < 0.25 && Math.abs(vl) < 0.4) { v *= 0.9; vl *= 0.9; }
    // steering: the front wheels only turn the car when they carry weight
    const dl = c.steer*(sp.visSteer || 0.6), bite = Math.min(1, fShare/(g*0.22)), yr = v*Math.tan(dl)/((sp.wx[0] - sp.wx[1])/S)*bite*(dig ? 1.9 : 1) + (dig && Math.abs(w.w) > 20 ? dl*0.9*bite*Math.sign(w.w) : 0); w.yr += (yr - w.yr)*Math.min(1, dt*12); c.yr = w.yr; c.a += w.yr*dt;
    const nx = Math.cos(c.a), ny = Math.sin(c.a); c.vx = v*nx - vl*ny; c.vy = v*ny + vl*nx; c.x += c.vx*dt; c.y += c.vy*dt;
    worldEdge(c); if (treeCols.length) hitSolids(c, true);
    c.z = w.z; c.gh = c.lastGh = height(c.x, c.y); c.pitch = w.p; c.rollG = w.q; c.air = false; c.airT = 0; c.speed = v; c.lat = vl; c.ax = Ff/S; c.ay = 0; c.vz = 0; c.sl = 0; c.drifting = false; c.boost = 0; c.tumble = 0;
    if (!isFinite(w.z + w.vz + w.p + w.pv + w.q + w.qv + c.x + c.y + c.a + v + vl) || w.z > 80 || w.z < -40) { c.cw = null; resetToTrack(c); return; }
    if (locked) return;
    if (c === me && state !== "menu") { spinT = w.w > 45 && c.speed < 14 ? spinT + dt : Math.max(0, spinT - dt*2); if (spinT > 0.7) { spinT = -6; flash("TIRES SPINNING! TAP THE GAS", 1500); } }
    // stuck for long? Say what helps. Far off the course: bring it back
    const trying = Math.abs(want) > 20, slow = Math.hypot(c.vx, c.vy) < 7 && trying; c.stuckT = slow ? c.stuckT + dt : Math.max(0, c.stuckT - dt*2); if (c.stuckT > 3.2 && state !== "menu") { c.stuckT = -2; flash(isTouch ? "STUCK? BACK UP, OR TAP RESET" : "STUCK? BACK UP, OR PRESS R", 1500); }
    c.farT = n.dist > TW*2.4 ? c.farT + dt : 0; if (c.farT > 1.5) { resetToTrack(c); if (state !== "menu") flash("BACK ON THE COURSE", 800); }
    c.wrongT = !locked && v > 15 && Math.cos(angDiff(c.a, T[n.i].a)) < -0.4 && n.dist < TW ? (c.wrongT || 0) + dt : 0;
    if (c.wrongT > 1.2 && state === "race") { c.wrongT = -1.5; flash("WRONG WAY!", 900); }
  }
  // Easy: up again right there. Normal: a little back. Pro: back to the sign of this section, like in a real contest
  let rollU = -1e9, rollN = 0;
  function rightUp(c) { const u = uOf(sOf(c.x, c.y, nearest(c.x, c.y, -1).i)), sec = SEC.find(q => u > q.u0 && u < q.u1 + 60), near = Math.abs(u - rollU) < 170; rollN = near ? rollN + 1 : 1; rollU = u; const help = rollN >= 3; if (help) { rollN = 0; if (c === me && state !== "menu") flash("WE HELPED YOU PAST IT", 1500); }
    const to = help ? u + 95 : assist === "easy" || !sec ? u : assist === "pro" ? sec.u0 - 20 : Math.max(sec.u0 - 20, u - 110), p0 = place(to, lineOf(to)); if (to !== u) { c.x = p0[0]; c.y = p0[1]; }
    const i = nearest(c.x, c.y, -1).i, t = T[i], lat = Math.max(-70, Math.min(70, -(c.x - t.x)*Math.sin(t.a) + (c.y - t.y)*Math.cos(t.a))); Object.assign(c, STILL, { x: t.x - Math.sin(t.a)*lat, y: t.y + Math.cos(t.a)*lat, a: t.a, idx: i }); c.cw = null; flatNear(c); settle(c); c.mx = null; if (c === me) emit("reset"); }
  // the flattest place close by, so nobody is set down half on a boulder
  function flatNear(c) { let best = 1e9, bx = c.x, by = c.y; const t = T[nearest(c.x, c.y, c.idx).i]; for (const l of [0, -14, 14, -28, 28, -44, 44]) for (const f of [0, -16, -32]) { const x = c.x - Math.sin(t.a)*l + Math.cos(t.a)*f, y = c.y + Math.cos(t.a)*l + Math.sin(t.a)*f; if (trackDist(x, y) > 88) continue; const h = [[18, 12], [18, -12], [-18, 12], [-18, -12]].map(([a, b]) => wheelH(x + Math.cos(c.a)*a - Math.sin(c.a)*b, y + Math.sin(c.a)*a + Math.cos(c.a)*b)), r = Math.max(...h) - Math.min(...h) + (Math.abs(l) + Math.abs(f))*0.012; if (r < best) { best = r; bx = x; by = y; } } c.x = bx; c.y = by; }
  function reset(c) { flatNear(c); settle(c); }

  // ---------- wheel travel for the picture ----------
  // z: height of the car, p, q: nose and lean, ax: how far each axle moved and how much it is twisted
  function rig(m, x, y, z, a, pitch, air, dt) {
    const s = m.spec, R = m.rig || (m.rig = { z, p: 0, q: 0, ax: [{ u: 0, f: 0 }, { u: 0, f: 0 }], idx: -1, x, y });
    if (m.phys) { const w = m.phys; R.z = w.z; R.p = w.p; R.q = w.q; for (const e of [0, 1]) { R.ax[e].u = w.ax[e].u; R.ax[e].f = w.ax[e].f; } return R; }
    if (!m.live) { R.z = z; R.p = pitch; R.q = -(m.rollG || 0); R.ax[0].u = R.ax[1].u = R.ax[0].f = R.ax[1].f = 0; return R; }
    // other drivers, and every other track: read the ground under the four wheels
    const jump = Math.hypot(x - R.x, y - R.y) > 60; R.x = x; R.y = y; const k = jump || dt <= 0 ? 1 : 1 - Math.exp(-dt*(on ? 9 : 14)), k2 = jump ? 1 : 1 - Math.exp(-dt*26), fx = Math.cos(a), fy = Math.sin(a), n = on ? null : nearest(x, y, R.idx); if (n) R.idx = n.i;
    const gh = (px, py) => { if (on) return wheelH(px, py); const q = nearest(px, py, R.idx); return groundAt(px, py, q.i, q.d); }, h = [];
    for (let e = 0; e < 2; e++) for (const g of [1, -1]) h.push(gh(x + (fx*s.wx[e] - fy*s.wz[e]*g)/S, y + (fy*s.wx[e] + fx*s.wz[e]*g)/S));
    const F = (h[0] + h[1])/2, B2 = (h[2] + h[3])/2, tf = Math.atan((h[0] - h[1])/(2*s.wz[0])), tr = Math.atan((h[2] - h[3])/(2*s.wz[1])), L = s.wx[0] - s.wx[1], P0 = Math.atan((F - B2)/L), z0 = on ? B2 - s.wx[1]*Math.sin(P0) : z;
    if (air) { R.z = z; R.p += (pitch - R.p)*k; R.q += (0 - R.q)*k; for (const e of [0, 1]) { R.ax[e].u += (-DROOP*0.8 - R.ax[e].u)*k; R.ax[e].f += (0 - R.ax[e].f)*k; } return R; }
    R.z += ((on ? z0 : z) - R.z)*(on ? k : 1); R.p += ((on ? P0 : pitch) - R.p)*k; R.q += (Math.max(-0.9, Math.min(0.9, (tf + tr)*0.62)) - R.q)*k; if (m.flip) R.q = m.flip;
    [[F, tf], [B2, tr]].forEach(([hh, t], e) => { const u = Math.max(-DROOP, Math.min(BUMP, hh - (R.z + s.wx[e]*Math.sin(R.p)))), f = Math.max(-TILT_MAX, Math.min(TILT_MAX, t - R.q)); R.ax[e].u += (u - R.ax[e].u)*k2; R.ax[e].f += (f - R.ax[e].f)*k2; });
    return R;
  }

  // ---------- computer drivers ----------
  // they pick their way at walking pace: slower uphill, over big steps and in the bends
  function botSpeed(o) { const p = trackAt(o.s + 26), q = trackAt(o.s - 14), l = o.lane, h = (r, d) => wheelH(r.x - Math.sin(r.a)*(l + d), r.y + Math.cos(r.a)*(l + d)), rise = (h(p, 0) - h(q, 0))/4, rough = Math.abs(h(p, 12) - h(p, -12)); return Math.max(0.3, 1 - Math.max(0, rise)*0.75 - Math.max(0, -rise)*0.35 - rough*0.16); }
  const BOT_TOP = { easy: 36, medium: 46, hard: 57 };

  // ---------- borrowing a crawler ----------
  // any other car would get stuck on the first rock, so you get a Rock Boss for as long as you are here
  let loan = null;
  function lend() {
    const need = on && state !== "menu" && !Watch.on && !isCrawler(me.car);
    if (need) { loan = { car: me.car, color: me.color, look: me.look }; me.car = "rboss"; me.look = null; changed(); flash("YOU BORROWED A ROCK BOSS", 2200); }
    else if (loan && (!on || state === "menu" || Watch.on)) { const l = loan; loan = null; if (me.car === "rboss" && lsGet("rc_car") !== "rboss") { me.car = l.car; me.color = l.color; me.look = l.look; changed(); } }
  }
  function changed() { recolorMine(); applyCarPhysics(); me.cw = null; if (on) settle(me); if (channel && !solo) hello(false); updateLobby(); }
  // the name of each part of the course, once, when you get there
  let secNow = -1;
  function tick() { lend(); if (on) detail(); if (!on || state === "menu") { secNow = -1; return; } const u = uOf(Ls[me.idx] || 0), k = SEC.findIndex(s => u >= s.u0 - 60 && u < s.u1); if (k !== secNow) { secNow = k; if (k >= 0 && (state === "race" && !me.finished || state === "free")) flash(SEC[k].name.toUpperCase(), 1300); } }

  return { bake, build, drawRocks, step, settle, reset, rig, tick, lend, isCrawler, height, ground, wheelH, botSpeed, BOT_TOP, SEC, sFrom, uOf, inside, lineOf, get on() { return on; }, spotCam, get spots() { return spots; }, get rocks() { return rocks; }, get tubes() { return tubes; }, place, get loan() { return loan; }, centre: s => { const p = trackAt(s); return look(H, p.x, p.y); } };
})();

// ---------- scenery of Boulder Ridge: pine forest, course gates, boards and people standing at the rocks ----------
function crawlBoard(x, z, ry, txt, no) {        // a wooden trail sign with the name of the part of the course
  const y = gy(x, z); at(x, y, z, ry); for (const q of [-2.5, 2.5]) beam(K.wood, [q, -0.6, 0], [q, 4.3, 0], 0.17, 0x7a5a3c, LOW ? 5 : 7, 0.15); for (const [h, w] of [[3.55, 6.6], [2.35, 6.6]]) plank(K.wood, w, 1.1, 0.22, 0, h, 0.16, 0x9a7450, 0, 0, h > 3 ? 0.012 : -0.01);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 2.1), new THREE.MeshLambertMaterial({ transparent: true, map: canvasTex(512, 174, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "#f6ecd6"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "900 30px sans-serif"; c.fillText("SECTION " + no, w/2, 42); let f = 58; do { c.font = "900 " + f-- + "px sans-serif"; } while (c.measureText(txt).width > 480); c.fillText(txt, w/2, 132); }) }));
  m.position.set(0, 2.95, 0.30).applyMatrix4(frameM); m.rotation.y = ry; world.add(m);
}
function crawlGate(s, l0, l1) {                 // two markers you drive between, like in a real crawling contest: red on the left, green on the right
  const p = trackAt(s); for (const [l, c] of [[l0, 0xd8261c], [l1, 0x1f9a3c]]) { const x = p.x - Math.sin(p.a)*l, y = p.y + Math.cos(p.a)*l, h = Crawl.height(x, y); at(x*S, h, y*S, -p.a); beam(K.metal, [0, -0.6, 0], [0, 2.5, 0], 0.06, 0xd9dcdf, 6); K.matte.add(new THREE.CylinderGeometry(0.17, 0.17, 1.1, 10), mtx(0, 2.0, 0), c); K.matte.add(new THREE.CylinderGeometry(0.175, 0.175, 0.22, 10), mtx(0, 2.05, 0), 0xf4f4f0); }
}
PLACES.crag = {
  noTree: (x, z) => trackDist(x/S, z/S) < 215,
  props() {
    Crawl.SEC.forEach((q, i) => { const p = trackAt(Crawl.sFrom(q.u0 - 20)); let best = null, bd = 1e9; for (const o of Crawl.spots) { const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < bd) { bd = d; best = o; } } if (best) { best.used = true; crawlBoard(best.x*S, best.y*S, best.a + (Math.cos(best.a - (-p.a - Math.PI/2)) > 0 ? -0.35 : 0.35), q.name.toUpperCase(), i + 1); claim(best.x, best.y, 40); }
      crawlGate(Crawl.sFrom(q.u0), -44, 44); });
    // little groups stand where the course is hard
    let n = 0; for (const o of Crawl.spots) { if (o.used) continue; const hard = Crawl.SEC.some(q => o.u > q.u0 - 10 && o.u < q.u1 + 10); if (rand() > (hard ? 0.30 : 0.07)*(LOW ? 0.6 : 1)) continue; const c = 1 + (rand()*2.6 | 0); for (let k = 0; k < c; k++) { const w = (k - (c - 1)/2)*3.4 + (rand() - 0.5), x = o.x*S + Math.cos(o.a)*w, z = o.y*S - Math.sin(o.a)*w; person(rand() < 0.16 ? "cheer" : "stand", x, Crawl.ground(x/S, z/S), z, o.a + (rand() - 0.5)*0.5); n++; } o.used = true; claim(o.x, o.y, 45); }
  },
  fence(x0, z0, x1, z1, c, st, ry) { for (let k = 0; k < c; k++) { const f = (k + 0.5)/c, x = x0 + (x1 - x0)*f, z = z0 + (z1 - z0)*f, h = q => gy(x + Math.cos(ry)*q, z - Math.sin(ry)*q) - gy(x, z); at(x, gy(x, z), z, ry); beam(K.wood, [-st/2, h(-st/2) - 1, 0], [-st/2, h(-st/2) + 4, 0], 0.4, 0x7a5a3c, LOW ? 5 : 7, 0.36); for (const q of [1.8, 3.4]) beam(K.wood, [-st/2 - 0.3, h(-st/2) + q, 0], [st/2 + 0.3, h(st/2) + q + (k%3 - 1)*0.12, 0], 0.2, 0x8f6d4a, 5); } },
  nature() {
    natBegin(); const taken = Crawl.spots.filter(o => o.used).map(o => ({ x: o.x, y: o.y, g: 60 }));
    buildTrees({ taken, n: 190, gap: 74, seed: 5.1, lo: 0.30, hi: 0.52, warm: 0.45, near: 128, nFar: 760, far: 330, gapFar: 80, mix: [["firt", 1, 17, 36]], farMix: [["firt", 1, 24, 42]], nBush: 170, bushMix: [["bush", 0.4, 1.8, 3.6], ["bush2", 0.35, 1.4, 2.6], ["dry", 0.25, 1.2, 2.2]] });
    natRnd = 4242; Crawl.drawRocks();
    natGrassBuild({ file: "g_dry", cells: [0.4, 0.4, 0.12, 0.08], n: [300, 1500, 3600], size: 1.25, root: 0x6a6038, tint: 0xf2e6b4, boost: 1.7, dens: (x, y) => trackDist(x, y) < 135 ? 0 : 0.12 + 0.75*sstep(0.42, 0.60, fbm(x/120 + 5, y/120, 3)) });
    natEnd();
  },
};
