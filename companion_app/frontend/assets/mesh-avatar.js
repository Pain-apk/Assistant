/*! fflate
MIT License

Copyright (c) 2026 Arjun Barrett

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
function Je(e, t) {
  const n = [0];
  for (let i = 1; i < e.length; i++) n.push(n.at(-1) + Math.hypot(e[i][0] - e[i - 1][0], e[i][1] - e[i - 1][1]));
  const r = Math.max(0, Math.min(1, t)) * n.at(-1);
  let o = 1;
  for (; o < e.length - 1 && n[o] < r; ) o++;
  const s = (r - n[o - 1]) / Math.max(1e-9, n[o] - n[o - 1]);
  return e[o - 1].map((i, u) => i + (e[o][u] - i) * s);
}
const Pt = (e) => e.slice(1).reduce((t, n, r) => t + Math.hypot(n[0] - e[r][0], n[1] - e[r][1]), 0);
function qn(e, t) {
  let n = 0;
  const r = Pt(e), o = [];
  for (let i = 1; i < e.length; i++) {
    const u = e[i - 1], y = e[i], v = y[0] - u[0], m = y[1] - u[1], l = Math.hypot(v, m);
    for (let c = 1; c < t.length; c++) {
      const f = t[c - 1], h = t[c], p = h[0] - f[0], d = h[1] - f[1], w = v * d - m * p;
      if (Math.abs(w) < 1e-9) continue;
      const a = ((f[0] - u[0]) * d - (f[1] - u[1]) * p) / w, g = ((f[0] - u[0]) * m - (f[1] - u[1]) * v) / w;
      a >= -1e-8 && a <= 1 + 1e-8 && g >= -1e-8 && g <= 1 + 1e-8 && o.push((n + a * l) / r);
    }
    n += l;
  }
  const s = o.filter((i, u) => o.findIndex((y) => Math.abs(i - y) < 1e-7) === u);
  if (s.length !== 1) throw new RangeError("Each tier must cross every column exactly once");
  return s[0];
}
function kn(e) {
  const t = !!(e.seams?.length || e.tiers?.length), n = e.seams?.length || (e.columns ?? 8), r = e.seams?.length ? e.seams : Array.from({ length: n }, (m, l) => [Je(e.waist, l / (n - 1)), Je(e.hem, l / (n - 1))]);
  if (t && r.some((m) => Pt(m) < 1)) throw new RangeError("Columns must have nonzero source length");
  const o = r.map((m) => [0, ...e.tiers?.length ? e.tiers.map((l) => qn(m, l)) : [0.5], 1]);
  for (const m of o) if (m.some((l, c) => c > 0 && l - m[c - 1] < 1e-3)) throw new RangeError("Tier intersections must be ordered from waist to hem, with nonzero links");
  const s = o[0].length - 1, i = t ? Math.max(2, Math.ceil(((e.rows ?? 5) - 1) / s)) : 0, u = t ? s * i + 1 : e.rows ?? 5, y = new Float64Array(u * n * 2), v = [];
  for (let m = 0; m < n; m++) {
    v[m] = [];
    for (let l = 0; l < u; l++) {
      const c = t ? Math.min(s - 1, Math.floor(l / i)) : 0, f = t ? (l - c * i) / i : l / (u - 1), h = t ? o[m][c] + (o[m][c + 1] - o[m][c]) * f : f;
      v[m].push(h), y.set(Je(r[m], h), (l * n + m) * 2);
    }
  }
  if (t) for (let m = 0; m < u - 1; m++) for (let l = 0; l < n - 1; l++) {
    const c = (m * n + l) * 2, f = c + 2, h = c + n * 2, p = h + 2, d = (w, a, g) => (y[a] - y[w]) * (y[g + 1] - y[w + 1]) - (y[a + 1] - y[w + 1]) * (y[g] - y[w]);
    if (d(c, f, p) <= 1e-6 || d(c, p, h) <= 1e-6) throw new RangeError("Columns must be ordered left to right without crossing");
  }
  return { custom: t, cols: n, rows: u, rest: y, seams: r, joints: o, fractions: v, lengths: r.map(Pt), top: r.map((m) => m[0]) };
}
const he = (e, t, n) => {
  (typeof e != "number" || !Number.isFinite(e)) && n.push(`${t}: expected a finite number`);
}, Me = (e, t, n) => {
  he(e, t, n), typeof e == "number" && e <= 0 && n.push(`${t}: must be positive`);
}, De = (e, t, n) => {
  he(e, t, n), typeof e == "number" && e < 0 && n.push(`${t}: must be nonnegative`);
}, Jn = (e, t, n) => {
  De(e, t, n), typeof e == "number" && (!Number.isInteger(e) || e > 8) && n.push(`${t}: expected an integer from 0 to 8`);
}, Fe = (e, t, n) => {
  Me(e, t, n), typeof e == "number" && !Number.isInteger(e) && n.push(`${t}: expected an integer`);
}, ot = (e, t, n) => {
  he(e, t, n), typeof e == "number" && !Number.isInteger(e) && n.push(`${t}: expected an integer`);
}, yt = (e, t, n) => {
  (typeof e != "string" || !e.trim()) && n.push(`${t}: expected a non-empty string`);
}, Re = (e, t = 0, n = 1 / 0) => (r, o, s) => {
  if (!Array.isArray(r)) {
    s.push(`${o}: expected an array`);
    return;
  }
  (r.length < t || r.length > n) && s.push(`${o}: expected ${t}..${n} items`), r.forEach((i, u) => e(i, `${o}[${u}]`, s));
}, de = Re(he, 2, 2), Se = (e, t, n) => {
  de(e, t, n), Array.isArray(e) && e.length === 2 && e[0] >= e[1] && n.push(`${t}: start must be less than end`);
}, ue = (e, t = []) => (n, r, o) => {
  if (!n || typeof n != "object" || Array.isArray(n)) {
    o.push(`${r}: expected an object`);
    return;
  }
  const s = n;
  for (const [i, u] of Object.entries(e))
    s[i] === void 0 && t.includes(i) || u(s[i], `${r}.${i}`, o);
}, ft = { cx: he, cy: he, rx: Me, ry: Me }, $e = ue(ft), st = Re(de, 3), Xe = Re(de, 2), Ke = (e, t, n) => {
  he(e, t, n), typeof e == "number" && (e < 0 || e > 1) && n.push(`${t}: must be between 0 and 1`);
}, Kn = (e) => ue({
  version: (t, n, r) => {
    t !== 1 && r.push(`${n}: only version 1 is supported`);
  },
  image: ue({ width: Fe, height: Fe }),
  head: ue({
    ...ft,
    shiftX: he,
    shiftY: he,
    pivotX: he,
    pivotY: he,
    maxRoll: he,
    weightBand: Se,
    turnBand: Se
  }),
  body: ue({
    pivotX: he,
    pivotY: he,
    maxRoll: he,
    breathBand: Se,
    rollBand: Se,
    chest: $e,
    shoulders: Re($e),
    hip: ue({ shift: he, band: Se })
  }, ["hip"]),
  face: ue({
    nose: $e,
    mouth: $e,
    eyeA: $e,
    eyeB: $e,
    earL: $e,
    earR: $e,
    brow: ue({ ...ft, band: Se }),
    jaw: ue({ ...ft, band: Se })
  }),
  buns: ue({ bunL: $e, bunR: $e }, ["bunL", "bunR"]),
  eyes: Re(ue({
    opening: st,
    roi: st,
    x0: he,
    x1: he,
    top: Re(he, 24, 24),
    bot: Re(he, 24, 24)
  }, e ? ["x0", "x1", "top", "bot"] : []), 2, 2),
  mouth: ue({
    cx: he,
    cy: he,
    angle: he,
    halfLen: Me,
    bow: he,
    area: ue({ ...ft, angle: he })
  }),
  cheeks: Re(de, 2, 2),
  strands: Re(ue({ name: yt, nodes: Xe, sigma: Me, k: Me, max: Me })),
  accessories: Re(ue({
    name: yt,
    pivot: de,
    tip: de,
    split: Ke,
    box: Re(ot, 4, 4),
    color: ue({ redness: Ke, minRed: he })
  })),
  hand: ue({
    outline: st,
    jaw: Xe,
    jawRange: Se,
    background: st,
    elbow: de,
    wrist: de,
    knuckle: de,
    contact: de,
    forearmShare: Ke,
    armBand: Se,
    wristBand: Se,
    handBand: Se,
    fingerXBand: Se,
    fingerYBand: Se,
    pinBand: Se
  }),
  cloth: Re(ue({
    name: yt,
    outline: st,
    waist: Xe,
    hem: Xe,
    columns: Fe,
    rows: Fe,
    stiffness: Me,
    damping: Me,
    max: Me,
    tierGain: Me,
    highModeDamping: Me,
    responseGain: Me,
    swing: Me,
    follow: Ke,
    cohesion: Jn,
    wind: De,
    behind: (t, n, r) => {
      typeof t != "boolean" && r.push(`${n}: expected a boolean`);
    },
    parent: yt,
    scale: Me,
    seams: Re(Xe, 0, 64),
    tiers: Re(Xe, 0, 8)
  }, ["tierGain", "highModeDamping", "seams", "tiers", "responseGain", "columns", "rows", "stiffness", "damping", "max", "swing", "follow", "cohesion", "wind", "behind", "parent", "scale"])),
  legs: ue({
    spine: Ke,
    bob: De,
    twist: De,
    pelvis: de,
    shift: De,
    tilt: De,
    bend: De,
    band: Se,
    split: Xe,
    left: ue({ hip: de, knee: de, ankle: de }),
    right: ue({ hip: de, knee: de, ankle: de })
  }, ["spine", "bob", "twist"]),
  arms: ue({
    swing: De,
    bend: De,
    inward: Ke,
    left: ue({ shoulder: de, elbow: de, wrist: de, split: Xe }),
    right: ue({ shoulder: de, elbow: de, wrist: de, split: Xe })
  }, ["swing", "bend", "inward"]),
  mesh: ue({
    baseCell: Fe,
    fine: ue({
      x0: ot,
      x1: ot,
      y0: ot,
      y1: ot,
      cell: Fe
    }),
    handCell: Fe,
    tasselCell: Fe,
    eyeBallCell: Fe,
    eyeCell: Fe,
    spriteCell: Fe,
    clothCell: Fe
  }, ["clothCell"]),
  view: ue({ padTop: he, padSide: he, gazeCenter: de, irisTravel: Me }, ["gazeCenter", "irisTravel"])
}, ["buns", "strands", "accessories", "hand", "cloth", "legs", "arms"]);
function Ln(e, t = {}) {
  const n = [];
  if (Kn(t.draft ?? !1)(e, "rig", n), n.length) return n;
  const r = e;
  r.eyes.forEach((s, i) => {
    const u = ["x0", "x1", "top", "bot"];
    if (!(t.draft && u.every((y) => s[y] === void 0))) {
      if (u.some((y) => s[y] === void 0)) {
        n.push(`rig.eyes[${i}]: supply all x0/x1/top/bot fields or omit all in a draft`);
        return;
      }
      s.x0 >= s.x1 && n.push(`rig.eyes[${i}].x1: must exceed x0`), s.top.some((y, v) => y > s.bot[v]) && n.push(`rig.eyes[${i}].top: must not exceed bottom curve`);
    }
  }), (r.mesh.fine.x0 >= r.mesh.fine.x1 || r.mesh.fine.y0 >= r.mesh.fine.y1) && n.push("rig.mesh.fine: rectangle must have positive area"), (r.view.padTop <= -1 || r.view.padTop >= 1 || r.view.padSide <= -0.5) && n.push("rig.view: margins must leave a positive viewport");
  for (const [s, i] of (r.strands ?? []).entries())
    i.nodes.some((u, y) => y > 0 && u[0] === i.nodes[y - 1][0] && u[1] === i.nodes[y - 1][1]) && n.push(`rig.strands[${s}].nodes: consecutive nodes must differ`);
  for (const [s, i] of (r.accessories ?? []).entries())
    (i.box[0] < 0 || i.box[1] < 0 || i.box[2] > r.image.width || i.box[3] > r.image.height) && n.push(`rig.accessories[${s}].box: rectangle must stay inside the image`), (i.split <= 0 || i.split >= 1) && n.push(`rig.accessories[${s}].split: must be strictly between 0 and 1`), i.pivot.every((u, y) => u === i.tip[y]) && n.push(`rig.accessories[${s}].tip: must differ from pivot`), (i.box[0] >= i.box[2] || i.box[1] >= i.box[3]) && n.push(`rig.accessories[${s}].box: rectangle must have positive area`);
  const o = /* @__PURE__ */ new Set();
  if (r.legs) {
    (r.legs.twist ?? 0) > 15 && n.push("rig.legs.twist: must be between 0 and 15 degrees");
    const s = r.legs;
    for (const i of ["left", "right"]) {
      const u = s[i];
      s.band[0] < u.hip[1] && u.hip[1] < u.knee[1] && u.knee[1] < u.ankle[1] || n.push(`rig.legs.${i}: require band start < hip y < knee y < ankle y`);
    }
    s.split.some((i, u) => u > 0 && i[1] <= s.split[u - 1][1]) && n.push("rig.legs.split: y coordinates must increase");
  }
  if (r.arms) {
    (r.arms.swing ?? 4) > 10 && n.push("rig.arms.swing: must be between 0 and 10 degrees"), (r.arms.bend ?? 6) > 12 && n.push("rig.arms.bend: must be between 0 and 12 degrees");
    for (const s of ["left", "right"]) {
      const i = r.arms[s], u = `rig.arms.${s}`;
      i.shoulder[1] < i.elbow[1] && i.elbow[1] < i.wrist[1] || n.push(`${u}: require shoulder y < elbow y < wrist y`);
      for (const [y, v] of Object.entries({ shoulder: [i.shoulder], elbow: [i.elbow], wrist: [i.wrist], split: i.split }))
        v.some(([m, l]) => m < 0 || l < 0 || m >= r.image.width || l >= r.image.height) && n.push(`${u}.${y}: points must stay inside the image`);
      if (i.split.some((y, v) => v > 0 && y[1] <= i.split[v - 1][1]))
        n.push(`${u}.split: y coordinates must increase`);
      else {
        const y = (v) => {
          let m = 0;
          for (; m < i.split.length - 2 && v > i.split[m + 1][1]; ) m++;
          const l = i.split[m], c = i.split[m + 1], f = Math.max(0, Math.min(1, (v - l[1]) / (c[1] - l[1])));
          return l[0] + (c[0] - l[0]) * f;
        };
        [i.elbow, i.wrist].some(([v, m]) => s === "left" ? y(m) <= v : y(m) >= v) && n.push(`${u}.split: must lie on the body side of elbow and wrist`);
      }
    }
  }
  for (const [s, i] of (r.cloth ?? []).entries()) {
    if ((!/^[A-Za-z0-9_-]+$/.test(i.name) || o.has(i.name)) && n.push(`rig.cloth[${s}].name: must be a unique layer-safe name`), i.parent !== void 0 && !o.has(i.parent) && n.push(`rig.cloth[${s}].parent: must name an earlier cloth entry`), ((i.columns ?? 2) < 2 || (i.rows ?? 2) < 2) && n.push(`rig.cloth[${s}]: columns and rows must be at least 2`), i.seams?.length === 1 && n.push(`rig.cloth[${s}].seams: at least two columns required`), i.seams?.length || i.tiers?.length) {
      i.seams?.some((u) => u.some((y, v) => v > 0 && y[1] <= u[v - 1][1])) && n.push(`rig.cloth[${s}].seams: y must increase from waist to hem`);
      try {
        kn(i);
      } catch (u) {
        n.push(`rig.cloth[${s}]: ${u instanceof Error ? u.message : String(u)}`);
      }
    }
    o.add(i.name);
  }
  return n;
}
function en(e) {
  const t = Ln(e);
  if (t.length) throw new Error(`Invalid rig:
${t.join(`
`)}`);
  return structuredClone(e);
}
const Qe = (e, t, n) => Math.max(t, Math.min(n, e)), Ye = (e, t, n) => {
  const r = Qe((n - e) / (t - e), 0, 1);
  return r * r * (3 - 2 * r);
}, At = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1]), vt = (e, t, n) => {
  const r = e[0] - t[0], o = e[1] - t[1], s = Math.cos(n), i = Math.sin(n);
  return [t[0] + r * s - o * i, t[1] + r * i + o * s];
};
function cn(e, t, n, r) {
  const o = At(e, t), s = At(n, r), i = (t[0] - e[0]) / o, u = (t[1] - e[1]) / o, y = (r[0] - n[0]) / s, v = (r[1] - n[1]) / s, m = s / o, l = [
    y * m * i + v * u,
    y * m * u - v * i,
    v * m * i - y * u,
    v * m * u + y * i
  ];
  return [...l, n[0] - l[0] * e[0] - l[1] * e[1], n[1] - l[2] * e[0] - l[3] * e[1]];
}
const hn = (e, t) => [t[0] * e[0] + t[1] * e[1] + t[4], t[2] * e[0] + t[3] * e[1] + t[5]], kt = Object.freeze({ spine: 0.7, bob: 2, twist: 0 });
function Qn(e, t, n = null) {
  if (!e) return null;
  const r = [e.left, e.right].map((L, C) => {
    const X = At(L.hip, L.knee), U = At(L.knee, L.ankle), P = Math.min(X, U) * 0.05, I = Math.hypot(X, P), re = Math.hypot(U, P), Q = L.ankle[0] - L.hip[0], q = L.ankle[1] - L.hip[1], B = Q * (L.knee[1] - L.hip[1]) - q * (L.knee[0] - L.hip[0]);
    return { ...L, u: I, v: re, depth: P, lateral: B / Math.hypot(Q, q), side: Math.sign(B) || (C ? 1 : -1) };
  }), o = (e.twist ?? 0) > 0, s = (e.twist ?? 0) * Math.PI / 180, i = Math.max(1, ...r.map((L) => Math.abs(L.hip[0] - e.pelvis[0]) * 1.35)), u = Math.max(t.chest.rx, ...t.shoulders.map((L) => Math.abs(L.cx - t.chest.cx) + L.rx)), y = [0, 0], v = [0, 0];
  let m = 0;
  const l = (L, C, X, U) => {
    const P = L - C, I = Math.max(0, 1 - (P / X) ** 2);
    return P * (Math.cos(U) - 1) + X * 0.75 * I * I * Math.sin(U);
  }, c = [0, 0, 0], f = [0, 0, 0];
  let h = 0, p = 0, d = 0, w = 0, a;
  function g(L, C) {
    const X = Qe(L.weightShift ?? 0, -1, 1), U = Math.min(Math.max(C, 0), 0.05), P = v[0], I = o ? s * Qe(0.4 * X + (U ? 0.6 * Math.tanh((X - d) / U) : 0), -1, 1) : 0;
    if (!U)
      o && (y.fill(I), v.fill(0), m = 0), c.fill(X), f.fill(0), h = 0, p = 0;
    else {
      const re = (e.bob ?? kt.bob) * Math.min(1, Math.abs(X - d) / U / 1.5), Q = Math.ceil(U * 240), q = U / Q;
      for (let B = 0; B < Q; B++) {
        for (let G = 0; G < 3; G++) {
          const oe = G ? c[G - 1] : X;
          f[G] += (576 * (oe - c[G]) - 2 * 0.9 * 24 * f[G]) * q, c[G] += f[G] * q;
        }
        if (o) for (let G = 0; G < 2; G++) {
          const oe = G ? y[0] : I;
          v[G] += (196 * (oe - y[G]) - 2 * 0.95 * 14 * v[G]) * q, y[G] += v[G] * q;
        }
        p += (576 * (re - h) - 2 * 0.9 * 24 * p) * q, h += p * q;
      }
    }
    o && U && (m = (v[0] - P) / U), d = X, w++;
  }
  const x = Math.min(...r.map((L) => L.ankle[1]));
  let b, A, k;
  function N(L) {
    const C = Qe(L.weightShift ?? 0, -1, 1), X = Qe(L.bodyAngleX ?? 0, -10, 10);
    if (C === b && X === A && w === a) return k;
    b = C, A = X, a = w;
    const U = -e.tilt * C, P = e.shift * C + X / 10 * (t.hip?.shift ?? e.shift), I = o ? w ? y[0] : s * 0.4 * C : 0, re = o ? -(1 - (e.spine ?? kt.spine)) * (w ? y[1] : I) : 0, Q = (V) => {
      const M = vt(V, e.pelvis, U);
      return o && (M[0] += l(V[0], e.pelvis[0], i, I)), M[0] += P, M;
    }, q = r.map((V) => Q(V.hip)), B = r.map((V, M) => V.lateral + V.side * e.bend * Math.max(0, M ? -C : C) ** 2), G = C * C + (X / 10) ** 2, oe = e.bend ** 2 / Math.min(...r.map((V) => V.u + V.v)) * G, Z = (V) => (V + Math.hypot(V, oe)) / 2;
    let te = h + e.bend ** 2 / Math.min(...r.map((V) => V.u + V.v)) * C * C;
    for (let V = 0; V < r.length; V++) {
      const M = r[V], S = q[V], O = S[0] - M.ankle[0], _ = Math.sqrt(Math.max(0, M.u * M.u - B[V] ** 2)) + Math.sqrt(Math.max(0, M.v * M.v - B[V] ** 2)), j = M.ankle[1] - Math.sqrt(Math.max(0, _ * _ - O * O)) - S[1];
      te += Z(j - te);
    }
    const se = r.map((V, M) => {
      const S = [q[M][0], q[M][1] + te], O = V.ankle;
      if (!C && !X && !h && !I) return {
        hip: V.hip,
        knee: V.knee,
        ankle: O,
        hip3: [...V.hip, 0],
        knee3: [...V.knee, V.depth],
        ankle3: [...O, 0],
        upper: [1, 0, 0, 1, 0, 0],
        lower: [1, 0, 0, 1, 0, 0]
      };
      const _ = O[0] - S[0], j = O[1] - S[1], H = Math.hypot(_, j), F = (V.u * V.u - V.v * V.v + H * H) / (2 * H), z = Math.sqrt(Math.max(0, V.u * V.u - F * F)), W = [
        S[0] + _ / H * F - j / H * B[M],
        S[1] + j / H * F + _ / H * B[M]
      ], K = Math.sqrt(Math.max(0, z * z - B[M] ** 2));
      return {
        hip: S,
        knee: W,
        ankle: O,
        hip3: [...S, 0],
        knee3: [...W, K],
        ankle3: [...O, 0],
        upper: cn(V.hip, V.knee, S, W),
        lower: cn(V.knee, V.ankle, W, O)
      };
    });
    return k = {
      ws: C,
      bx: X,
      angle: U,
      shift: P,
      drop: te,
      bones: se,
      ...o && { twist: { pelvis: I, shoulder: re, head: 0, acceleration: m } },
      trunk: { spine: c[0], chest: c[1], head: c[2], bob: h }
    }, k;
  }
  function $(L) {
    const C = e.split;
    let X = 0;
    for (; X < C.length - 2 && L > C[X + 1][1]; ) X++;
    const U = C[X], P = C[X + 1], I = Qe((L - U[1]) / (P[1] - U[1]), 0, 1);
    return U[0] + (P[0] - U[0]) * I;
  }
  function Y(L, C) {
    const X = C >= e.split[0][1] ? +(L >= $(C)) : Ye($(C) - 4, $(C) + 4, L), U = r.map((P) => ({
      leg: Ye(e.band[0], P.hip[1], C),
      shin: Ye(P.knee[1] - 45, P.knee[1] + 45, C),
      pin: 1 - Ye(P.ankle[1] - 55, P.ankle[1], C)
    }));
    return { right: X, perBone: U };
  }
  function D(L, C, X, U, P) {
    const I = N(P);
    if (!I.ws && !I.bx && !I.trunk.chest && !I.trunk.head && !h && !I.twist?.pelvis && !I.twist?.shoulder) return;
    const re = [e.pelvis[0] + I.shift, e.pelvis[1] + I.drop], Q = 1 - Ye(Math.min(t.chest.cy, e.pelvis[1] - 1), e.pelvis[1], X), q = 1 - Ye(...e.band, X), B = e.spine ?? kt.spine, G = e.tilt * (1 - B) * I.trunk.chest, oe = e.shift * (1.12 * I.trunk.chest - I.ws) + Math.sin(G) * Math.max(0, e.pelvis[1] - t.chest.cy), Z = (M) => {
      const S = vt(M, e.pelvis, I.angle);
      S[0] += I.shift, S[1] += I.drop;
      const O = vt(S, re, (G - I.angle) * q);
      return O[0] += oe * Q, O;
    }, te = Z(L);
    if (n) {
      const M = 1 - Ye(...n.weightBand, X), S = Z([n.pivotX, n.pivotY]), O = -e.tilt * (1 - B) * I.trunk.head * M, _ = vt(te, S, O);
      te[0] = _[0] + e.shift * 1.12 * (I.trunk.head - I.trunk.chest) * M, te[1] = _[1];
    }
    if (o) {
      const M = t.chest.cy + Math.max(40, (e.pelvis[1] - t.chest.cy) * 0.5), S = Ye(t.chest.cy, M, X), O = I.twist.shoulder + (I.twist.pelvis - I.twist.shoulder) * S, _ = t.chest.cx + (e.pelvis[0] - t.chest.cx) * S, j = u + (i - u) * S, H = n ? Ye(...n.weightBand, X) : 1;
      te[0] += l(C, _, j, O) * H;
    }
    let se = 0, V = 0;
    r.forEach((M, S) => {
      const O = I.bones[S], _ = U.perBone[S], j = hn(L, O.upper), H = hn(L, O.lower), F = j[0] + (H[0] - j[0]) * _.shin, z = j[1] + (H[1] - j[1]) * _.shin, W = S ? U.right : 1 - U.right;
      se += ((te[0] - L[0]) * (1 - _.leg) + (F - L[0]) * _.leg) * _.pin * W, V += ((te[1] - L[1]) * (1 - _.leg) + (z - L[1]) * _.leg) * _.pin * W;
    }), L[0] += se, L[1] += V;
  }
  function R(L) {
    return 1 - Ye(x - 55, x, L);
  }
  return { frame: N, weights: Y, apply: D, pin: R, step: g };
}
const qe = (e, t, n) => Math.max(t, Math.min(n, e)), at = (e, t = 0) => Number.isFinite(e) ? e : t, it = (e, t, n) => {
  const r = qe((n - e) / Math.max(1e-6, t - e), 0, 1);
  return r * r * (3 - 2 * r);
}, Lt = (e, t, n) => {
  const r = e[0] - t[0], o = e[1] - t[1], s = Math.cos(n), i = Math.sin(n);
  return [t[0] + r * s - o * i, t[1] + r * i + o * s];
}, mt = Object.freeze({ swing: 4, bend: 6, inward: 0.4 });
function er(e, t, n = null) {
  if (!e) return null;
  const r = qe(at(e.swing, mt.swing), 0, 10) * Math.PI / 180, o = qe(at(e.bend, mt.bend), 0, 12) * Math.PI / 180, s = qe(at(e.inward, mt.inward), 0, 1), i = [e.left, e.right];
  function u(l, c) {
    let f = 0;
    for (; f < l.length - 2 && c > l[f + 1][1]; ) f++;
    const h = l[f], p = l[f + 1], d = qe((c - h[1]) / Math.max(1e-6, p[1] - h[1]), 0, 1);
    return h[0] + (p[0] - h[0]) * d;
  }
  function y(l, c) {
    return i.map((f, h) => {
      const p = Math.max(1, f.elbow[1] - f.shoulder[1]), d = Math.max(1, f.wrist[1] - f.elbow[1]), w = Math.max(1, Math.min(p, d, t.chest.ry) * 0.2), a = u(f.split, c), g = h ? l - a : a - l, x = +(g >= 0), b = it(-w, w, g), A = it(f.split[0][1] - w, f.split[0][1], c);
      return {
        arm: (b + (x - b) * A) * it(f.shoulder[1], f.shoulder[1] + p * 0.55, c) * (1 - it(f.split.at(-1)[1], f.split.at(-1)[1] + w, c)),
        forearm: it(f.elbow[1] - w, f.elbow[1] + w, c)
      };
    });
  }
  function v(l, c = (f) => [...f]) {
    return i.map((f, h) => {
      const p = h ? "R" : "L", d = h ? -1 : 1, w = qe(at(l[`armSwing${p}`]), -1, 1);
      return {
        shoulder: c(f.shoulder),
        elbow: c(f.elbow),
        swing: d * r * w * (w < 0 ? s : 1),
        // Flex inward; negative values never hyper-extend the elbow.
        bend: -d * o * qe(at(l[`elbowBend${p}`]), 0, 1)
      };
    });
  }
  function m(l, c, f, h, p, d = v(p)) {
    const w = [...l];
    d.forEach((a, g) => {
      if (!h[g].arm || !a.swing && !a.bend) return;
      const x = a.swing ? Lt(w, a.shoulder, a.swing) : w, b = a.swing ? Lt(a.elbow, a.shoulder, a.swing) : a.elbow, A = a.bend ? Lt(x, b, a.bend) : x;
      l[0] += (x[0] - w[0] + (A[0] - x[0]) * h[g].forearm) * h[g].arm, l[1] += (x[1] - w[1] + (A[1] - x[1]) * h[g].forearm) * h[g].arm;
    });
  }
  return { weights: y, frame: v, apply: m };
}
const bt = [
  { id: "angleX", label: "Face angle X", min: -30, max: 30, def: 0, group: "Head and body" },
  { id: "angleY", label: "Face angle Y", min: -30, max: 30, def: 0, group: "Head and body" },
  { id: "angleZ", label: "Face roll", min: -30, max: 30, def: 0, group: "Head and body" },
  { id: "bodyAngleX", label: "Body angle X", min: -10, max: 10, def: 0, group: "Head and body" },
  { id: "bodyAngleZ", label: "Body roll", min: -10, max: 10, def: 0, group: "Head and body" },
  { id: "breath", label: "Breath", min: 0, max: 1, def: 0, group: "Head and body" },
  { id: "eyeLOpen", label: "Left eye open", min: 0, max: 1.25, def: 1, group: "Eyes and brows" },
  { id: "eyeROpen", label: "Right eye open", min: 0, max: 1.25, def: 1, group: "Eyes and brows" },
  { id: "eyeSmile", label: "Eye smile", min: 0, max: 1, def: 0, group: "Eyes and brows" },
  { id: "gazeX", label: "Gaze X", min: -1, max: 1, def: 0, group: "Eyes and brows" },
  { id: "gazeY", label: "Gaze Y", min: -1, max: 1, def: 0, group: "Eyes and brows" },
  { id: "browY", label: "Brow Y", min: -1, max: 1, def: 0, group: "Eyes and brows" },
  { id: "browAngle", label: "Brow angle", min: -1, max: 1, def: 0, group: "Eyes and brows" },
  { id: "mouthOpen", label: "Mouth open", min: 0, max: 1, def: 0, group: "Mouth and cheeks" },
  { id: "mouthForm", label: "Mouth form (i to o)", min: -1, max: 1, def: 0, group: "Mouth and cheeks" },
  { id: "blush", label: "Blush", min: 0, max: 1, def: 0, group: "Mouth and cheeks" },
  { id: "armAngle", label: "Arm angle", min: -10, max: 10, def: 0, group: "Hand" },
  { id: "handAngle", label: "Wrist angle", min: -10, max: 10, def: 0, group: "Hand" },
  { id: "fingerTap", label: "Finger tap", min: 0, max: 1, def: 0, group: "Hand" },
  { id: "weightShift", label: "Weight shift", min: -1, max: 1, def: 0, group: "Legs" },
  ...["L", "R"].flatMap((e) => [
    { id: `armSwing${e}`, label: `Arm swing ${e}`, min: -1, max: 1, def: 0, group: "Arms" },
    { id: `elbowBend${e}`, label: `Elbow bend ${e}`, min: 0, max: 1, def: 0, group: "Arms" }
  ])
];
function tr(e) {
  const t = { w: e.image.width, h: e.image.height }, n = (M, S, O) => O ? Math.exp(-(((M - O.cx) / O.rx) ** 2 + ((S - O.cy) / O.ry) ** 2)) : 0, r = 24, o = e.eyes;
  function s(M, S) {
    const O = Math.min(1, Math.max(0, S)) * (r - 1), _ = Math.min(Math.floor(O), r - 2), j = O - _;
    return M[_] + (M[_ + 1] - M[_]) * j;
  }
  function i(M, S, O, _) {
    S = Math.min(1, Math.max(0, S));
    const j = s(M.top, S), H = s(M.bot, S), F = 1 - O, z = 4 * S * (1 - S), W = s(M.bot, 0.5) - s(M.top, 0.5), K = M.top[0] + (M.top[r - 1] - M.top[0]) * S - 0.3 * W * z, ne = Math.max(j, H + 1 + (K - H - 1) * _);
    return [(ne - j) * Math.max(F, -0.07), F > 0 ? (ne - H) * F * _ : 0];
  }
  const u = [[-2, 1], [-1, 2], [0, 3], [1, 2], [2, 1]], y = 5;
  function v(M, S, O, _) {
    let j = 0, H = 0;
    for (const [K, ne] of u) {
      const [ae, E] = i(M, (S + K * y - M.x0) / (M.x1 - M.x0), O, _);
      j += ae * ne / 9, H += E * ne / 9;
    }
    const F = Math.min(1, Math.max(0, (S - M.x0) / (M.x1 - M.x0))), z = s(M.top, F), W = s(M.bot, F);
    return { top: z, bot: W, b: 1 - O, lid: z + j, bc: W + H };
  }
  function m(M, S, O, _, j, H) {
    const F = v(M, O, j, H);
    return S === "lash" ? F.lid - (F.top - _) * (1 - 0.3 * Math.min(1, Math.max(0, F.b))) : S === "low" ? _ + (F.bc - F.bot) : S === "crease" ? _ + (F.lid - F.top) * 0.22 : _;
  }
  function l(M, S, O) {
    const _ = Math.min(1, Math.max(0, 1 - S));
    return M === "low" ? 1 - Math.min(1, _ * O * 1.2) : M === "crease" ? 1 - 0.45 * _ : 1;
  }
  const c = e.mouth, f = e.cheeks, h = e.head, p = e.body, d = Qn(e.legs, p, h), w = er(e.arms, p, e.legs), a = (M, S, O) => {
    const _ = Math.min(1, Math.max(0, (O - M) / (S - M)));
    return _ * _ * (3 - 2 * _);
  };
  function g(M, S) {
    return 1 - a(...h.weightBand, S);
  }
  function x(M, S) {
    return 1 - a(...h.turnBand, S);
  }
  const b = e.strands ?? [];
  function A(M, S, O) {
    let _ = 1 / 0, j = 0;
    const H = O.length - 1;
    for (let F = 0; F < H; F++) {
      const [z, W] = O[F], [K, ne] = O[F + 1], ae = K - z, E = ne - W, T = Math.min(1, Math.max(0, ((M - z) * ae + (S - W) * E) / (ae * ae + E * E))), J = Math.hypot(M - z - ae * T, S - W - E * T);
      J < _ && (_ = J, j = (F + T) / H);
    }
    return [_, j];
  }
  function k(M, S, O) {
    if (O < 0.02) return [];
    const _ = [];
    let j = 0;
    b.forEach((F, z) => {
      const [W, K] = A(M, S, F.nodes), ne = Math.exp(-((W / F.sigma) ** 2));
      ne < 0.02 || (_.push([z, ne, K]), j += ne);
    });
    const H = Math.max(1, j);
    return _.map(([F, z, W]) => [F, O * z / H * a(0.04, 0.55, W), W]);
  }
  function N(M, S, O = 1) {
    return {
      head: g(M, S),
      turn: x(M, S),
      strands: k(M, S, O),
      bunL: n(M, S, e.buns?.bunL),
      bunR: n(M, S, e.buns?.bunR),
      brow: n(M, S, e.face.brow) * (1 - a(...e.face.brow.band, S)),
      // chin below the mouth line drops a little when the mouth opens
      jaw: n(M, S, e.face.jaw) * a(...e.face.jaw.band, S),
      // per-feature depth for head turns (nose sticks out most, ears sit at the back)
      nose: n(M, S, e.face.nose),
      mouth: n(M, S, e.face.mouth),
      eyeA: n(M, S, e.face.eyeA),
      eyeB: n(M, S, e.face.eyeB),
      earR: n(M, S, e.face.earR),
      earL: n(M, S, e.face.earL),
      chest: n(M, S, p.chest),
      breath: 1 - a(...p.breathBand, S),
      shoulder: p.shoulders.reduce((_, j) => _ + n(M, S, j), 0),
      ...d && { legs: d.weights(M, S) },
      ...w && { arms: w.weights(M, S) }
    };
  }
  function $(M, S, O, _) {
    const j = (M - h.cx) / h.rx, H = (S - h.cy) / h.ry, F = 1 - j * j - H * H;
    if (F <= 0) return [0, 0];
    const z = a(0, 0.84, F);
    return [O * h.shiftX * z, -_ * h.shiftY * z];
  }
  function Y(M, S, O, _) {
    const j = Math.cos(_), H = Math.sin(_), F = M[0] - S, z = M[1] - O;
    M[0] = S + F * j - z * H, M[1] = O + F * H + z * j;
  }
  function D(M, S, O, _ = S) {
    const j = $(M[0], M[1], O.angleX / 30, O.angleY / 30);
    M[0] += j[0] * _, M[1] += j[1] * _, !(S <= 0) && Y(M, h.pivotX, h.pivotY, -O.angleZ / 30 * h.maxRoll * S);
  }
  function R(M, S, O, _ = 0, j = 1, H = 0, F) {
    d && d.apply(M, M[0], S, F ?? d.weights(M[0], S), O);
    const z = M[0], W = M[1], K = O.breath;
    M[1] -= K * (5 * j + 4 * H), M[0] += (M[0] - p.chest.cx) * 0.012 * K * _;
    const ne = p.hip;
    if (d || (M[0] += O.bodyAngleX / 10 * (ne ? ne.shift * (1 - a(...ne.band, S)) : 7 + 9 * _)), Y(M, p.pivotX, p.pivotY, -O.bodyAngleZ / 10 * p.maxRoll * (1 - a(...p.rollBand, S))), d) {
      const ae = d.pin(S);
      M[0] = z + (M[0] - z) * ae, M[1] = W + (M[1] - W) * ae;
    }
  }
  let L, C;
  function X(M, S, O, _, j, H) {
    const F = H;
    if (F[0] = M, F[1] = S, d && !d.pin(S)) return F;
    const z = j.gain;
    for (const [ne, ae, E] of O.strands) {
      const T = j.strands?.[ne];
      if (!T) continue;
      const J = E * 3, ie = Math.min(2, Math.floor(J)), ce = J - ie;
      F[0] += (T[ie][0] + (T[ie + 1][0] - T[ie][0]) * ce) * ae * z, F[1] += (T[ie][1] + (T[ie + 1][1] - T[ie][1]) * ce) * ae * z;
    }
    if (F[0] += (j.bunL[0] * O.bunL + j.bunR[0] * O.bunR) * z, F[1] += (j.bunL[1] * O.bunL + j.bunR[1] * O.bunR) * z, F[1] -= _.browY * 7 * O.brow, O.brow > 0.01) {
      const ne = _.browAngle * 0.12 * O.brow;
      F[1] += (M - e.face.brow.cx) * Math.sin(ne);
    }
    F[1] += _.mouthOpen * 3.5 * O.jaw;
    const W = _.angleX / 30, K = _.angleY / 30;
    if (F[0] += W * (8 * O.nose + 5 * O.mouth) + (M - e.face.eyeA.cx) * 0.12 * W * O.eyeA - (M - e.face.eyeB.cx) * 0.12 * W * O.eyeB - W * 9 * O.earR + W * 4 * O.earL - W * 10 * (O.bunL + O.bunR), F[1] -= K * (6 * O.nose + 3 * O.mouth), F[1] += (S - e.face.eyeA.cy) * -0.06 * Math.abs(K) * O.eyeA + (S - e.face.eyeB.cy) * -0.06 * Math.abs(K) * O.eyeB, D(F, O.head, _, O.turn), R(F, S, _, O.chest, O.breath, O.shoulder, O.legs), w && O.arms.some((ne) => ne.arm > 0)) {
      const ne = [
        _.angleX,
        _.angleY,
        _.angleZ,
        _.bodyAngleX,
        _.bodyAngleZ,
        _.breath,
        _.armSwingL,
        _.armSwingR,
        _.elbowBendL,
        _.elbowBendR,
        d?.frame(_)
      ];
      (!L || ne.some((ae, E) => ae !== L[E])) && (L = ne, C = w.frame(_, (ae) => {
        const E = [...ae], T = N(...ae, 0);
        return D(E, T.head, _, T.turn), R(E, ae[1], _, T.chest, T.breath, T.shoulder, T.legs), E;
      })), w.apply(F, M, S, O.arms, _, C);
    }
    return F;
  }
  const U = e.hand, P = U?.elbow ?? [0, 0], I = U?.wrist ?? [0, 0], re = U?.knuckle ?? [0, 0], Q = U?.contact ?? [0, 0], q = U?.forearmShare ?? 0;
  function B(M, S) {
    return U ? {
      arm: 1 - a(...U.armBand, S),
      wrist: 1 - a(...U.wristBand, S),
      hand: 1 - a(...U.handBand, S),
      finger: a(...U.fingerXBand, M) * (1 - a(...U.fingerYBand, S)),
      pinBottom: a(...U.pinBand, S)
    } : { arm: 0, wrist: 0, hand: 0, finger: 0, pinBottom: 0 };
  }
  const G = (M, S, O, _) => {
    const j = M[0] - S[0], H = M[1] - S[1];
    return [S[0] + j * O - H * _, S[1] + j * _ + H * O];
  }, oe = (M) => Math.atan2(M[1], M[0]);
  function Z(M) {
    const S = [...Q];
    D(S, g(...Q), M, x(...Q)), R(S, Q[1], M, 0, 1, 0);
    const O = [...P];
    R(O, P[1], M, 0, 0, 0);
    const j = (oe([S[0] - O[0], S[1] - O[1]]) - oe([Q[0] - P[0], Q[1] - P[1]])) * q, H = Math.cos(j), F = Math.sin(j), z = (E) => {
      const T = G(E, P, H, F);
      return [T[0] + O[0] - P[0], T[1] + O[1] - P[1]];
    }, W = z(I), K = z(Q), ne = oe([S[0] - W[0], S[1] - W[1]]) - oe([K[0] - W[0], K[1] - W[1]]), ae = Math.min(1.03, Math.max(0.97, Math.hypot(S[0] - W[0], S[1] - W[1]) / Math.hypot(K[0] - W[0], K[1] - W[1])));
    return { tr: z, w: W, b: ne, k: ae };
  }
  function te(M, S, O, _, j, H) {
    let F = [M, S];
    F = G(F, re, Math.cos(_.fingerTap * 0.07 * O.finger), Math.sin(_.fingerTap * 0.07 * O.finger));
    const z = -_.handAngle / 10 * 0.045 * O.wrist, W = -_.armAngle / 10 * 0.015 * O.arm;
    F = G(F, I, Math.cos(z), Math.sin(z)), F = G(F, P, Math.cos(W), Math.sin(W)), F = j.tr(F);
    const K = j.b * O.hand, ne = 1 + (j.k - 1) * O.hand;
    return F = G(F, j.w, Math.cos(K) * ne, Math.sin(K) * ne), F[1] += (S - F[1]) * O.pinBottom, H[0] = F[0], H[1] = F[1], H;
  }
  const se = e.accessories ?? [];
  function V(M, S, O, _) {
    const j = N(M.pivot[0], M.pivot[1]);
    return X(M.pivot[0], M.pivot[1], j, S, O, _);
  }
  return { legs: d, stepBody: (M, S) => d?.step(M, S), IMG: t, EYES: o, MOUTH: c, CHEEKS: f, STRANDS: b, TASSELS: se, headWeight: g, turnWeight: x, baseWeights: N, deformBase: X, applyHead: D, applyBody: R, handWeights: B, handFrame: Z, deformHand: te, eyePartY: m, eyePartAlpha: l, tasselAnchor: V };
}
function nr(e, t, n, r = !1) {
  const o = r ? Math.max(t, n) * 2 : 1, s = new Float32Array(e.length), i = Math.SQRT2;
  for (let u = 0; u < n; u++) for (let y = 0; y < t; y++) {
    const v = u * t + y;
    e[v] <= 3 || (s[v] = Math.min(
      y ? s[v - 1] + 1 : o,
      u ? s[v - t] + 1 : o,
      y && u ? s[v - t - 1] + i : o,
      u && y + 1 < t ? s[v - t + 1] + i : o
    ));
  }
  for (let u = n - 1; u >= 0; u--) for (let y = t - 1; y >= 0; y--) {
    const v = u * t + y;
    !e[v] || e[v] <= 3 || (s[v] = Math.min(
      s[v],
      y + 1 < t ? s[v + 1] + 1 : o,
      u + 1 < n ? s[v + t] + 1 : o,
      y && u + 1 < n ? s[v + t - 1] + i : o,
      y + 1 < t && u + 1 < n ? s[v + t + 1] + i : o
    ));
  }
  return s;
}
function _t(e, t, n) {
  return Math.exp(-(((e - n.cx) / n.rx) ** 2 + ((t - n.cy) / n.ry) ** 2));
}
function rr(e, t, n) {
  const r = ((e - n.head.cx) / n.head.rx) ** 2 + ((t - n.head.cy) / n.head.ry) ** 2;
  let o = n.head.rx * 0.8 * Math.sqrt(Math.max(0, 1 - r)) + n.body.chest.rx * 0.23 * _t(e, t, n.body.chest);
  o += n.face.nose.rx * 0.2 * _t(e, t, n.face.nose);
  for (const [s, i] of n.cheeks) o += n.head.rx * 0.012 * _t(e, t, { cx: s, cy: i, rx: n.head.rx * 0.3, ry: n.head.ry * 0.16 });
  return o;
}
function Et(e, t, n, r) {
  const o = new Float32Array(e.length), s = new Float32Array(e.length), i = (u, y, v, m, l, c) => {
    for (let f = 0; f < m; f++) {
      const h = f * c;
      let p = 0, d = 0;
      for (let w = 0; w < Math.min(r, v - 1) + 1; w++)
        p += u[h + w * l], d++;
      for (let w = 0; w < v; w++) {
        y[h + w * l] = p / d;
        const a = w + r + 1, g = w - r;
        a < v && (p += u[h + a * l], d++), g >= 0 && (p -= u[h + g * l], d--);
      }
    }
  };
  return i(e, o, t, n, 1, t), i(o, s, n, t, t, 1), s;
}
function or(e, t, n, r) {
  const o = Et(e, n, r, 1), s = Et(e, n, r, 6), i = new Float32Array(e.length);
  for (let v = 0; v < i.length; v++) i[v] = t[v] > 128 ? o[v] - s[v] : 0;
  const u = new Float32Array(e.length * 2), y = (v, m) => i[Math.max(0, Math.min(r - 1, m)) * n + Math.max(0, Math.min(n - 1, v))];
  for (let v = 0; v < r; v++) for (let m = 0; m < n; m++) {
    const l = v * n + m;
    t[l] <= 128 || (u[2 * l] = Math.max(-1, Math.min(1, -(y(m + 1, v) - y(m - 1, v)) * 4)), u[2 * l + 1] = Math.max(-1, Math.min(1, -(y(m, v + 1) - y(m, v - 1)) * 4)));
  }
  return u;
}
function sr(e, t, n, r, o, s = !0, i) {
  const u = !!o && r[0] === 0 && r[1] === 0 && r[2] === o.image.width && r[3] === o.image.height, y = nr(e, t, n, u), v = new Float32Array(e.length), m = r[2] / t, l = r[3] / n, c = Math.min(m, l), f = Math.min(r[2], r[3]) * 0.08;
  for (let a = 0; a < n; a++) for (let g = 0; g < t; g++) {
    const x = a * t + g;
    v[x] = (s ? Math.sqrt(y[x] * c * f) * 0.55 : 0) + (o ? rr(r[0] + (g + 0.5) * m, r[1] + (a + 0.5) * l, o) : 0);
  }
  const h = Math.max(1, Math.round(Math.min(t, n) * 0.02));
  v.set(Et(Et(v, t, n, h), t, n, h));
  const p = i ? or(i, e, t, n) : null, d = new Uint8Array(t * n * 4), w = (a, g) => v[Math.max(0, Math.min(n - 1, g)) * t + Math.max(0, Math.min(t - 1, a))];
  for (let a = 0; a < n; a++) for (let g = 0; g < t; g++) {
    const x = -(w(g + 2, a) - w(g - 2, a)) / (4 * m), b = -(w(g, a + 2) - w(g, a - 2)) / (4 * l), A = Math.hypot(x, b, 1), k = (a * t + g) * 4, N = a * t + g;
    d[k] = Math.round((x / A * 0.5 + 0.5) * 255), d[k + 1] = Math.round((b / A * 0.5 + 0.5) * 255), d[k + 2] = Math.round(((p?.[2 * N] ?? 0) * 0.5 + 0.5) * 255), d[k + 3] = Math.round(((p?.[2 * N + 1] ?? 0) * 0.5 + 0.5) * 255);
  }
  return d;
}
const un = /* @__PURE__ */ new WeakMap();
function ar(e, t, n, r) {
  const o = JSON.stringify([t, n.head, n.body.chest, n.face.nose, n.cheeks, r]), s = un.get(e);
  if (s?.key === o) return { ...s, computed: !1, ms: 0 };
  const i = performance.now(), u = Math.min(1, 512 / Math.max(e.width, e.height)), y = Math.max(1, Math.round(e.width * u)), v = Math.max(1, Math.round(e.height * u)), m = document.createElement("canvas");
  m.width = y, m.height = v;
  const l = m.getContext("2d", { willReadFrequently: !0 });
  l.drawImage(e, 0, 0, y, v);
  const c = l.getImageData(0, 0, y, v).data, f = new Uint8Array(y * v), h = new Float32Array(y * v);
  for (let d = 0; d < f.length; d++)
    f[d] = c[4 * d + 3], h[d] = (0.2126 * c[4 * d] + 0.7152 * c[4 * d + 1] + 0.0722 * c[4 * d + 2]) / 255;
  const p = { key: o, data: sr(f, y, v, t, n, r, r ? h : void 0), width: y, height: v };
  return un.set(e, p), { ...p, computed: !0, ms: performance.now() - i };
}
const tt = Object.freeze({
  enabled: !1,
  x: 0.2,
  y: 0.2,
  z: 0.45,
  color: 16777215,
  strength: 0.8,
  intensity: 0.8,
  ambient: 0.4,
  mode: "soft",
  shadow: !1,
  reach: 1.2,
  ambientColor: 15659256,
  softness: 0.45,
  specular: 0.12,
  rim: 0.3,
  detail: 0.4
}), fn = {
  x: [0, 1],
  y: [0, 1],
  z: [0.1, 2],
  color: [0, 16777215],
  strength: [0, 1],
  intensity: [0, 2],
  ambient: [0, 1],
  reach: [0.2, 3],
  ambientColor: [0, 16777215],
  softness: [0, 1],
  specular: [0, 1],
  rim: [0, 1],
  detail: [0, 1]
}, ir = /* @__PURE__ */ new Set(["color", "ambientColor"]);
function lr(e) {
  if (!e || typeof e != "object" || Array.isArray(e)) return null;
  const t = e;
  if (Object.keys(t).length !== Object.keys(tt).length || Object.keys(t).some((r) => !(r in tt)) || ![!0, !1].includes(t.enabled) || ![!0, !1].includes(t.shadow) || !["soft", "cel"].includes(t.mode)) return null;
  const n = { ...tt, enabled: t.enabled, shadow: t.shadow, mode: t.mode };
  for (const r of Object.keys(fn)) {
    const o = t[r], [s, i] = fn[r];
    if (typeof o != "number" || !Number.isFinite(o) || ir.has(r) && !Number.isInteger(o)) return null;
    n[r] = Math.max(s, Math.min(i, o));
  }
  return n;
}
function Eo(e) {
  return `#${e.toString(16).padStart(6, "0")}`;
}
const wt = -0.1, cr = 0.9, hr = 1, ur = 1.06;
function fr(e, t) {
  return [(0.5 - e) * 0.12, (0.5 - t) * 0.12];
}
function mr(e, t, n, r) {
  const o = e * Math.PI / 180, s = t * Math.PI / 180, i = -n / 30 * r, u = Math.cos(o), y = Math.sin(o), v = Math.cos(s), m = Math.sin(s), l = Math.cos(i), c = Math.sin(i);
  return [
    l * u,
    c * u,
    -y,
    l * y * m - c * v,
    c * y * m + l * v,
    u * m,
    l * y * v + c * m,
    c * y * v - l * m,
    u * v
  ];
}
class pr {
  constructor(t, n) {
    this.gl = t, this.program = n(t, `#version 300 es
      out vec2 vUv;
      void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0, 1); }`, `#version 300 es
      precision highp float; in vec2 vUv; out vec4 o;
      uniform sampler2D uTex; uniform vec2 uStep; uniform vec2 uShift; uniform int uPass;
      float alphaAt(vec2 p) { if (any(lessThan(p, vec2(0))) || any(greaterThan(p, vec2(1)))) return 0.0; return texture(uTex, p).a; }
      void main() {
        if (uPass == 2) { o = texture(uTex, vUv); return; }
        vec2 p = vUv - uShift;
        float a = alphaAt(p) * 0.227027;
        a += (alphaAt(p + uStep * 1.384615) + alphaAt(p - uStep * 1.384615)) * 0.316216;
        a += (alphaAt(p + uStep * 3.230769) + alphaAt(p - uStep * 3.230769)) * 0.070270;
        o = uPass == 0 ? vec4(0, 0, 0, a) : vec4(vec3(0.035, 0.045, 0.065) * a * 0.28, a * 0.28);
      }`), this.vao = t.createVertexArray(), this.targets = [];
  }
  target(t, n) {
    const r = this.gl, o = r.createTexture(), s = r.createFramebuffer();
    if (r.bindTexture(r.TEXTURE_2D, o), r.texImage2D(r.TEXTURE_2D, 0, r.RGBA, t, n, 0, r.RGBA, r.UNSIGNED_BYTE, null), r.texParameteri(r.TEXTURE_2D, r.TEXTURE_MIN_FILTER, r.LINEAR), r.texParameteri(r.TEXTURE_2D, r.TEXTURE_MAG_FILTER, r.LINEAR), r.texParameteri(r.TEXTURE_2D, r.TEXTURE_WRAP_S, r.CLAMP_TO_EDGE), r.texParameteri(r.TEXTURE_2D, r.TEXTURE_WRAP_T, r.CLAMP_TO_EDGE), r.bindFramebuffer(r.FRAMEBUFFER, s), r.framebufferTexture2D(r.FRAMEBUFFER, r.COLOR_ATTACHMENT0, r.TEXTURE_2D, o, 0), r.checkFramebufferStatus(r.FRAMEBUFFER) !== r.FRAMEBUFFER_COMPLETE) throw new Error("Shadow framebuffer unavailable");
    return { texture: o, framebuffer: s };
  }
  begin(t, n) {
    const r = this.gl;
    (this.width !== t || this.height !== n) && (this.clearTargets(), this.width = t, this.height = n, this.targets = [this.target(t, n), this.target(Math.ceil(t / 2), Math.ceil(n / 2))]), r.bindFramebuffer(r.FRAMEBUFFER, this.targets[0].framebuffer), r.viewport(0, 0, t, n), r.clearColor(0, 0, 0, 0), r.clear(r.COLOR_BUFFER_BIT);
  }
  composite(t) {
    const n = this.gl, { prog: r, u: o } = this.program, s = this.width, i = this.height;
    n.useProgram(r), n.bindVertexArray(this.vao), n.activeTexture(n.TEXTURE0), n.uniform1i(o.uTex, 0), n.disable(n.BLEND), n.bindFramebuffer(n.FRAMEBUFFER, this.targets[1].framebuffer), n.viewport(0, 0, Math.ceil(s / 2), Math.ceil(i / 2)), n.bindTexture(n.TEXTURE_2D, this.targets[0].texture), n.uniform1i(o.uPass, 0), n.uniform2f(o.uShift, 0, 0), n.uniform2f(o.uStep, 3 / s, 0), n.drawArrays(n.TRIANGLES, 0, 3), n.bindFramebuffer(n.FRAMEBUFFER, null), n.viewport(0, 0, s, i), n.clearColor(0, 0, 0, 0), n.clear(n.COLOR_BUFFER_BIT), n.enable(n.BLEND), n.bindTexture(n.TEXTURE_2D, this.targets[1].texture);
    const u = fr(t.x, t.y);
    n.uniform1i(o.uPass, 1), n.uniform2f(o.uShift, u[0], -u[1]), n.uniform2f(o.uStep, 0, 3 / i), n.drawArrays(n.TRIANGLES, 0, 3), n.bindTexture(n.TEXTURE_2D, this.targets[0].texture), n.uniform1i(o.uPass, 2), n.drawArrays(n.TRIANGLES, 0, 3), n.bindVertexArray(null);
  }
  clearTargets() {
    for (const t of this.targets)
      this.gl.deleteTexture(t.texture), this.gl.deleteFramebuffer(t.framebuffer);
    this.targets = [];
  }
  destroy() {
    this.clearTargets(), this.gl.deleteProgram(this.program.prog), this.gl.deleteVertexArray(this.vao);
  }
}
function dr(e, t) {
  const { IMG: n, EYES: r, MOUTH: o, CHEEKS: s } = e, i = `#version 300 es
  in vec2 aPos; in vec2 aUv;
  uniform vec2 uScale; uniform vec2 uOffset;
  out vec2 vUv;
  void main() { vUv = aUv; gl_Position = vec4(aPos * uScale + uOffset, 0.0, 1.0); }`, u = `#version 300 es
  precision highp float;
  in vec2 vUv; out vec4 outColor;
  uniform sampler2D uTex;
  uniform vec4 uRect;        // layer rect in source px
  uniform int uFace;
  uniform float uAlpha;
  uniform vec4 uEyeBox[2];   // x0, x1, -, -
  uniform float uEyeTop[48]; // 2 eyes x EYE_N samples
  uniform float uEyeBot[48];
  uniform vec4 uEyeState[2]; // open, smile, ballX(px), ballY(px)
  uniform vec4 uMouth;       // cx, cy, angle, halfLen
  uniform vec4 uMouthState;  // open, form, bow, -
  uniform vec4 uCheeks;      // x0, y0, x1, y1
  uniform float uCheek;

  const int EYE_N = 24;
  float crv(int e, bool top, float u) {
    float f = clamp(u, 0.0, 1.0) * float(EYE_N - 1);
    int i = min(int(floor(f)), EYE_N - 2);
    float t = f - float(i);
    int k = e * EYE_N + i;
    return top ? mix(uEyeTop[k], uEyeTop[k + 1], t) : mix(uEyeBot[k], uEyeBot[k + 1], t);
  }

  // Upper lid line and lower lid line of eye e at column u, for the current open/smile state.
  // Must match eyeLids() in rig.js, which moves the lash meshes to the same lines.
  // Must match eyeLidsRaw() / eyeLids() in rig.js.
  vec2 eyeLidsRaw(int e, float u) {
    u = clamp(u, 0.0, 1.0);
    vec4 st = uEyeState[e];
    float top = crv(e, true, u), bot = crv(e, false, u);
    float b = 1.0 - st.x, smile = st.y, hump = 4.0 * u * (1.0 - u);
    float H = crv(e, false, 0.5) - crv(e, true, 0.5);
    float arc = mix(uEyeTop[e * EYE_N], uEyeTop[e * EYE_N + EYE_N - 1], u) - 0.3 * H * hump;
    float closed = max(top, bot + 1.0 + (arc - bot - 1.0) * smile);
    return vec2((closed - top) * max(b, -0.07), b > 0.0 ? (closed - bot) * b * smile : 0.0);
  }

  vec2 eyeLids(int e, float u, float top, float bot) {
    vec4 box = uEyeBox[e];
    float du = 5.0 / (box.y - box.x);
    vec2 raw = eyeLidsRaw(e, u);
    vec2 d = (eyeLidsRaw(e, u - 2.0 * du) + 2.0 * eyeLidsRaw(e, u - du) + 3.0 * raw
            + 2.0 * eyeLidsRaw(e, u + du) + eyeLidsRaw(e, u + 2.0 * du)) / 9.0;
    // for hiding the ball take whichever closes more: the smoothed lash can sit a little
    // above the raw lid near the corners, and the gap must show lid skin, not eye white
    return vec2(top + max(d.x, raw.x), bot + min(d.y, raw.y));
  }

  vec4 texAt(vec2 p) { return texture(uTex, (p - uRect.xy) / uRect.zw); }

  // Half-eye sprites share the open eye's rig curves. Use the middle of that
  // opening for gaze, tapering travel near the painted lids and corners.
  vec2 halfEyeUv(int e, vec2 p) {
    vec2 gaze = uEyeState[e].zw;
    vec2 box = uEyeBox[e].xy;
    float span = box.y - box.x;
    float u = (p.x - box.x) / span;
    if (all(equal(gaze, vec2(0.0))) || u <= 0.0 || u >= 1.0) return vUv;
    float top = crv(e, true, u), bottom = crv(e, false, u);
    float height = bottom - top;
    if (height < 2.0) return vUv;
    float v = (p.y - top) / height;
    float w = smoothstep(0.18, 0.34, v) * (1.0 - smoothstep(0.70, 0.85, v))
            * smoothstep(0.0, 0.23, min(u, 1.0 - u));
    if (w == 0.0) return vUv;
    float x = p.x - clamp(gaze.x * 0.8, -0.08 * span, 0.08 * span) * w;
    float sourceU = (x - box.x) / span;
    float dy = clamp(gaze.y / height, -0.05, 0.05) * w;
    float y = mix(crv(e, true, sourceU), crv(e, false, sourceU), v - dy);
    return (vec2(x, y) - uRect.xy) / uRect.zw;
  }

  // Eye white + iris layer: shown only between the lids (the lids cover it, it never squashes);
  // the iris slides inside the opening for the gaze.
  vec4 eyeBall(int e, vec2 p) {
    vec4 box = uEyeBox[e]; vec4 st = uEyeState[e];
    float u = clamp((p.x - box.x) / (box.y - box.x), 0.0, 1.0);
    float top = crv(e, true, u), bot = crv(e, false, u);
    vec2 lids = eyeLids(e, u, top, bot);
    float v = clamp((p.y - top) / max(bot - top, 1.0), 0.0, 1.0);
    float w = sqrt(4.0 * u * (1.0 - u)) * sqrt(4.0 * v * (1.0 - v));
    vec4 c = texAt(p - vec2(st.z, st.w) * w);
      // the lash covers ~2px of the ball's upper edge, so the cut can sit under it (no seam)
    return c * smoothstep(lids.x - 1.0, lids.x + 0.5, p.y) * (1.0 - smoothstep(lids.y - 0.9, lids.y + 0.6, p.y));
  }

  vec4 mouth(vec2 p, vec4 base) {
    float open = uMouthState.x;
    if (open < 0.01) return base;
    vec2 d = vec2(cos(uMouth.z), sin(uMouth.z)), n = vec2(-d.y, d.x);
    vec2 r = p - uMouth.xy;
    float s = dot(r, d) / uMouth.w, t = dot(r, n);
    float form = uMouthState.y;                       // -1 wide "i" .. +1 round "o"
    float wf = mix(0.78, 0.46, clamp(form * 0.5 + 0.5, 0.0, 1.0));
    float k = 1.0 - (s / wf) * (s / wf);
    if (k <= 0.0) return base;
    float line = uMouthState.z * (1.0 - s * s);
    float hk = pow(k, mix(0.55, 0.85, clamp(form, 0.0, 1.0)));
    float H = mix(20.0, 26.0, clamp(form, 0.0, 1.0));
    float up = line - 0.6 - open * 2.5 * hk;
    float lo = line + open * H * hk;
    float cov = smoothstep(-0.7, 0.7, t - up) * smoothstep(-0.7, 0.7, lo - t);
    if (cov <= 0.0) return base;
    float tv = clamp((t - up) / max(lo - up, 1.0), 0.0, 1.0);
    vec3 col = mix(vec3(0.24, 0.05, 0.08), vec3(0.48, 0.15, 0.19), tv);
    float tongue = smoothstep(0.5, 0.78, tv) * (1.0 - smoothstep(0.45, 0.8, abs(s) / wf));
    col = mix(col, vec3(0.86, 0.44, 0.47), tongue * 0.9);
    float teeth = (1.0 - smoothstep(0.12, 0.22, tv)) * smoothstep(0.25, 0.45, open) * (1.0 - smoothstep(0.55, 0.85, abs(s) / wf));
    col = mix(col, vec3(0.99, 0.96, 0.94), teeth);
    float rim = 1.0 - smoothstep(0.6, 1.8, lo - t);
    col = mix(col, vec3(0.36, 0.09, 0.11), rim * 0.85);
    return vec4(mix(base.rgb, col, cov), 1.0);
  }

  void main() {
    vec2 p = uRect.xy + vUv * uRect.zw;
    vec2 materialUv = vUv;
    vec4 c;
    if (uFace == 1) {
      c = mouth(p, texAt(p));
      float blush = exp(-dot((p - uCheeks.xy) / vec2(48.0, 22.0), (p - uCheeks.xy) / vec2(48.0, 22.0)))
                  + exp(-dot((p - uCheeks.zw) / vec2(40.0, 20.0), (p - uCheeks.zw) / vec2(40.0, 20.0)));
      c.rgb = mix(c.rgb, c.rgb * vec3(1.0, 0.62, 0.64) , clamp(blush * uCheek * 0.55, 0.0, 1.0) * c.a);
    } else if (uFace >= 4) {
      materialUv = halfEyeUv(uFace - 4, p);
      c = texture(uTex, materialUv);
    } else if (uFace >= 2) {
      c = eyeBall(uFace - 2, p);
    } else {
      c = texAt(p);
    }
    outColor = c * uAlpha;
  }`, y = i.replace("out vec2 vUv;", "in float aHeadWeight; out float vHeadWeight; out vec2 vScreen; out vec2 vUv;").replace("vUv = aUv;", "vHeadWeight = aHeadWeight; vScreen = vec2((aPos.x * uScale.x + uOffset.x + 1.0) * 0.5, (1.0 - aPos.y * uScale.y - uOffset.y) * 0.5); vUv = aUv;"), v = u.replace("uniform sampler2D uTex;", `uniform sampler2D uTex;
    uniform sampler2D uNormal; in float vHeadWeight; in vec2 vScreen;
    uniform mat3 uHeadRotation; uniform vec3 uLight; uniform vec3 uLightColor; uniform vec3 uAmbientColor;
    uniform vec4 uLighting; uniform vec4 uSurface; uniform float uAspect; uniform int uCel;`).replace("outColor = c * uAlpha;", `
      // RG hold the smooth surface normal, BA the painting's relief (see lighting/normals.ts).
      vec4 encoded = texture(uNormal, materialUv);
      vec2 base = encoded.rg * 2.0 - 1.0;
      vec3 n = vec3(base, sqrt(max(0.0, 1.0 - dot(base, base))));
      n = normalize(n + vec3((encoded.ba * 2.0 - 1.0) * uSurface.w * ${cr.toFixed(3)}, 0.0));
      n = normalize(mix(n, uHeadRotation * n, vHeadWeight));
      vec2 toLight = (uLight.xy - vScreen) * vec2(uAspect, 1.0);
      vec3 light = normalize(vec3(toLight, uLight.z));
      float ndl = dot(n, light);
      float diffuse;
      if (uCel == 1) {
        float w = 0.01 + uSurface.x * 0.08;
        diffuse = 0.2 + 0.45 * smoothstep(${wt.toFixed(3)} - w, ${wt.toFixed(3)} + w, ndl) + 0.35 * smoothstep(0.55 - w, 0.55 + w, ndl);
      } else {
        float s = 0.05 + uSurface.x * 0.5;
        diffuse = smoothstep(${wt.toFixed(3)} - s, ${wt.toFixed(3)} + s, ndl) * (0.35 + 0.65 * max(0.0, ndl));
      }
      float reach = dot(toLight, toLight) / (uLighting.w * uLighting.w);
      float attenuation = 1.0 / (1.0 + reach);
      vec3 radiance = uLightColor * uLighting.y * attenuation;
      // A light close to the surface may brighten a little, but must not bleach painted colours.
      vec3 irradiance = min(uAmbientColor * uLighting.z + radiance * diffuse, vec3(${ur.toFixed(3)}));
      // Painted shadows are deeper versions of the base colour, not grey: multiply by the colour
      // itself as the surface turns away from the light.
      vec3 albedo = c.rgb / max(c.a, 1e-4);
      float dark = 1.0 - clamp(dot(irradiance, vec3(0.3333)), 0.0, 1.0);
      vec3 shaded = c.rgb * mix(vec3(1.0), albedo, dark * ${hr.toFixed(3)}) * irradiance;
      float specular = pow(max(dot(n, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0), 60.0) * uSurface.y;
      if (uCel == 1) specular = smoothstep(0.3, 0.35, specular) * uSurface.y;
      vec2 side = length(n.xy) > 0.001 ? normalize(n.xy) : vec2(0.0);
      float rim = pow(1.0 - max(n.z, 0.0), 4.0) * smoothstep(-0.2, 0.7, dot(side, normalize(toLight + vec2(1e-4)))) * uSurface.z;
      shaded += radiance * (specular * max(0.0, ndl) + rim) * c.a;
      // Strength blends between the original painting and the relit result; alpha is unchanged.
      c.rgb = clamp(mix(c.rgb, shaded, uLighting.x), vec3(0.0), vec3(c.a));
      outColor = c * uAlpha;`), m = `#version 300 es
  in vec2 aPos; uniform vec2 uScale; uniform vec2 uOffset;
  void main() { gl_Position = vec4(aPos * uScale + uOffset, 0.0, 1.0); gl_PointSize = 7.0; }`, l = `#version 300 es
  precision mediump float; uniform vec4 uColor; out vec4 o; void main() { o = uColor; }`;
  function c(d, w, a) {
    const g = d.createProgram();
    for (const [A, k] of [[d.VERTEX_SHADER, w], [d.FRAGMENT_SHADER, a]]) {
      const N = d.createShader(A);
      if (d.shaderSource(N, k), d.compileShader(N), !d.getShaderParameter(N, d.COMPILE_STATUS)) throw new Error(d.getShaderInfoLog(N));
      d.attachShader(g, N), d.deleteShader(N);
    }
    if (d.bindAttribLocation(g, 0, "aPos"), d.bindAttribLocation(g, 1, "aUv"), d.bindAttribLocation(g, 2, "aHeadWeight"), d.linkProgram(g), !d.getProgramParameter(g, d.LINK_STATUS)) throw new Error(d.getProgramInfoLog(g));
    const x = {}, b = d.getProgramParameter(g, d.ACTIVE_UNIFORMS);
    for (let A = 0; A < b; A++) {
      const k = d.getActiveUniform(g, A).name.replace("[0]", "");
      x[k] = d.getUniformLocation(g, k);
    }
    return { prog: g, u: x };
  }
  function f(d, w, a, g) {
    const x = [d];
    let b = d;
    for (; b < d + w - 0.5; ) {
      const A = g && b >= g.from && b < g.to ? g.cell : a;
      b = Math.min(d + w, b + A), x.push(b);
    }
    return x;
  }
  function h(d, w, a, g, x = null) {
    const [b, A, k, N] = d, $ = f(b, k, w, x && { from: x.x0, to: x.x1, cell: x.cell }), Y = f(A, N, w, x && { from: x.y0, to: x.y1, cell: x.cell }), D = $.length - 1, R = Y.length - 1, L = (D + 1) * (R + 1), C = new Float32Array(L * 2), X = new Float32Array(L * 2);
    for (let Q = 0; Q <= R; Q++) for (let q = 0; q <= D; q++) {
      const B = Q * (D + 1) + q;
      C[B * 2] = $[q], C[B * 2 + 1] = Y[Q], X[B * 2] = ($[q] - b) / k, X[B * 2 + 1] = (Y[Q] - A) / N;
    }
    const U = [], P = [], I = a.length / g, re = g === 1 ? 0 : 1;
    for (let Q = 0; Q < R; Q++) for (let q = 0; q < D; q++) {
      const B = Math.floor($[q] - b) * re - 2, G = Math.ceil($[q + 1] - b) * re + 2, oe = Math.floor(Y[Q] - A) * re - 2, Z = Math.ceil(Y[Q + 1] - A) * re + 2;
      let te = !1;
      for (let O = Math.max(0, oe); O < Math.min(I, Z) && !te; O += 1)
        for (let _ = Math.max(0, B); _ < Math.min(g, G); _ += 1)
          if (a[O * g + _] > 3) {
            te = !0;
            break;
          }
      if (!te) continue;
      const se = Q * (D + 1) + q, V = se + 1, M = se + D + 1, S = M + 1;
      U.push(se, V, M, V, S, M), P.push(se, V, se, M, V, M), q === D - 1 && P.push(V, S), Q === R - 1 && P.push(M, S);
    }
    return { rect: d, cols: D, rows: R, rest: C, uv: X, pos: new Float32Array(C), tris: new Uint32Array(U), lines: new Uint32Array(P) };
  }
  class p {
    // padTop / padSide: margin around the image, as a share of its height / width. A negative
    // padTop pushes the top of the image above the canvas (hides a cut-off top edge).
    constructor(w, { padTop: a = 0, padSide: g = 0, fit: x = "contain" } = {}) {
      this.pad = { top: a, side: g }, this.fit = x;
      const b = w.getContext("webgl2", { premultipliedAlpha: !0, antialias: !0, alpha: !0, preserveDrawingBuffer: !0 });
      if (!b) throw new Error("WebGL2 is not available");
      this.gl = b, this.canvas = w, this.main = c(b, i, u), this.line = c(b, m, l), this.layers = [], this.lighting = tt, this.lightingStats = { normalMs: 0, computedLayers: 0, cachedLayers: 0 }, b.enable(b.BLEND), b.blendFunc(b.ONE, b.ONE_MINUS_SRC_ALPHA);
    }
    texture(w) {
      const a = this.gl, g = a.createTexture();
      return a.bindTexture(a.TEXTURE_2D, g), a.pixelStorei(a.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !0), a.texImage2D(a.TEXTURE_2D, 0, a.RGBA, a.RGBA, a.UNSIGNED_BYTE, w), a.generateMipmap(a.TEXTURE_2D), a.texParameteri(a.TEXTURE_2D, a.TEXTURE_MIN_FILTER, a.LINEAR_MIPMAP_LINEAR), a.texParameteri(a.TEXTURE_2D, a.TEXTURE_MAG_FILTER, a.LINEAR), a.texParameteri(a.TEXTURE_2D, a.TEXTURE_WRAP_S, a.CLAMP_TO_EDGE), a.texParameteri(a.TEXTURE_2D, a.TEXTURE_WRAP_T, a.CLAMP_TO_EDGE), g;
    }
    addLayer(w, a, g, x = {}) {
      const b = this.gl, A = b.createVertexArray();
      b.bindVertexArray(A);
      const k = b.createBuffer();
      b.bindBuffer(b.ARRAY_BUFFER, k), b.bufferData(b.ARRAY_BUFFER, g.pos, b.DYNAMIC_DRAW);
      for (const C of [this.main, this.line]) {
        const X = b.getAttribLocation(C.prog, "aPos");
        b.enableVertexAttribArray(X), b.vertexAttribPointer(X, 2, b.FLOAT, !1, 0, 0);
      }
      const N = b.createBuffer();
      b.bindBuffer(b.ARRAY_BUFFER, N), b.bufferData(b.ARRAY_BUFFER, g.uv, b.STATIC_DRAW);
      const $ = b.getAttribLocation(this.main.prog, "aUv");
      b.enableVertexAttribArray($), b.vertexAttribPointer($, 2, b.FLOAT, !1, 0, 0);
      const Y = b.createBuffer();
      b.bindBuffer(b.ELEMENT_ARRAY_BUFFER, Y), b.bufferData(b.ELEMENT_ARRAY_BUFFER, g.tris, b.STATIC_DRAW), b.bindVertexArray(null);
      const D = b.createBuffer();
      b.bindBuffer(b.ELEMENT_ARRAY_BUFFER, D), b.bufferData(b.ELEMENT_ARRAY_BUFFER, g.lines, b.STATIC_DRAW);
      let R = x.face ? 1 : 0;
      x.eyeBall !== void 0 && (R = 2 + x.eyeBall), x.halfEye !== void 0 && (R = 4 + x.halfEye);
      const L = { name: w, image: a, mesh: g, tex: this.texture(a), vao: A, posBuf: k, uvBuf: N, triBuf: Y, lineBuf: D, visible: !0, faceMode: R, color: x.color || [1, 1, 1, 1] };
      return this.layers.push(L), L;
    }
    destroy() {
      const w = this.gl;
      for (const a of this.layers) {
        w.deleteTexture(a.tex), a.normal && w.deleteTexture(a.normal), a.headBuf && w.deleteBuffer(a.headBuf), w.deleteVertexArray(a.vao);
        for (const g of [a.posBuf, a.uvBuf, a.triBuf, a.lineBuf]) w.deleteBuffer(g);
      }
      w.deleteProgram(this.main.prog), w.deleteProgram(this.line.prog), this.lit && w.deleteProgram(this.lit.prog), this.shadow?.destroy(), this.layers.length = 0;
    }
    setLighting(w) {
      if (this.lighting = lr({ ...tt, ...w }) ?? tt, !this.lighting.enabled) return;
      const a = this.gl;
      this.lit || (this.lit = c(a, y, v));
      for (const g of this.layers) {
        if (g.normal || g.overlay) continue;
        const x = ar(g.image, g.mesh.rect, t, !/^(eye|mouth)/.test(g.name));
        this.lightingStats.normalMs += x.ms, this.lightingStats[x.computed ? "computedLayers" : "cachedLayers"]++, g.normal = a.createTexture(), a.activeTexture(a.TEXTURE0), a.bindTexture(a.TEXTURE_2D, g.normal), a.pixelStorei(a.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !1), a.texImage2D(a.TEXTURE_2D, 0, a.RGBA, x.width, x.height, 0, a.RGBA, a.UNSIGNED_BYTE, x.data), a.generateMipmap(a.TEXTURE_2D), a.texParameteri(a.TEXTURE_2D, a.TEXTURE_MIN_FILTER, a.LINEAR_MIPMAP_LINEAR), a.texParameteri(a.TEXTURE_2D, a.TEXTURE_MAG_FILTER, a.LINEAR), a.texParameteri(a.TEXTURE_2D, a.TEXTURE_WRAP_S, a.CLAMP_TO_EDGE), a.texParameteri(a.TEXTURE_2D, a.TEXTURE_WRAP_T, a.CLAMP_TO_EDGE);
        const b = new Float32Array(g.mesh.rest.length / 2);
        for (let A = 0; A < b.length; A++) b[A] = e.headWeight(g.mesh.rest[A * 2], g.mesh.rest[A * 2 + 1]);
        g.headBuf = a.createBuffer(), a.bindVertexArray(g.vao), a.bindBuffer(a.ARRAY_BUFFER, g.headBuf), a.bufferData(a.ARRAY_BUFFER, b, a.STATIC_DRAW), a.enableVertexAttribArray(2), a.vertexAttribPointer(2, 1, a.FLOAT, !1, 0, 0);
      }
      a.bindVertexArray(null), this.lighting.shadow && !this.shadow && (this.shadow = new pr(a, c));
    }
    resize() {
      const w = this.canvas, a = Math.min(window.devicePixelRatio || 1, 2), g = Math.round(w.clientWidth * a), x = Math.round(w.clientHeight * a);
      (w.width !== g || w.height !== x) && (w.width = g, w.height = x);
      const b = (this.fit === "cover" ? Math.max : Math.min)(g / (n.w * (1 + 2 * this.pad.side)), x / (n.h * (1 + this.pad.top))), A = (g - n.w * b) / 2, k = (x - n.h * b) / (this.fit === "cover" ? 2 : 1);
      this.scale = [2 * b / g, -2 * b / x], this.offset = [-1 + 2 * A / g, 1 - 2 * k / x], this.pxScale = b, this.pxOff = [A, k];
    }
    draw(w) {
      const a = this.gl;
      this.resize(), a.viewport(0, 0, this.canvas.width, this.canvas.height), a.clearColor(0, 0, 0, 0), a.clear(a.COLOR_BUFFER_BIT);
      const g = this.lighting.enabled, x = g && this.lighting.shadow;
      x && this.shadow.begin(this.canvas.width, this.canvas.height);
      const b = g ? this.lit : this.main;
      if (this.current = b, a.useProgram(b.prog), g) {
        const A = this.lighting;
        a.uniform1i(b.u.uNormal, 1), a.uniform3f(b.u.uLight, A.x, A.y, A.z), a.uniform3f(b.u.uLightColor, (A.color >> 16 & 255) / 255, (A.color >> 8 & 255) / 255, (A.color & 255) / 255), a.uniform3f(b.u.uAmbientColor, (A.ambientColor >> 16 & 255) / 255, (A.ambientColor >> 8 & 255) / 255, (A.ambientColor & 255) / 255), a.uniform4f(b.u.uLighting, A.strength, A.intensity, A.ambient, A.reach), a.uniform4f(b.u.uSurface, A.softness, A.specular, A.rim, A.detail), a.uniform1f(b.u.uAspect, this.canvas.width / this.canvas.height), a.uniform1i(b.u.uCel, A.mode === "cel" ? 1 : 0), a.uniformMatrix3fv(b.u.uHeadRotation, !1, mr(w.angleX ?? 0, w.angleY ?? 0, w.angleZ ?? 0, t.head.maxRoll));
      }
      a.uniform2fv(b.u.uScale, this.scale), a.uniform2fv(b.u.uOffset, this.offset), a.uniform1i(b.u.uTex, 0), a.uniform4fv(b.u.uEyeBox, r.flatMap((A) => [A.x0, A.x1, 0, 0])), a.uniform1fv(b.u.uEyeTop, r.flatMap((A) => A.top)), a.uniform1fv(b.u.uEyeBot, r.flatMap((A) => A.bot)), a.uniform4fv(b.u.uEyeState, w.eyes), a.uniform4f(b.u.uMouth, o.cx, o.cy, o.angle, o.halfLen), a.uniform4f(b.u.uMouthState, w.mouthOpen, w.mouthForm, o.bow, 0), a.uniform4f(b.u.uCheeks, s[0][0], s[0][1], s[1][0], s[1][1]), a.uniform1f(b.u.uCheek, w.cheek), a.activeTexture(a.TEXTURE0);
      for (const A of this.layers)
        !A.visible || A.overlay || this.drawLayer(A, A.alpha ?? 1);
      if (this.original && w.originalAlpha > 0 && this.drawLayer(this.original, w.originalAlpha), x && this.shadow.composite(this.lighting), w.showMesh) {
        const A = this.line;
        a.useProgram(A.prog), a.uniform2fv(A.u.uScale, this.scale), a.uniform2fv(A.u.uOffset, this.offset);
        for (const k of this.layers)
          !k.visible || k.overlay || (a.bindVertexArray(k.vao), a.bindBuffer(a.ELEMENT_ARRAY_BUFFER, k.lineBuf), a.uniform4fv(A.u.uColor, k.color), a.drawElements(a.LINES, k.mesh.lines.length, a.UNSIGNED_INT, 0), a.bindBuffer(a.ELEMENT_ARRAY_BUFFER, k.triBuf));
        w.joints?.length && this.drawPoints(w.joints), a.bindVertexArray(null);
      }
    }
    drawLayer(w, a) {
      const g = this.gl, x = this.current;
      g.useProgram(x.prog), g.bindVertexArray(w.vao), g.bindBuffer(g.ARRAY_BUFFER, w.posBuf), g.bufferSubData(g.ARRAY_BUFFER, 0, w.mesh.pos), this.lighting.enabled && (g.activeTexture(g.TEXTURE1), g.bindTexture(g.TEXTURE_2D, w.normal), g.activeTexture(g.TEXTURE0)), g.bindTexture(g.TEXTURE_2D, w.tex), g.uniform4fv(x.u.uRect, w.mesh.rect), g.uniform1i(x.u.uFace, w.faceMode), g.uniform1f(x.u.uAlpha, a), g.drawElements(g.TRIANGLES, w.mesh.tris.length, g.UNSIGNED_INT, 0);
    }
    drawPoints(w) {
      const a = this.gl, g = this.line;
      if (!this.pointBuf) {
        this.pointBuf = a.createBuffer(), this.pointVao = a.createVertexArray(), a.bindVertexArray(this.pointVao), a.bindBuffer(a.ARRAY_BUFFER, this.pointBuf);
        const x = a.getAttribLocation(g.prog, "aPos");
        a.enableVertexAttribArray(x), a.vertexAttribPointer(x, 2, a.FLOAT, !1, 0, 0);
      }
      a.bindVertexArray(this.pointVao), a.bindBuffer(a.ARRAY_BUFFER, this.pointBuf), a.bufferData(a.ARRAY_BUFFER, new Float32Array(w.flat()), a.DYNAMIC_DRAW), a.uniform4f(g.u.uColor, 1, 0.85, 0.2, 1), a.drawArrays(a.POINTS, 0, w.length);
    }
    // canvas CSS px -> source image px
    toImage(w, a) {
      if (!this.pxOff) return null;
      const g = this.canvas.width / this.canvas.clientWidth;
      return [(w * g - this.pxOff[0]) / this.pxScale, (a * g - this.pxOff[1]) / this.pxScale];
    }
  }
  return { Renderer: p, buildGrid: h };
}
function gr(e, t) {
  const { applyHead: n, applyBody: r, TASSELS: o, tasselAnchor: s } = e, i = (t.strands ?? []).map((a) => {
    if (a.nodes.length === 4) return a;
    const g = Array.from({ length: 4 }, (x, b) => {
      const A = b / 3 * (a.nodes.length - 1), k = Math.min(a.nodes.length - 2, Math.floor(A)), N = A - k;
      return [0, 1].map(($) => a.nodes[k][$] + (a.nodes[k + 1][$] - a.nodes[k][$]) * N);
    });
    return { ...a, nodes: g };
  }), u = [0, 300, 200, 140], y = 0.9, v = 7, m = { stiff: 1.7, damp: 1.6, couple: 0.85, reach: 0.9, bind: 4 }, l = Math.min(6, i.filter((a) => a.name.startsWith("bang")).length), c = { freq: 0.7, zeta: 0.22, hang: 0.85, inertia: 0.32, wind: 0.03, max: 0.55, smooth: 6 }, f = (a, g) => [a[0] * Math.cos(g) - a[1] * Math.sin(g), a[0] * Math.sin(g) + a[1] * Math.cos(g)], h = (a, g) => {
    const x = Math.hypot(a[0], a[1]);
    if (x < 1e-6) return a;
    const b = g * Math.tanh(x / g) / x;
    return [a[0] * b, a[1] * b];
  }, p = Object.fromEntries(Object.entries(t.buns ?? {}).map(([a, g]) => [a, { at: [g.cx, g.cy], k: 260, c: 11, hang: 3, max: 4 }])), d = (a, g) => {
    const x = Math.hypot(a[0], a[1]);
    x > g && (a[0] *= g / x, a[1] *= g / x);
  };
  class w {
    constructor() {
      this.gain = 1, this.out = { gain: 1, bunL: [0, 0], bunR: [0, 0] }, this.hair = {};
      for (const g of Object.keys(p))
        this.hair[g] = { p: null, v: [0, 0] }, this.out[g] = [0, 0];
      this.strands = i.map(() => ({ p: null, v: [[0, 0], [0, 0], [0, 0], [0, 0]] })), this.out.strands = i.map(() => [[0, 0], [0, 0], [0, 0], [0, 0]]), this.chains = o.map((g) => {
        const x = g.tip[0] - g.pivot[0], b = g.tip[1] - g.pivot[1], A = Math.hypot(x, b), k = [x / A, b / A];
        return { t: g, dir: k, L1: A * g.split, L2: A * (1 - g.split), pts: null, prev: null, phi: [0, 0], anchor: [0, 0] };
      }), this.time = 0;
    }
    hairAnchor(g, x) {
      const b = [g[0], g[1]];
      return n(b, 1, x), r(b, g[1], x), b;
    }
    step(g, x) {
      e.stepBody?.(g, x);
      const b = Math.max(1, Math.ceil(x / (1 / 240))), A = Math.min(x, 0.05) / b, k = -g.angleZ / 30 * t.head.maxRoll - g.bodyAngleZ / 10 * t.body.maxRoll, N = this.gain;
      i.forEach((Y, D) => {
        const R = this.strands[D], L = this.out.strands[D], C = Y.nodes.map((U) => this.hairAnchor(U, g));
        R.p || (R.p = C.map((U) => [...U]));
        const X = D * 1.7;
        for (let U = 0; U < b; U++) {
          const P = this.time + U * A;
          for (let I = 1; I < 4; I++) {
            const re = Math.hypot(Y.nodes[I][0] - Y.nodes[0][0], Y.nodes[I][1] - Y.nodes[0][1]), Q = (Math.sin(P * 1.3) * 0.5 + Math.sin(P * 3.1) * 0.3 + Math.sin(P * 4.7 + X) * 0.2) * Y.max * 0.1 * I / 3, q = [R.p[I - 1][0] - C[I - 1][0], R.p[I - 1][1] - C[I - 1][1]], B = C[I][0] + q[0] * y * m.couple - Math.sin(k) * re * 0.12 + Q, G = C[I][1] + q[1] * y * m.couple, oe = u[I] * Y.k * m.stiff / Math.max(0.35, N), Z = v * m.damp * Math.sqrt(m.stiff) / Math.max(0.5, Math.sqrt(N)), te = R.v[I], se = R.p[I];
            te[0] += (oe * (B - se[0]) - Z * te[0]) * A, te[1] += (oe * (G - se[1]) - Z * te[1]) * A, se[0] += te[0] * A, se[1] += te[1] * A;
          }
          R.p[0] = [...C[0]];
        }
        for (let U = 0; U < 4; U++) {
          const P = [R.p[U][0] - C[U][0], R.p[U][1] - C[U][1]];
          L[U] = h(P, Math.max(0.5, Y.max * m.reach * Math.max(1, N) * U / 3));
        }
      });
      for (const [Y, D] of Object.entries(p)) {
        const R = this.hair[Y], L = this.hairAnchor(D.at, g), C = Math.sin(this.time * 1.3 + D.at[0] * 0.01) * 0.6 + Math.sin(this.time * 2.9 + D.at[1] * 0.02) * 0.4, X = L[0] - Math.sin(k) * D.hang + C * D.max * 0.12, U = L[1];
        R.p || (R.p = [X, U]);
        const P = D.k / Math.max(0.35, N), I = D.c / Math.max(0.5, Math.sqrt(N));
        for (let Q = 0; Q < b; Q++)
          R.v[0] += (P * (X - R.p[0]) - I * R.v[0]) * A, R.v[1] += (P * (U - R.p[1]) - I * R.v[1]) * A, R.p[0] += R.v[0] * A, R.p[1] += R.v[1] * A;
        const re = [R.p[0] - L[0], R.p[1] - L[1]];
        d(re, D.max * Math.max(1, N)), this.out[Y] = re;
      }
      this.out.gain = 1;
      const $ = this.out.strands;
      for (let Y = 0; Y < m.bind; Y++) for (let D = 1; D < 4; D++) {
        const R = $.slice(0, l).map((L) => [...L[D]]);
        for (let L = 0; L < l; L++) {
          const C = R[Math.max(0, L - 1)], X = R[Math.min(l - 1, L + 1)];
          for (const U of [0, 1]) $[L][D][U] = R[L][U] * 0.5 + (C[U] + X[U]) * 0.25;
        }
      }
      for (const Y of this.chains) {
        const D = s(Y.t, g, this.out, [0, 0]);
        Y.st || (Y.st = { th: [0, 0], w: [0, 0], pos: [...D], vel: [0, 0], acc: [0, 0] });
        const R = Y.st, L = c, C = [(D[0] - R.pos[0]) / Math.max(x, 1e-3), (D[1] - R.pos[1]) / Math.max(x, 1e-3)], X = 1 - Math.exp(-x * L.smooth), U = [(C[0] - R.vel[0]) / Math.max(x, 1e-3), (C[1] - R.vel[1]) / Math.max(x, 1e-3)];
        R.acc = [R.acc[0] + (U[0] - R.acc[0]) * X, R.acc[1] + (U[1] - R.acc[1]) * X], R.vel = [R.vel[0] + (C[0] - R.vel[0]) * X, R.vel[1] + (C[1] - R.vel[1]) * X], R.pos = [...D];
        const P = [-Y.dir[1], Y.dir[0]], I = -(R.acc[0] * P[0] + R.acc[1] * P[1]) / (Y.L1 + Y.L2) * L.inertia, re = (Math.sin(this.time * 0.9 + Y.t.pivot[0]) * 0.6 + Math.sin(this.time * 0.37 + Y.t.pivot[1]) * 0.4) * L.wind, Q = -k * L.hang + re, q = 2 * Math.PI * L.freq / Math.sqrt(Math.max(0.4, N)), B = q * 1.35;
        for (let te = 0; te < b; te++) {
          const se = -q * q * (R.th[0] - Q) - 2 * L.zeta * q * R.w[0] + I;
          R.w[0] += se * A, R.th[0] += R.w[0] * A;
          const V = -B * B * (R.th[1] - R.th[0]) - 2 * L.zeta * B * R.w[1] + I * 0.4 + se * 0.5;
          R.w[1] += V * A, R.th[1] += R.w[1] * A;
        }
        R.th[0] = Math.max(-0.55, Math.min(L.max, R.th[0])), R.th[1] = Math.max(-0.55 * 1.4, Math.min(L.max * 1.4, R.th[1])), Y.phi = [R.th[0], R.th[1]];
        const G = f(Y.dir, R.th[0]), oe = f(Y.dir, R.th[1]), Z = [D[0] + G[0] * Y.L1, D[1] + G[1] * Y.L1];
        Y.pts = [[...D], Z, [Z[0] + oe[0] * Y.L2, Z[1] + oe[1] * Y.L2]], Y.anchor = D;
      }
      return this.time += x, this.out;
    }
  }
  return { Physics: w };
}
const _n = (e, t) => e.reduce((n, r, o) => n + r * t[o], 0);
function yr(e, t) {
  const n = t.length, r = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let u = 0; u <= i; u++) {
    let y = e[i][u];
    for (let v = 0; v < u; v++) y -= r[i][v] * r[u][v];
    r[i][u] = i === u ? Math.sqrt(Math.max(1e-18, y)) : y / r[u][u];
  }
  const o = [], s = [];
  for (let i = 0; i < n; i++) o[i] = (t[i] - _n(r[i].slice(0, i), o)) / r[i][i];
  for (let i = n - 1; i >= 0; i--) {
    let u = o[i];
    for (let y = i + 1; y < n; y++) u -= r[y][i] * s[y];
    s[i] = u / r[i][i];
  }
  return s;
}
function vr(e) {
  const t = e.map((o) => [...o]), n = t.length, r = t.map((o, s) => t.map((i, u) => +(s === u)));
  for (let o = 0; o < 100 * n * n; o++) {
    let s = 0, i = 1, u = 0;
    for (let h = 0; h < n; h++) for (let p = h + 1; p < n; p++) Math.abs(t[h][p]) > u && (u = Math.abs(t[h][p]), s = h, i = p);
    if (u < 1e-12) break;
    const y = 0.5 * Math.atan2(2 * t[s][i], t[i][i] - t[s][s]), v = Math.cos(y), m = Math.sin(y), l = t[s][s], c = t[i][i], f = t[s][i];
    for (let h = 0; h < n; h++) if (h !== s && h !== i) {
      const p = t[h][s], d = t[h][i];
      t[h][s] = t[s][h] = v * p - m * d, t[h][i] = t[i][h] = m * p + v * d;
    }
    t[s][s] = v * v * l - 2 * m * v * f + m * m * c, t[i][i] = m * m * l + 2 * m * v * f + v * v * c, t[s][i] = t[i][s] = 0;
    for (let h = 0; h < n; h++) {
      const p = r[h][s], d = r[h][i];
      r[h][s] = v * p - m * d, r[h][i] = m * p + v * d;
    }
  }
  return { values: t.map((o, s) => o[s]), vectors: r };
}
function br(e, t, n, r = 1) {
  const o = e.map((l, c) => e.slice(c).reduce((f, h) => f + h, 0)), s = e.map((l, c) => e.map((f, h) => o[Math.max(c, h)] * l * f)), i = e.map((l, c) => t * o[c] * l), u = i.map(Math.sqrt), y = vr(s.map((l, c) => l.map((f, h) => f / u[c] / u[h]))), v = y.values.indexOf(Math.max(...y.values)), m = e.map((l, c) => e.map((f, h) => u[c] * u[h] * y.values.reduce((p, d, w) => p + y.vectors[c][w] * y.vectors[h][w] * 2 * n * Math.sqrt(d) * (w === v ? 1 : r), 0)));
  return { lengths: e, mass: o, coefficient: s, stiffness: i, damping: m, frequencies: y.values.map((l) => 1 / Math.sqrt(l) / (2 * Math.PI)).sort((l, c) => l - c), angles: e.map(() => 0), velocities: e.map(() => 0) };
}
function Ft(e, t = e.angles, n = e.velocities) {
  let r = e.stiffness.reduce((o, s, i) => o + s * (1 - Math.cos(t[i])), 0);
  for (let o = 0; o < t.length; o++) for (let s = 0; s < t.length; s++) r += 0.5 * e.coefficient[o][s] * Math.cos(t[o] - t[s]) * n[o] * n[s];
  return r;
}
function wr(e, t, n = 0, r = 1) {
  const o = e.angles, s = e.velocities, i = e.coefficient.map((m, l) => m.map((c, f) => c * Math.cos(o[l] - o[f]))), u = o.map((m, l) => _n(i[l], s) + t * (-e.stiffness[l] * r * Math.sin(m) - n * e.mass[l] * e.lengths[l] * Math.cos(m) - e.coefficient[l].reduce((c, f, h) => c + f * Math.sin(m - o[h]) * s[h] * s[h], 0)));
  let y = yr(i.map((m, l) => m.map((c, f) => c + t * e.damping[l][f])), u), v = o.map((m, l) => m + t * y[l]);
  if (n === 0 && r === 1) {
    const m = Ft(e), l = Ft(e, v, y.map(() => 0)), c = Ft(e, v, y);
    if (c > m)
      if (l > m)
        v = [...o], y = s.map((f) => f * 0.999);
      else {
        const f = Math.sqrt(Math.max(0, (m - l) / Math.max(1e-30, c - l)));
        y = y.map((h) => h * f);
      }
  }
  e.angles = v, e.velocities = y;
}
const Fn = Object.freeze({
  responseGain: 1,
  swing: 1,
  stiffness: 1,
  damping: 1,
  follow: 0.85,
  cohesion: 3,
  wind: 0.05,
  max: 20
}), jn = Object.freeze({ tierGain: 1, highModeDamping: 1 });
function xr(e) {
  if (!e || typeof e != "object" || Array.isArray(e)) throw new TypeError("Expected cloth tuning");
  for (const [t, n] of Object.entries(e)) {
    if (!Object.hasOwn(Fn, t) && !Object.hasOwn(jn, t)) throw new RangeError(`Unknown cloth tuning: ${t}`);
    if (typeof n != "number" || !Number.isFinite(n)) throw new RangeError(`${t}: expected a finite number`);
    if (["tierGain", "highModeDamping", "responseGain", "swing", "stiffness", "damping", "max"].includes(t) && n <= 0) throw new RangeError(`${t}: must be positive`);
    if (["follow", "wind"].includes(t) && (n < 0 || t === "follow" && n > 1)) throw new RangeError(`${t}: out of range`);
    if (t === "cohesion" && (!Number.isInteger(n) || n < 0 || n > 8)) throw new RangeError("cohesion: expected an integer from 0 to 8");
  }
}
function mn(e, t) {
  const n = [0];
  for (let o = 1; o < e.length; o++)
    n.push(n[o - 1] + Math.hypot(e[o][0] - e[o - 1][0], e[o][1] - e[o - 1][1]));
  const r = n.at(-1);
  return Array.from({ length: t }, (o, s) => {
    const i = r * s / (t - 1);
    let u = 1;
    for (; u < e.length - 1 && n[u] < i; ) u++;
    const y = (i - n[u - 1]) / Math.max(1e-9, n[u] - n[u - 1]);
    return [0, 1].map((v) => e[u - 1][v] + (e[u][v] - e[u - 1][v]) * y);
  });
}
function Mr(e, t) {
  const { baseWeights: n, deformBase: r } = e, o = { bounceHz: 2.6, zeta: 0.25 }, s = t.legs ? 0.8 / ((Math.hypot(...t.legs.left.ankle.map((c, f) => c - t.legs.left.hip[f])) + Math.hypot(...t.legs.right.ankle.map((c, f) => c - t.legs.right.hip[f]))) / 2) : 1.6 / t.image.height, i = 0.8, u = (t.cloth ?? []).map((c) => {
    const f = kn(c), h = f.custom ? f.cols : c.columns ?? 8, p = f.custom ? f.rows : c.rows ?? 5, d = mn(c.waist, h), w = mn(c.hem, h), a = new Float64Array(p * h * 2);
    for (let x = 0; x < p; x++) for (let b = 0; b < h; b++) {
      const A = x / (p - 1), k = (x * h + b) * 2;
      a[k] = d[b][0] + (w[b][0] - d[b][0]) * A, a[k + 1] = d[b][1] + (w[b][1] - d[b][1]) * A;
    }
    f.custom && a.set(f.rest);
    const g = Array.from({ length: h }, (x, b) => {
      const A = b * 2, k = ((p - 1) * h + b) * 2;
      return !f.custom && Math.hypot(a[k] - a[A], a[k + 1] - a[A + 1]) <= 1;
    });
    return {
      grid: f,
      pinned: g,
      pendulums: (
        /** @type {ReturnType<typeof pendulumSystem>[]} */
        []
      ),
      systemKey: null,
      c,
      gravity: 9.80665 / (c.scale === void 0 ? s : c.scale / 1e3),
      tuning: Object.fromEntries(Object.entries({ ...Fn, ...jn }).map(([x, b]) => [x, c[x] ?? b])),
      cols: h,
      rows: p,
      rest: a,
      top: f.custom ? f.top : d,
      weights: (f.custom ? f.top : d).map(([x, b]) => n(x, b, 0)),
      target: new Float64Array(a.length),
      previous: null,
      pivotVelocity: new Float64Array(h * 2),
      angle: new Float64Array(h),
      angularVelocity: new Float64Array(h),
      lowerAngle: new Float64Array(h),
      lowerAngularVelocity: new Float64Array(h),
      bounce: new Float64Array(h),
      bounceVelocity: new Float64Array(h),
      out: Float64Array.from(a),
      physicalOut: Float64Array.from(a),
      parent: null,
      parentLoc: null,
      meshes: []
    };
  }), y = Object.fromEntries(u.map((c) => [c.c.name, c]));
  function v(c, f, h) {
    const p = c.grid.custom || c.pinned.some(Boolean);
    let d = null;
    for (let w = 0; w < c.rows - 1; w++) for (let a = 0; a < c.cols - 1; a++) {
      const g = [(w * c.cols + a) * 2, (w * c.cols + a + 1) * 2, ((w + 1) * c.cols + a + 1) * 2, ((w + 1) * c.cols + a) * 2], [x, b, A, k, N, $, Y, D] = g.flatMap((X) => [c.rest[X], c.rest[X + 1]]);
      let R = 0.5, L = 0.5;
      for (let X = 0; X < 10; X++) {
        const U = x * (1 - R) * (1 - L) + A * R * (1 - L) + N * R * L + Y * (1 - R) * L - f, P = b * (1 - R) * (1 - L) + k * R * (1 - L) + $ * R * L + D * (1 - R) * L - h, I = (A - x) * (1 - L) + (N - Y) * L, re = (k - b) * (1 - L) + ($ - D) * L, Q = (Y - x) * (1 - R) + (N - A) * R, q = (D - b) * (1 - R) + ($ - k) * R, B = I * q - re * Q;
        if (Math.abs(B) < 1e-9) break;
        R -= (U * q - P * Q) / B, L -= (I * P - re * U) / B;
      }
      let C = Math.max(0, -R, R - 1) + Math.max(0, -L, L - 1);
      if (p) {
        const X = Math.max(0, Math.min(1, R)), U = Math.max(0, Math.min(1, L)), P = x * (1 - X) * (1 - U) + A * X * (1 - U) + N * X * U + Y * (1 - X) * U, I = b * (1 - X) * (1 - U) + k * X * (1 - U) + $ * X * U + D * (1 - X) * U;
        C = Math.hypot(P - f, I - h);
      }
      (!d || C < d.miss) && (d = { q: g, s: R, t: L, miss: C });
    }
    if (d.s = Math.min(p ? 1 : 4, Math.max(p ? 0 : -3, d.s)), d.t = Math.min(p ? 1 : 4, Math.max(p ? 0 : -3, d.t)), p) {
      const w = [0, 0];
      m(c.rest, d, w), d.offset = [f - w[0], h - w[1]];
    }
    return d;
  }
  function m(c, f, h) {
    const { q: p, s: d, t: w } = f, a = [(1 - d) * (1 - w), d * (1 - w), d * w, (1 - d) * w];
    h[0] = f.offset?.[0] ?? 0, h[1] = f.offset?.[1] ?? 0;
    for (let g = 0; g < 4; g++)
      h[0] += c[p[g]] * a[g], h[1] += c[p[g] + 1] * a[g];
    return h;
  }
  for (const c of u) c.c.parent && (c.parent = y[c.c.parent], c.parentLoc = c.top.map(([f, h]) => v(c.parent, f, h)));
  class l {
    constructor() {
      this.gain = 1, this.time = 0;
    }
    setTuning(f, h) {
      if (xr(h), f !== null && !Object.hasOwn(y, f)) throw new RangeError(`Unknown cloth: ${f}`);
      for (const p of u) (f === null || p.c.name === f) && Object.assign(p.tuning, h);
    }
    /** Skin a layer mesh (rest/pos arrays in source px) to the named garment. */
    attach(f, h) {
      const p = y[f], d = [];
      for (let w = 0; w < h.rest.length; w += 2) d.push(v(p, h.rest[w], h.rest[w + 1]));
      p.meshes.push({ mesh: h, locs: d });
    }
    step(f, h, p) {
      if (h < 0) return;
      const d = Math.min(h, 0.05), w = Math.max(1, Math.ceil(d * 240)), a = d / w, g = [0, 0];
      for (const x of u) {
        const { cols: b, rows: A, rest: k, target: N, out: $, angle: Y, angularVelocity: D, lowerAngle: R, lowerAngularVelocity: L, bounce: C, bounceVelocity: X } = x, { stiffness: U, damping: P, max: I, swing: re, follow: Q, cohesion: q, wind: B, responseGain: G, tierGain: oe, highModeDamping: Z } = x.tuning, te = this.gain * (G ?? 1), se = new Float64Array(b * 2), V = new Float64Array(b * 2), M = new Float64Array(b * 2);
        for (let j = 0; j < b; j++) {
          x.parent ? m(x.parent.physicalOut, x.parentLoc[j], g) : r(x.top[j][0], x.top[j][1], x.weights[j], f, p, g), se[j * 2] = g[0], se[j * 2 + 1] = g[1], x.parent && m(x.parent.out, x.parentLoc[j], g), V[j * 2] = g[0], V[j * 2 + 1] = g[1];
          for (let H = 0; H < 2; H++) {
            const F = j * 2 + H, z = x.previous && d > 0 ? (se[F] - x.previous[F]) / d : 0;
            M[F] = d > 0 ? (z - x.pivotVelocity[F]) / d : 0, x.pivotVelocity[F] = z;
          }
          for (let H = 0; H < A; H++) {
            const F = (H * b + j) * 2;
            N[F] = k[F] + g[0] - x.top[j][0], N[F + 1] = k[F + 1] + g[1] - x.top[j][1];
          }
        }
        x.previous = se;
        const S = re * Math.sqrt(U), O = 2 * Math.PI * o.bounceHz;
        if (x.grid.custom) {
          const j = `${S}:${P}:${Z}`;
          if (x.systemKey !== j) {
            const K = x.pendulums;
            x.pendulums = x.grid.lengths.map((ne, ae) => {
              const E = x.grid.joints[ae], T = br(E.slice(1).map((J, ie) => (J - E[ie]) * ne * i), x.gravity * S ** 2, o.zeta * P, Z);
              return K[ae] && (T.angles = K[ae].angles, T.velocities = K[ae].velocities), T;
            }), x.systemKey = j;
          }
          const H = Math.max(...x.pendulums.flatMap((K) => K.frequencies)), F = Math.max(w, Math.ceil(d * H * 32)), z = d / F;
          for (let K = 0; K < F; K++) {
            const ne = this.time + (K + 1) * z, ae = (Math.sin(ne * 1.1) * 0.6 + Math.sin(ne * 2.3) * 0.4) * I * B;
            for (let E = 0; E < b; E++) {
              const T = M[E * 2 + 1], J = Math.max(x.gravity * 0.1, x.gravity - T), ie = Math.max(-8 * x.gravity, Math.min(8 * x.gravity, M[E * 2])) - J * ae / x.grid.lengths[E];
              wr(x.pendulums[E], z, ie, J / x.gravity), X[E] += (-(O ** 2) * C[E] - 2 * O * X[E] - T * 0.15) * z, C[E] += X[E] * z;
            }
          }
          for (let K = 0; d > 0 && K < q; K++) for (const ne of ["angles", "velocities"]) {
            const ae = x.pendulums.map((E) => [...E[ne]]);
            x.pendulums.forEach((E, T) => {
              E[ne] = ae[T].map((J, ie) => 0.5 * J + 0.25 * (ae[Math.max(0, T - 1)][ie] + ae[Math.min(b - 1, T + 1)][ie]));
            });
          }
          const W = (K, ne, ae, E = 1) => {
            for (let T = 0; T < b; T++) {
              const J = x.grid.joints[T], ie = x.grid.seams[T], ce = x.grid.lengths[T], ye = I * 0.1 * Math.tanh(C[T] * ae / (I * 0.1)), xe = 2 * Math.asin(Math.min(0.95, (I - Math.abs(ye)) / (2 * ce))), Ee = x.pendulums[T].angles[0], ve = x.pendulums[T].angles.map((fe) => {
                const ee = E === 1 ? fe : Ee + (fe - Ee) * E;
                return xe * Math.tanh(ee * ae / xe);
              }), pe = [Array.from(ne.slice(T * 2, T * 2 + 2))];
              for (let fe = 0; fe < ve.length; fe++) {
                const ee = Je(ie, J[fe]), le = Je(ie, J[fe + 1]), _e = le[0] - ee[0], Oe = le[1] - ee[1], Te = ve[fe];
                pe.push([pe[fe][0] + _e * Math.cos(Te) + Oe * Math.sin(Te), pe[fe][1] - _e * Math.sin(Te) + Oe * Math.cos(Te)]);
              }
              for (let fe = 0; fe < A; fe++) {
                const ee = x.grid.fractions[T][fe];
                let le = 0;
                for (; le < ve.length - 1 && ee > J[le + 1] + 1e-9; ) le++;
                const _e = Je(ie, J[le]), Oe = Je(ie, ee), Te = (ee - J[le]) / (J[le + 1] - J[le]), be = ve[le] * (1 - 0.1 * (1 - Q) * (1 - Te)), Ue = Oe[0] - _e[0], Ze = Oe[1] - _e[1], rt = (fe * b + T) * 2;
                K[rt] = pe[le][0] + Ue * Math.cos(be) + Ze * Math.sin(be), K[rt + 1] = pe[le][1] - Ue * Math.sin(be) + Ze * Math.cos(be) + ye * ee;
              }
            }
          };
          W(x.physicalOut, se, 1), W($, V, te, oe);
          continue;
        }
        for (let j = 0; j < w; j++) {
          const H = this.time + (j + 1) * a, F = (Math.sin(H * 1.1) * 0.6 + Math.sin(H * 2.3) * 0.4) * I * B;
          for (let z = 0; z < b; z++) {
            if (x.pinned[z]) continue;
            const W = z * 2, K = ((A - 1) * b + z) * 2, ne = Math.max(1, Math.hypot(k[K] - k[W], k[K + 1] - k[W + 1])), ae = Math.max(x.gravity * 0.1, x.gravity - M[W + 1]), E = i * ne / 2, T = ae / E * S * S, J = Math.sqrt(T), ie = o.zeta * P, ce = J * Math.sqrt(2 - Math.SQRT2), ye = J * Math.sqrt(2 + Math.SQRT2), xe = 2 * ie * ce * ye / (ce + ye), Ee = 2 * ie / (ce + ye), ve = Y[z] - R[z], pe = Math.cos(ve), fe = Math.sin(ve), ee = D[z], le = L[z], Oe = (Math.max(-8 * x.gravity, Math.min(8 * x.gravity, M[W])) - ae * F / ne) / E, Te = xe * (2 * ee + pe * le) + Ee * 2 * T * ee, be = xe * (pe * ee + le) + Ee * T * le, Ue = -2 * T * Math.sin(Y[z]) - fe * le * le - 2 * Oe * Math.cos(Y[z]) - Te, Ze = -T * Math.sin(R[z]) + fe * ee * ee - Oe * Math.cos(R[z]) - be, rt = 2 - pe * pe;
            D[z] += (Ue - pe * Ze) / rt * a, L[z] += (2 * Ze - pe * Ue) / rt * a, Y[z] += D[z] * a, R[z] += L[z] * a, X[z] += (-O * O * C[z] - 2 * O * X[z] - M[W + 1] * 0.15) * a, C[z] += X[z] * a;
          }
        }
        for (let j = 0; d > 0 && j < q; j++) for (const H of [Y, D, R, L]) {
          const F = H.slice();
          for (let z = 0; z < b; z++) H[z] = x.pinned[z] ? 0 : F[z] * 0.5 + (F[Math.max(0, z - 1)] + F[Math.min(b - 1, z + 1)]) * 0.25;
        }
        const _ = (j, H, F) => {
          for (let z = 0; z < b; z++) {
            const W = z * 2, K = ((A - 1) * b + z) * 2;
            if (x.pinned[z]) {
              for (let ve = 0; ve < A; ve++) {
                const pe = (ve * b + z) * 2;
                j[pe] = k[pe] + H[W] - k[W], j[pe + 1] = k[pe + 1] + H[W + 1] - k[W + 1];
              }
              continue;
            }
            const ne = Math.max(1, Math.hypot(k[K] - k[W], k[K + 1] - k[W + 1])), ae = I * 0.1 * Math.tanh(C[z] * F / (I * 0.1)), E = 2 * Math.asin(Math.min(0.95, (I - Math.abs(ae)) / (2 * ne))), T = E * Math.tanh(Y[z] * F / E), J = E * Math.tanh(R[z] * F / E), ie = 0.1 * (1 - Q), ce = (k[K] - k[W]) / 2, ye = (k[K + 1] - k[W + 1]) / 2, xe = H[W] + ce * Math.cos(T) + ye * Math.sin(T), Ee = H[W + 1] - ce * Math.sin(T) + ye * Math.cos(T);
            for (let ve = 0; ve < A; ve++) {
              const pe = ve / (A - 1), fe = (ve * b + z) * 2, ee = pe <= 0.5, le = ee ? pe * 2 : (pe - 0.5) * 2, _e = (ee ? T : J) * (1 - ie + ie * le), Oe = Math.cos(_e), Te = Math.sin(_e), be = ce * le, Ue = ye * le;
              j[fe] = (ee ? H[W] : xe) + be * Oe + Ue * Te, j[fe + 1] = (ee ? H[W + 1] : Ee) - be * Te + Ue * Oe + ae * pe;
            }
          }
        };
        _(x.physicalOut, se, 1), _($, V, te);
      }
      this.time += d;
    }
    deform() {
      const f = [0, 0];
      for (const h of u) for (const { mesh: p, locs: d } of h.meshes)
        for (let w = 0; w < d.length; w++)
          m(h.out, d[w], f), p.pos[w * 2] = f[0], p.pos[w * 2 + 1] = f[1];
    }
    /** Grid nodes per garment, for debug overlays. */
    get grids() {
      return u.map((f) => ({ name: f.c.name, cols: f.cols, rows: f.rows, nodes: f.out }));
    }
  }
  return { Cloth: l, garments: u };
}
function Ar(e, t) {
  const { baseWeights: n, deformBase: r, MOUTH: o } = e, s = (b, A, k) => {
    const N = Math.min(1, Math.max(0, (k - b) / (A - b)));
    return N * N * (3 - 2 * N);
  }, i = t.mouth.area, u = {
    a: { sprite: "mouth_a", ref: 0.9, width: 1 },
    aHalf: { sprite: "mouth_a_half", ref: 0.55, width: 1 },
    i: { sprite: "mouth_i", ref: 0.55, width: 1 },
    e: { sprite: "mouth_a_half", ref: 0.65, width: 1.06 },
    o: { sprite: "mouth_o", ref: 0.75, width: 1 },
    u: { sprite: "mouth_o", ref: 0.75, width: 0.78 }
  }, y = 0.16, v = ["angry", "sad"];
  function m(b, A) {
    const N = (D, R, L) => D >= R - (A ? 0.07 : 0) && D < L + (A ? 0.07 : 0), $ = [["i", -9, -0.55], ["e", -0.55, -0.2], ["a", -0.2, 0.35], ["o", 0.35, 0.75], ["u", 0.75, 9]], Y = A && $.find((D) => D[0] === A || A === "aHalf" && D[0] === "a");
    return Y && N(b, Y[1], Y[2]) ? Y[0] : $.find((D) => b >= D[1] && b < D[2])[0];
  }
  const l = 0.75, c = 0.3, f = 0.06, h = ["sad", "surprise"];
  function p(b, A, k = null) {
    return k && b >= c ? k : b >= l ? null : b < c ? A >= 0.5 ? "eyes_smile" : "eyes_closed" : "eyes_half";
  }
  function d(b, A, k = null) {
    if (b < y) return null;
    const N = m(A, k);
    return N === "a" ? b >= 0.6 ? "a" : "aHalf" : N;
  }
  function w(b) {
    return o.cy + (b - o.cx) * Math.tan(o.angle);
  }
  function a() {
    return i.cx;
  }
  function g(b, A) {
    const k = Math.cos(-i.angle), N = Math.sin(-i.angle), $ = b - i.cx, Y = A - i.cy, D = ($ * k - Y * N) / i.rx, R = ($ * N + Y * k) / i.ry;
    return 1 - s(0.55, 0.95, Math.hypot(D, R));
  }
  function x(b, A, k, N, $) {
    const Y = {}, D = (B) => B.startsWith("eyes_closed") || B.startsWith("eyes_smile"), R = (B) => v.some((G) => B === `mouth_${G}`), L = (B) => D(B) ? 1 : B.startsWith("eyes_") ? 0 : R(B) ? 2 : 3, C = Object.entries(A.layers).sort((B, G) => L(B[0]) - L(G[0]));
    for (const [B, G] of C) {
      const oe = N(G, t.mesh.spriteCell, $(k[B]), k[B].width), Z = [], te = [];
      for (let M = 0; M < oe.rest.length / 2; M++) {
        const S = oe.rest[M * 2], O = oe.rest[M * 2 + 1];
        Z.push(n(S, O, 0)), te.push(B.startsWith("mouth") ? g(S, O) : 0);
      }
      const se = B === "eyes_half_0" ? 0 : B === "eyes_half_1" ? 1 : void 0, V = b.addLayer(B, k[B], oe, { color: [0.4, 1, 0.8, 0.6], halfEye: se });
      V.visible = !1, Y[B] = { mesh: oe, W: Z, inner: te, layer: V };
    }
    const X = [0, 1].map((B) => !!(Y[`eyes_closed_${B}`] && Y[`eyes_half_${B}`])), U = Object.values(u).some((B) => Y[B.sprite]), P = (B, G) => (B === "eyes_smile" && !Y[`eyes_smile_${G}`] && (B = "eyes_closed"), B === "open" || Y[`${B}_${G}`] ? B : "open"), I = [0, 0];
    let re = null;
    const Q = [0, 1].map(() => ({ cur: "open", prev: "open", t: 1 }));
    function q(B, G, oe, Z, te = 1) {
      const se = B.mesh.rest, V = B.mesh.pos;
      for (let M = 0; M < B.W.length; M++) {
        let S = se[M * 2], O = se[M * 2 + 1];
        const _ = B.inner[M];
        if (_ > 0) {
          const j = w(S);
          O = j + (O - j) * (1 + (Z - 1) * _), S = a() + (S - a()) * (1 + (te - 1) * _);
        }
        r(S, O, B.W[M], G, oe, I), V[M * 2] = I[0], V[M * 2 + 1] = I[1];
      }
    }
    return {
      /**
       * Show / hide and deform the sprites for this frame.
       * Returns which eyes are covered by a sprite, so the layered eye parts can be hidden, and
       * whether a drawing shows the mouth, so the shader mouth can be left out.
       * `mood` (angry / sad / surprise) picks drawn expression eyes (sad, surprise) and closed
       * mouths (angry, sad) when the avatar has them.
       */
      update(B, G, oe = 1 / 60, Z = null) {
        for (const _ of Object.values(Y)) _.layer.visible = !1;
        const te = [!1, !1];
        [
          [B.eyeROpen, B.eyeSmile],
          [B.eyeLOpen, B.eyeSmileL ?? B.eyeSmile]
        ].forEach(([_, j], H) => {
          const F = Q[H], z = h.includes(Z) && Y[`eyes_${Z}_${H}`] ? `eyes_${Z}` : null, W = P(p(_, j, z) ?? "open", H);
          W !== F.cur && (F.prev = F.cur, F.cur = W, F.t = 0), F.t = oe > 0 ? Math.min(1, F.t + oe / f) : 1;
          const K = s(0, 1, F.t), ne = (E, T) => {
            if (E === "open" || T <= 1e-3) return;
            const J = Y[`${E}_${H}`];
            J && (J.layer.visible = !0, J.layer.alpha = T, q(J, B, G, 1));
          }, ae = (E) => E === "open" ? -1 : D(E) ? 1 : 0;
          F.t >= 1 ? ne(F.cur, 1) : ae(F.cur) > ae(F.prev) ? (ne(F.prev, 1), ne(F.cur, K)) : (ne(F.cur, 1), ne(F.prev, 1 - K)), te[H] = F.cur !== "open" && K >= 0.999;
        });
        const V = d(B.mouthOpen, B.mouthForm, re);
        re = V;
        const M = V && u[V], S = M && Y[M.sprite], O = v.includes(Z) && Y[`mouth_${Z}`];
        if (O && (!S || B.mouthOpen < y + 0.04) && (O.layer.visible = !0, O.layer.alpha = 1, q(O, B, G, 1)), S) {
          S.layer.visible = !0, S.layer.alpha = s(y, y + 0.04, B.mouthOpen);
          const _ = Math.min(1.1, Math.max(0.5, B.mouthOpen / M.ref));
          q(S, B, G, _, M.width);
        }
        return { eyes: te, mouth: V, mouthDrawn: U && (!M || !!S) };
      },
      /** Whether each eye has the closed and half-closed drawings, so the layered eye stays open. */
      eyesDrawn: X
    };
  }
  return { createSprites: x, mouthShape: d, eyeSprite: p };
}
const pn = { angry: "angry", angryTalk: "angry", sad: "sad", sadTalk: "sad", surprise: "surprise", surprisedTalk: "surprise" };
function Er(e, t) {
  return e && e !== "neutral" ? pn[e] ?? null : (t && pn[t]) ?? null;
}
function Sr(e, t, n, r = 6) {
  let o = t, s = n, i = -1, u = -1;
  for (let m = 0; m < n; m++) {
    const l = m * t;
    for (let c = 0; c < t; c++)
      e[l + c] > 3 && (c < o && (o = c), c > i && (i = c), m < s && (s = m), m > u && (u = m));
  }
  if (i < 0) return null;
  const y = Math.max(0, o - r), v = Math.max(0, s - r);
  return [y, v, Math.min(t, i + 1 + r) - y, Math.min(n, u + 1 + r) - v];
}
function Or(e, t, n, r, o, s, i = 16, u, y, v) {
  const m = /* @__PURE__ */ new Map();
  for (const l of t.overlays) {
    const c = n[l.name];
    if (u !== void 0 && c.width !== u || y !== void 0 && c.height !== y)
      throw new Error(`overlay ${l.name}: image size does not match base.png`);
    const f = o(c), h = Sr(f, c.width, c.height);
    if (!h) continue;
    const [p, d, w, a] = h, g = new Uint8Array(w * a);
    for (let k = 0; k < a; k++) g.set(f.subarray((d + k) * c.width + p, (d + k) * c.width + p + w), k * w);
    const x = r(h, i, g, w), b = [];
    for (let k = 0; k < x.rest.length; k += 2) {
      const N = s(x.rest[k], x.rest[k + 1], 0);
      b.push({ ...N, brow: 0, jaw: 0 });
    }
    const A = e.addLayer(`overlay_${l.name}`, v(c, h), x);
    A.visible = !1, m.set(l.name, { mesh: x, weights: b, layer: A });
  }
  return {
    /** Shows the named overlays and hides the rest. Unknown names are ignored. */
    set(l) {
      const c = new Set(l);
      for (const [f, h] of m) h.layer.visible = c.has(f);
    },
    update(l, c, f, h) {
      for (const { mesh: p, weights: d, layer: w } of m.values())
        if (w.visible)
          for (let a = 0; a < d.length; a++)
            f(p.rest[a * 2], p.rest[a * 2 + 1], d[a], l, c, h), p.pos[a * 2] = h[0], p.pos[a * 2 + 1] = h[1];
    }
  };
}
function tn(e) {
  if (!e || typeof e != "object" || Array.isArray(e)) throw new TypeError("lipSync: expected an object");
  const t = e, n = {};
  for (const r of ["granularity", "openness", "closeSpeed"]) {
    const o = t[r];
    if (o !== void 0) {
      if (typeof o != "number" || !Number.isFinite(o) || o < 0 || o > 1)
        throw new RangeError(`lipSync.${r}: expected 0–1`);
      n[r] = o;
    }
  }
  if (t.preset !== void 0) {
    if (!["calm", "default", "lively", "subtle", "big", "custom"].includes(t.preset))
      throw new RangeError("lipSync.preset: expected calm, default, lively, subtle, big or custom");
    n.preset = t.preset;
  }
  return n;
}
function dn(e = {}, t = {
  granularity: 0.5,
  openness: 0.5,
  closeSpeed: 0.5
}) {
  const n = tn(e);
  return {
    granularity: n.granularity ?? t.granularity,
    openness: n.openness ?? t.openness,
    closeSpeed: n.closeSpeed ?? t.closeSpeed
  };
}
const Pe = (e, t, n, r) => e === 0.5 ? n : e < 0.5 ? t + (n - t) * e * 2 : n + (r - n) * (e - 0.5) * 2;
function gn(e) {
  return {
    arm: Pe(e.granularity, 0.2, 0.6, 0.9),
    trigger: Pe(e.granularity, 0.65, 0.8, 0.95),
    relax: Pe(e.granularity, 1.5, 5, 12),
    range: Pe(e.granularity, 0.7, 0.3, 0.05),
    risePower: Pe(e.granularity, 0.05, 0.3, 0.8),
    openness: Pe(e.openness, 0.55, 1, 1.25),
    audioRelease: Pe(e.closeSpeed, 6, 32, 45),
    kanaRelease: Pe(e.closeSpeed, 6, 22, 45)
  };
}
const Tr = /* @__PURE__ */ new Set([
  "angleX",
  "angleY",
  "angleZ",
  "bodyAngleX",
  "bodyAngleZ",
  "armAngle",
  "handAngle",
  "gazeX",
  "gazeY"
]), nn = {
  nod: {
    label: "Nod",
    dur: 1.7,
    tracks: {
      angleY: [[0, 0], [0.32, -13], [0.62, 2], [0.95, -9], [1.3, 1], [1.7, 0]],
      angleZ: [[0, 0], [0.4, -2], [1, -1], [1.7, 0]],
      bodyAngleX: [[0, 0], [0.5, -1.5], [1.7, 0]],
      eyeSmile: [[0, 0], [0.3, 0.45], [1.3, 0.45], [1.7, 0]],
      eyeOpen: [[0, 1], [0.3, 0.72], [1.3, 0.72], [1.7, 1]],
      mouthOpen: [[0, 0], [0.3, 0.12], [1.3, 0.12], [1.7, 0]],
      mouthForm: [[0, 0], [0.3, -0.6], [1.7, -0.3]]
    }
  },
  tilt: {
    label: "Head tilt",
    dur: 2.6,
    tracks: {
      angleZ: [[0, 0], [0.55, 17], [2, 15], [2.6, 0]],
      angleX: [[0, 0], [0.6, 8], [2, 7], [2.6, 0]],
      angleY: [[0, 0], [0.6, 4], [2.6, 0]],
      bodyAngleZ: [[0, 0], [0.8, 3], [2, 3], [2.6, 0]],
      gazeX: [[0, 0], [0.4, 0.5], [2.1, 0.4], [2.6, 0]],
      gazeY: [[0, 0], [0.4, 0.35], [2.1, 0.3], [2.6, 0]],
      browAngle: [[0, 0], [0.5, -0.7], [2.1, -0.6], [2.6, 0]],
      browY: [[0, 0], [0.5, 0.35], [2.1, 0.3], [2.6, 0]]
      // closed mouth: a barely open round mouth read as a squashed blob
    }
  },
  think: {
    label: "Thinking",
    dur: 3.6,
    tracks: {
      angleX: [[0, 0], [0.7, -11], [3, -9], [3.6, 0]],
      angleY: [[0, 0], [0.7, 9], [3, 8], [3.6, 0]],
      angleZ: [[0, 0], [0.8, 6], [3, 5], [3.6, 0]],
      gazeX: [[0, 0], [0.35, -0.8], [3.1, -0.7], [3.6, 0]],
      gazeY: [[0, 0], [0.35, 0.7], [3.1, 0.6], [3.6, 0]],
      handAngle: [[0, 0], [0.6, 3], [3, 3], [3.6, 0]],
      fingerTap: [
        [0, 0],
        [0.9, 0],
        [1.05, 1],
        [1.2, 0],
        [1.4, 1],
        [1.55, 0],
        [1.75, 1],
        [1.9, 0],
        [2.3, 0],
        [2.45, 1],
        [2.6, 0],
        [3.6, 0]
      ],
      browY: [[0, 0], [0.6, 0.25], [3, 0.2], [3.6, 0]],
      browAngle: [[0, 0], [0.6, -0.3], [3, -0.3], [3.6, 0]],
      mouthForm: [[0, 0], [0.6, 0.4], [3.6, 0]]
    }
  },
  giggle: {
    label: "Chuckle",
    dur: 2.2,
    tracks: {
      eyeOpen: [[0, 1], [0.2, 0], [1.8, 0], [2.2, 1]],
      eyeSmile: [[0, 0], [0.2, 1], [1.8, 1], [2.2, 0]],
      mouthOpen: [[0, 0], [0.2, 0.5], [0.45, 0.32], [0.7, 0.55], [0.95, 0.34], [1.2, 0.5], [1.8, 0.3], [2.1, 0]],
      mouthForm: [[0, 0], [0.2, -0.8], [2.2, -0.2]],
      blush: [[0, 0], [0.3, 0.7], [1.8, 0.7], [2.2, 0.1]],
      angleY: [[0, 0], [0.2, -5], [0.45, -1], [0.7, -6], [0.95, -2], [1.2, -5], [1.6, -2], [2.2, 0]],
      angleZ: [[0, 0], [0.3, -6], [1.8, -5], [2.2, 0]],
      bodyAngleZ: [[0, 0], [0.25, 2], [0.5, -1], [0.75, 2], [1, -1], [1.3, 1.5], [2.2, 0]],
      browY: [[0, 0], [0.3, 0.3], [1.8, 0.3], [2.2, 0]]
    }
  },
  surprise: {
    label: "Surprise",
    dur: 2,
    tracks: {
      angleY: [[0, 0], [0.12, 10], [0.5, 6], [1.5, 5], [2, 0]],
      angleX: [[0, 0], [0.12, -4], [2, 0]],
      bodyAngleX: [[0, 0], [0.15, -4], [1.5, -3], [2, 0]],
      eyeOpen: [[0, 1], [0.1, 1.25], [1.5, 1.2], [2, 1]],
      browY: [[0, 0], [0.1, 1], [1.5, 0.9], [2, 0]],
      mouthOpen: [[0, 0], [0.12, 0.6], [1.4, 0.45], [2, 0]],
      mouthForm: [[0, 0], [0.12, 0.6], [1.5, 0.55], [2, 0]],
      // o
      armAngle: [[0, 0], [0.15, -4], [1.5, -3], [2, 0]]
    }
  },
  shy: {
    label: "Shy",
    dur: 3.2,
    tracks: {
      angleX: [[0, 0], [0.6, 14], [2.6, 12], [3.2, 0]],
      angleY: [[0, 0], [0.6, -9], [2.6, -8], [3.2, 0]],
      angleZ: [[0, 0], [0.7, -8], [2.6, -7], [3.2, 0]],
      gazeX: [[0, 0], [0.3, 0.8], [1.6, 0.8], [1.9, -0.3], [2.2, 0.8], [2.8, 0.6], [3.2, 0]],
      gazeY: [[0, 0], [0.3, -0.5], [2.8, -0.4], [3.2, 0]],
      eyeOpen: [[0, 1], [0.5, 0.75], [2.7, 0.75], [3.2, 1]],
      eyeSmile: [[0, 0], [0.5, 0.5], [2.7, 0.5], [3.2, 0]],
      blush: [[0, 0], [0.8, 1], [2.7, 1], [3.2, 0]],
      browAngle: [[0, 0], [0.5, -0.6], [2.7, -0.5], [3.2, 0]],
      mouthForm: [[0, 0], [0.5, -0.4], [3.2, 0]],
      handAngle: [[0, 0], [0.8, 4], [2.6, 4], [3.2, 0]]
    }
  },
  no: {
    label: "Shake head",
    dur: 1.9,
    tracks: {
      angleX: [[0, 0], [0.2, 13], [0.45, -13], [0.7, 12], [0.95, -10], [1.2, 5], [1.5, 0]],
      angleY: [[0, 0], [0.2, -3], [1.3, -3], [1.9, 0]],
      bodyAngleX: [[0, 0], [0.3, 1.5], [0.6, -1.5], [0.9, 1], [1.3, 0]],
      eyeOpen: [[0, 1], [0.15, 0], [1.4, 0], [1.9, 1]],
      eyeSmile: [[0, 0], [0.15, 1], [1.4, 1], [1.9, 0]],
      // closed mouth while shaking the head
      browAngle: [[0, 0], [0.2, -0.5], [1.4, -0.5], [1.9, 0]]
    }
  },
  wink: {
    label: "Wink",
    dur: 2,
    tracks: {
      angleZ: [[0, 0], [0.35, -13], [1.5, -12], [2, 0]],
      angleX: [[0, 0], [0.35, 9], [1.5, 8], [2, 0]],
      bodyAngleZ: [[0, 0], [0.5, -2], [1.5, -2], [2, 0]],
      eyeOpenL: [[0, 1], [0.25, 1], [0.4, 0], [1.4, 0], [1.6, 1]],
      eyeSmileL: [[0, 0], [0.3, 1], [1.5, 1], [1.7, 0]],
      mouthOpen: [[0, 0], [2, 0]],
      // wink with a closed smile
      mouthForm: [[0, 0], [0.35, -0.8], [2, 0]],
      blush: [[0, 0], [0.4, 0.5], [1.6, 0.5], [2, 0]]
    }
  },
  greet: {
    label: "Greeting",
    dur: 2.6,
    tracks: {
      angleY: [[0, 0], [0.7, -18], [1.2, -17], [1.9, 2], [2.6, 0]],
      bodyAngleX: [[0, 0], [0.8, 2], [1.8, 0]],
      bodyAngleZ: [[0, 0], [0.8, 1.5], [2, 0]],
      armAngle: [[0, 0], [0.8, 3], [2, 0]],
      eyeOpen: [[0, 1], [0.5, 0], [1.4, 0], [1.8, 1]],
      eyeSmile: [[0, 0], [0.5, 1], [1.6, 1], [2.3, 0.4], [2.6, 0]],
      mouthOpen: [[0, 0], [1.6, 0], [1.8, 0.3], [2.3, 0.2], [2.6, 0]],
      mouthForm: [[0, 0], [1.6, -0.8], [2.6, -0.3]],
      blush: [[0, 0], [1.6, 0.3], [2.6, 0]]
    }
  }
}, rn = {
  lookAround: {
    label: "Look around",
    dur: 5.2,
    idle: !0,
    tracks: {
      gazeX: [[0, 0], [0.25, -0.85], [1.5, -0.8], [1.8, 0.1], [2.1, 0.85], [3.4, 0.8], [3.7, 0], [5.2, 0]],
      gazeY: [[0, 0], [0.25, 0.15], [1.8, 0.25], [2.1, 0.1], [3.7, 0], [5.2, 0]],
      angleX: [[0, 0], [0.7, -20], [1.6, -18], [2.5, 19], [3.5, 17], [4.4, 0], [5.2, 0]],
      angleY: [[0, 0], [0.7, 3], [1.8, 5], [2.5, 3], [4.4, 0]],
      angleZ: [[0, 0], [0.8, 4], [1.8, 0], [2.6, -4], [4.4, 0]],
      bodyAngleX: [[0, 0], [1, -4], [2.8, 4], [4.6, 0]],
      bodyAngleZ: [[0, 0], [1, 1.5], [2.8, -1.5], [4.6, 0]],
      handAngle: [[0, 0], [1, -2], [2.8, 2], [4.6, 0]],
      browY: [[0, 0], [0.5, 0.35], [3.6, 0.3], [4.4, 0]],
      // curious: a quick inhale, held while looking, let out at the end
      breath: [[0, 0.2], [0.6, 0.85], [3.6, 0.7], [4.6, 0], [5.2, 0.1]]
    }
  },
  glance: {
    label: "Side glance",
    dur: 4.6,
    idle: !0,
    tracks: {
      gazeX: [[0, 0], [0.18, 0.9], [2.6, 0.85], [2.9, 0.15], [3.2, 0], [4.6, 0]],
      gazeY: [[0, 0], [0.18, 0.4], [2.6, 0.35], [3.2, 0]],
      angleX: [[0, 0], [0.6, 13], [2.6, 11], [3.6, 0]],
      angleY: [[0, 0], [0.6, 6], [2.6, 5], [3.6, 0]],
      angleZ: [[0, 0], [0.7, -5], [2.6, -4], [3.6, 0]],
      bodyAngleX: [[0, 0], [1, 2.5], [2.8, 2], [4, 0]],
      eyeOpen: [[0, 1], [0.3, 1.06], [2.5, 1.05], [2.8, 0.85], [3.4, 1]],
      browY: [[0, 0], [0.4, 0.4], [2.5, 0.35], [3.4, 0]],
      browAngle: [[0, 0], [0.4, -0.2], [2.5, -0.2], [3.4, 0]],
      breath: [[0, 0], [0.5, 0.6], [2.6, 0.55], [3.8, 0], [4.6, 0.3]]
    }
  },
  sway: {
    label: "Sway",
    dur: 7,
    idle: !0,
    tracks: {
      bodyAngleZ: [[0, 0], [1.6, 6], [3.4, -6], [5.2, 5], [7, 0]],
      bodyAngleX: [[0, 0], [1.6, 3], [3.4, -3], [5.2, 2.5], [7, 0]],
      angleZ: [[0, 0], [1.8, -10], [3.6, 10], [5.4, -8], [7, 0]],
      angleX: [[0, 0], [1.8, 6], [3.6, -6], [5.4, 5], [7, 0]],
      angleY: [[0, 0], [0.9, 3], [1.8, 0], [2.7, 3], [3.6, 0], [4.5, 3], [5.4, 0], [7, 0]],
      armAngle: [[0, 0], [1.6, 3], [3.4, -3], [5.2, 2], [7, 0]],
      handAngle: [[0, 0], [1.8, -4], [3.6, 4], [5.4, -3], [7, 0]],
      gazeX: [[0, 0], [1.8, -0.3], [3.6, 0.3], [5.4, -0.2], [7, 0]],
      eyeOpen: [[0, 1], [0.8, 0.82], [6.2, 0.82], [7, 1]],
      eyeSmile: [[0, 0], [0.8, 0.35], [6.2, 0.35], [7, 0]],
      // slow, even breaths in time with the sway
      breath: [[0, 0], [0.9, 1], [1.8, 0], [2.7, 1], [3.6, 0], [4.5, 1], [5.4, 0], [6.3, 0.8], [7, 0]]
    }
  },
  sigh: {
    label: "Sigh",
    dur: 5.6,
    idle: !0,
    tracks: {
      breath: [[0, 0], [1.3, 1.25], [1.9, 1.25], [3.6, 0], [5.6, 0]],
      angleY: [[0, 0], [1.3, 9], [1.9, 9], [3.3, -9], [4.6, -6], [5.6, 0]],
      angleZ: [[0, 0], [1.3, -3], [3.3, 5], [5.6, 0]],
      bodyAngleX: [[0, 0], [1.3, -2.5], [3.3, 2.5], [5.6, 0]],
      bodyAngleZ: [[0, 0], [1.9, 1], [3.3, -1.5], [5.6, 0]],
      armAngle: [[0, 0], [1.3, -2.5], [3.3, 2], [5.6, 0]],
      gazeY: [[0, 0], [1.2, 0.4], [2, 0.3], [3.2, -0.4], [4.8, -0.2], [5.6, 0]],
      eyeOpen: [[0, 1], [1, 0.95], [1.9, 0.6], [3.4, 0.6], [4.6, 0.78], [5.6, 1]],
      browY: [[0, 0], [1.3, 0.35], [3.2, -0.2], [5.6, 0]],
      browAngle: [[0, 0], [1.9, -0.4], [4.6, -0.35], [5.6, 0]]
    }
  },
  doze: {
    label: "Drowsy",
    dur: 7.2,
    idle: !0,
    tracks: {
      eyeOpen: [[0, 1], [1.8, 0.78], [3.2, 0.62], [4.5, 0.55], [4.75, 1.1], [5.6, 1.05], [7.2, 1]],
      angleY: [[0, 0], [1.8, -6], [3.2, -9], [4.5, -17], [4.75, 5], [5.6, 2], [7.2, 0]],
      angleZ: [[0, 0], [2, 4], [4.5, 10], [4.75, -2], [7.2, 0]],
      angleX: [[0, 0], [4.5, -4], [4.75, 3], [5.4, -6], [6.2, 5], [7.2, 0]],
      bodyAngleZ: [[0, 0], [4.5, 3], [4.8, -2], [7.2, 0]],
      bodyAngleX: [[0, 0], [4.5, 2], [4.8, -1.5], [7.2, 0]],
      armAngle: [[0, 0], [4.5, 3], [4.8, -2], [7.2, 0]],
      handAngle: [[0, 0], [4.5, 5], [4.8, -1], [7.2, 0]],
      gazeY: [[0, 0], [4.5, -0.4], [4.75, 0.2], [7.2, 0]],
      gazeX: [[0, 0], [4.8, 0], [5.3, -0.6], [6.1, 0.6], [6.8, 0]],
      browY: [[0, 0], [4.5, -0.35], [4.75, 0.8], [5.8, 0.3], [7.2, 0]],
      // long, slow, deepening breaths; a sharp inhale on waking
      breath: [[0, 0], [1.1, 0.7], [2.6, 0], [3.8, 0.6], [4.5, 0.2], [4.8, 1.1], [6, 0.2], [7.2, 0]]
    }
  },
  stretch: {
    label: "Stretch",
    dur: 6.2,
    idle: !0,
    tracks: {
      angleZ: [[0, 0], [1.3, -22], [2.3, -21], [3.8, 20], [4.8, 19], [6.2, 0]],
      angleY: [[0, 0], [1.3, 5], [2.3, 7], [3.1, -3], [3.8, 5], [4.8, 6], [6.2, 0]],
      angleX: [[0, 0], [1.3, -5], [3.8, 5], [6.2, 0]],
      bodyAngleZ: [[0, 0], [1.3, 4], [3.8, -4], [6.2, 0]],
      bodyAngleX: [[0, 0], [1.3, -2], [3.8, 2], [6.2, 0]],
      armAngle: [[0, 0], [1.3, 2], [3.8, -2], [6.2, 0]],
      eyeOpen: [[0, 1], [0.8, 0.62], [4.9, 0.62], [5.6, 1]],
      browAngle: [[0, 0], [1, -0.3], [4.9, -0.3], [5.8, 0]],
      breath: [[0, 0], [1.3, 1.1], [2.3, 0.9], [3.1, 0.2], [3.8, 1.1], [4.8, 0.9], [6.2, 0]]
    }
  },
  lean: {
    label: "Peek",
    dur: 4.8,
    idle: !0,
    tracks: {
      bodyAngleX: [[0, 0], [0.9, 6], [3.4, 6], [4.4, 0]],
      bodyAngleZ: [[0, 0], [0.9, -3], [3.4, -3], [4.4, 0]],
      angleX: [[0, 0], [0.9, 9], [2, 7], [2.6, 10], [3.4, 8], [4.4, 0]],
      angleY: [[0, 0], [0.9, -6], [3.4, -5], [4.4, 0]],
      angleZ: [[0, 0], [0.9, 10], [2.2, 12], [3.4, 9], [4.4, 0]],
      armAngle: [[0, 0], [0.9, -3], [3.4, -3], [4.4, 0]],
      handAngle: [[0, 0], [0.9, 3], [3.4, 3], [4.4, 0]],
      gazeY: [[0, 0], [0.6, 0.45], [3.4, 0.4], [4.2, 0]],
      gazeX: [[0, 0], [1.5, 0], [1.8, -0.3], [2.3, 0.2], [2.8, 0], [4.2, 0]],
      eyeOpen: [[0, 1], [0.6, 1.1], [3.4, 1.08], [4.2, 1]],
      browY: [[0, 0], [0.6, 0.45], [3.4, 0.4], [4.2, 0]],
      browAngle: [[0, 0], [0.6, -0.3], [3.4, -0.3], [4.2, 0]],
      blush: [[0, 0], [1.2, 0.25], [3.4, 0.25], [4.4, 0]],
      breath: [[0, 0], [0.8, 0.8], [3.4, 0.6], [4.4, 0], [4.8, 0.2]]
    }
  },
  hum: {
    label: "Listen",
    dur: 5.6,
    idle: !0,
    tracks: {
      angleY: [[0, 0], [0.45, -5], [0.9, 2], [1.35, -5], [1.8, 2], [2.25, -5], [2.7, 2], [3.15, -5], [3.6, 2], [4.05, -4], [4.8, 0]],
      angleZ: [[0, 0], [0.9, 8], [1.8, -8], [2.7, 8], [3.6, -8], [4.6, 0]],
      angleX: [[0, 0], [0.9, 4], [1.8, -4], [2.7, 4], [3.6, -4], [4.6, 0]],
      bodyAngleZ: [[0, 0], [0.9, -3], [1.8, 3], [2.7, -3], [3.6, 3], [4.6, 0]],
      bodyAngleX: [[0, 0], [1.8, 2], [3.6, -2], [4.8, 0]],
      handAngle: [[0, 0], [0.9, 3], [1.8, -3], [2.7, 3], [3.6, -3], [4.6, 0]],
      fingerTap: [[0, 0], [0.45, 1], [0.9, 0], [1.35, 1], [1.8, 0], [2.25, 1], [2.7, 0], [3.15, 1], [3.6, 0], [5.6, 0]],
      gazeX: [[0, 0], [0.9, 0.3], [1.8, -0.3], [2.7, 0.3], [3.6, -0.3], [4.6, 0]],
      eyeOpen: [[0, 1], [0.4, 0.72], [4.6, 0.72], [5.3, 1]],
      eyeSmile: [[0, 0], [0.4, 0.55], [4.6, 0.55], [5.3, 0]],
      blush: [[0, 0], [0.8, 0.3], [4.6, 0.3], [5.6, 0]],
      browY: [[0, 0], [0.5, 0.25], [4.6, 0.25], [5.4, 0]],
      breath: [[0, 0], [0.9, 0.9], [1.8, 0.2], [2.7, 0.9], [3.6, 0.2], [4.6, 0.8], [5.6, 0]]
    }
  },
  tap: {
    label: "Tap",
    dur: 5,
    idle: !0,
    tracks: {
      gazeX: [[0, 0], [0.3, -0.6], [2.2, -0.5], [2.5, -0.1], [2.8, -0.6], [4.2, -0.5], [4.7, 0]],
      gazeY: [[0, 0], [0.3, 0.55], [4.2, 0.5], [4.7, 0]],
      angleX: [[0, 0], [0.8, -11], [2.4, -9], [3, -12], [4.2, -10], [5, 0]],
      angleY: [[0, 0], [0.8, 8], [4.2, 7], [5, 0]],
      angleZ: [[0, 0], [0.8, 6], [2.4, 4], [3, 7], [4.2, 5], [5, 0]],
      bodyAngleX: [[0, 0], [1, -2], [4.2, -2], [5, 0]],
      handAngle: [[0, 0], [0.8, 3], [4.2, 3], [5, 0]],
      fingerTap: [
        [0, 0],
        [0.9, 0],
        [1.05, 1],
        [1.2, 0],
        [1.4, 1],
        [1.55, 0],
        [1.75, 1],
        [1.9, 0],
        [2.6, 0],
        [2.75, 1],
        [2.9, 0],
        [3.1, 1],
        [3.25, 0],
        [5, 0]
      ],
      browY: [[0, 0], [0.6, 0.3], [4.2, 0.25], [5, 0]],
      browAngle: [[0, 0], [0.6, -0.35], [4.2, -0.3], [5, 0]],
      eyeOpen: [[0, 1], [0.6, 0.9], [4.2, 0.9], [5, 1]],
      breath: [[0, 0], [0.8, 0.7], [2.2, 0.4], [3.2, 0.8], [4.4, 0], [5, 0.2]]
    }
  },
  readNote: {
    label: "Read script",
    dur: 2.6,
    idle: !0,
    tracks: {
      // a quick look down at the notes on the desk and back to the camera
      gazeY: [[0, 0], [0.2, -0.85], [1.5, -0.8], [1.75, 0], [2.6, 0]],
      gazeX: [[0, 0], [0.2, -0.15], [1.5, -0.1], [1.75, 0]],
      angleY: [[0, 0], [0.45, -9], [1.5, -8], [2, 1], [2.6, 0]],
      angleZ: [[0, 0], [0.5, 2], [1.6, 2], [2.6, 0]],
      eyeOpen: [[0, 1], [0.3, 0.78], [1.5, 0.78], [1.75, 1]],
      breath: [[0, 0.3], [0.8, 0.5], [1.8, 0.2], [2.6, 0.4]]
    }
  },
  waiting: {
    label: "Fidget",
    dur: 6.4,
    idle: !0,
    tracks: {
      // shifts her weight, checks the viewer, looks away, shifts back
      bodyAngleZ: [[0, 0], [0.9, 5], [2.4, 4], [3.3, -5], [5.2, -4], [6.4, 0]],
      bodyAngleX: [[0, 0], [0.9, 3], [3.3, -3], [5.2, -2], [6.4, 0]],
      angleZ: [[0, 0], [1, -6], [2.4, -4], [3.4, 6], [5.2, 5], [6.4, 0]],
      angleX: [[0, 0], [1.2, -8], [2.2, 2], [3.6, 12], [5, 10], [6.2, 0]],
      angleY: [[0, 0], [1.2, -3], [2.2, 2], [3.6, -2], [6.2, 0]],
      armAngle: [[0, 0], [0.9, 3], [3.3, -3], [5.2, -2], [6.4, 0]],
      handAngle: [[0, 0], [1.2, 3], [3.4, -3], [6.4, 0]],
      fingerTap: [[0, 0], [4.2, 0], [4.35, 1], [4.5, 0], [4.7, 1], [4.85, 0], [6.4, 0]],
      gazeX: [[0, 0], [0.9, -0.7], [1.9, -0.6], [2.1, 0], [2.7, 0], [2.9, 0.8], [5, 0.7], [5.4, 0], [6.4, 0]],
      gazeY: [[0, 0], [0.9, -0.2], [2.1, 0], [2.9, 0.3], [5.4, 0]],
      eyeOpen: [[0, 1], [2, 1], [2.2, 1.06], [2.8, 1.05], [3.1, 0.85], [5.4, 0.85], [6.2, 1]],
      browAngle: [[0, 0], [0.9, -0.35], [2, -0.35], [2.3, 0], [3.1, -0.4], [5.4, -0.35], [6.4, 0]],
      browY: [[0, 0], [2.2, 0.4], [2.8, 0.35], [3.2, 0], [6.4, 0]],
      breath: [[0, 0.3], [0.9, 0.8], [2, 0.3], [2.6, 0.9], [3.4, 0.2], [4.4, 0.8], [5.6, 0], [6.4, 0.2]]
    }
  },
  spaceOut: {
    label: "Daydream",
    dur: 7.4,
    idle: !0,
    tracks: {
      // gaze drifts up and away, breaths get slow and long, one slow blink
      gazeX: [[0, 0], [1.4, -0.55], [4.8, -0.6], [5.6, 0.1], [7, 0]],
      gazeY: [[0, 0], [1.4, 0.6], [4.8, 0.55], [5.6, 0], [7, 0]],
      angleX: [[0, 0], [2, -9], [4.8, -10], [6, 2], [7.4, 0]],
      angleY: [[0, 0], [2, 7], [4.8, 8], [6, -2], [7.4, 0]],
      angleZ: [[0, 0], [2, 9], [4.8, 11], [6, 2], [7.4, 0]],
      bodyAngleZ: [[0, 0], [2.2, 3], [4.8, 3.5], [6.4, 0]],
      bodyAngleX: [[0, 0], [2.2, -2], [4.8, -2], [6.4, 0]],
      handAngle: [[0, 0], [2.2, 4], [4.8, 5], [6.4, 0]],
      armAngle: [[0, 0], [2.2, 2], [4.8, 2], [6.4, 0]],
      eyeOpen: [[0, 1], [1.4, 0.8], [3, 0.8], [3.35, 0.56], [3.8, 0.8], [4.8, 0.8], [5.6, 1.04], [6.4, 1]],
      browY: [[0, 0], [1.6, 0.15], [4.8, 0.15], [5.6, 0.35], [6.6, 0]],
      breath: [[0, 0], [1.6, 0.9], [3.4, 0], [5, 0.9], [6.2, 0.1], [7.4, 0]]
    }
  }
};
function Rr(e, t) {
  if (t <= e[0][0]) return e[0][1];
  const n = e.length - 1;
  if (t >= e[n][0]) return e[n][1];
  let r = 0;
  for (; t > e[r + 1][0]; ) r++;
  const [o, s] = e[r], [i, u] = e[r + 1], y = (p) => p <= 0 || p >= n ? 0 : (e[p + 1][1] - e[p - 1][1]) / (e[p + 1][0] - e[p - 1][0]), v = i - o, m = (t - o) / v, l = y(r) * v, c = y(r + 1) * v, f = m * m, h = f * m;
  return (2 * h - 3 * f + 1) * s + (h - 2 * f + m) * l + (-2 * h + 3 * f) * u + (h - f) * c;
}
const pt = {
  a: { open: 0.9, form: 0, label: "あ" },
  i: { open: 0.5, form: -0.85, label: "い" },
  u: { open: 0.4, form: 0.9, label: "う" },
  e: { open: 0.62, form: -0.4, label: "え" },
  o: { open: 0.75, form: 0.6, label: "お" },
  n: { open: 0, form: null, label: "ん" }
  // closes with the previous shape
}, kr = {
  a: "あかさたなはまやらわがざだばぱぁ",
  i: "いきしちにひみりぎじぢびぴぃ",
  u: "うくすつぬふむゆるぐずづぶぷぅゔ",
  e: "えけせてねへめれげぜでべぺぇ",
  o: "おこそとのほもよろをごぞどぼぽぉ"
}, Un = {};
for (const [e, t] of Object.entries(kr)) for (const n of t) Un[n] = e;
const Lr = /* @__PURE__ */ new Set([..."まみむめもばびぶべぼぱぴぷぺぽ"]), _r = /* @__PURE__ */ new Set([..."あいうえおぁぃぅぇぉ"]), yn = { ゃ: "a", ゅ: "u", ょ: "o" }, Fr = /* @__PURE__ */ new Set([..."、。，．,.！？!? 　…"]), jr = (e) => e.replace(/[ァ-ヶ]/g, (t) => String.fromCharCode(t.charCodeAt(0) - 96));
function Ur(e, t = 0.14) {
  const n = [];
  for (const r of jr(e)) {
    const o = n[n.length - 1];
    if (yn[r] && o) {
      o.vowel = yn[r];
      continue;
    }
    if (r === "ー" && o) {
      o.dur += t;
      continue;
    }
    if (r === "っ") {
      n.push({ vowel: "n", dur: t * 0.8, onset: null });
      continue;
    }
    if (r === "ん") {
      n.push({ vowel: "n", dur: t, onset: null });
      continue;
    }
    if (Fr.has(r)) {
      n.push({ vowel: "n", dur: t * 2.2, onset: null });
      continue;
    }
    const s = Un[r];
    s && n.push({ vowel: s, dur: t, onset: Lr.has(r) ? "lips" : _r.has(r) ? null : "consonant" });
  }
  return n;
}
function Br(e, t, n = 0.5) {
  if (n !== 0.5) return $r(e, t, n);
  let r = 0;
  for (const o of e) {
    if (t < r + o.dur) {
      const s = (t - r) / o.dur, i = pt[o.vowel], u = o.onset === "lips" ? 0.05 : o.onset === "consonant" ? 0.45 : 1, y = s < 0.35 ? u + (1 - u) * (s / 0.35) : 1;
      return { open: i.open * y, form: i.form, vowel: o.vowel };
    }
    r += o.dur;
  }
  return null;
}
function $r(e, t, n) {
  const r = n < 0.5 ? (0.5 - n) * 0.72 : 0;
  let o = 0, s = 0, i = null;
  for (const u of e) {
    let y = u.vowel;
    if (u.vowel === "n" ? r && u.dur <= 0.2 && i ? y = i : (s = 0, i = null) : ((!i || s >= r) && (i = u.vowel, s = 0), s += u.dur, r && (y = i)), t < o + u.dur) {
      const v = pt[y], m = u.onset === "lips" ? 0.05 : u.onset === "consonant" ? 0.45 : 1, l = n < 0.5 ? 1 - (1 - m) * n * 2 : m * (2 - n * 2), c = Math.min(u.dur * 0.35, 0.05), f = (t - o) / c;
      return { open: v.open * (f < 1 ? l + (1 - l) * f : 1), form: v.form, vowel: y };
    }
    o += u.dur;
  }
  return null;
}
const jt = { ...nn, ...rn }, vn = { amp: 1, stiff: 1.8 }, Yr = /^(angle|bodyAngle|armAngle|handAngle)/, Ir = /* @__PURE__ */ new Set([
  "eyeOpen",
  "eyeOpenL",
  "eyeSmileL",
  "eyeSmile",
  "mouthOpen",
  "mouthForm",
  "blush",
  "browY",
  "browAngle"
]), xt = (e, t, n) => {
  const r = Math.min(1, Math.max(0, (n - e) / (t - e)));
  return r * r * (3 - 2 * r);
};
function bn(e, t) {
  const n = Math.floor(e), r = e - n, o = (i) => {
    const u = Math.sin((i + t * 57.3) * 127.1) * 43758.5453;
    return u - Math.floor(u);
  }, s = r * r * (3 - 2 * r);
  return (o(n) * (1 - s) + o(n + 1) * s) * 2 - 1;
}
const ze = (e, t) => bn(e, t) * 0.7 + bn(e * 2.3, t + 9) * 0.3, ke = (e, t, n) => Math.max(t, Math.min(n, e)), Bn = {
  normal: { label: "Neutral", p: {} },
  smile: { label: "Smile", p: { eyeOpen: 0, eyeSmile: 1, blush: 0.35, browY: 0.2 } },
  shy: { label: "Blush", p: { eyeOpen: 0.78, eyeSmile: 0.5, blush: 1, browAngle: -0.5, browY: -0.1, glance: [0.7, 0.35] } },
  jito: { label: "Half-lidded", p: { eyeOpen: 0.5, browY: -0.5, browAngle: 0.6 } },
  surprise: { label: "Surprise", p: { eyeOpen: 1.22, browY: 1, mouthOpen: 0.6, mouthForm: 0.6 } },
  wink: { label: "Wink", p: { eyeOpenL: 0, eyeSmileL: 1, blush: 0.3 } },
  // talking faces for AITuber OnAir emotion tags: eyes stay mostly open (closed / ^^ eyes are
  // what a single image fakes worst, and they would stay shut for a whole sentence)
  happyTalk: { label: "happy", p: { eyeOpen: 0.8, eyeSmile: 0.45, blush: 0.35, browY: 0.25, mouthForm: -0.5 } },
  sadTalk: { label: "sad", p: { eyeOpen: 0.78, browAngle: -0.8, browY: -0.2, mouthForm: 0.3, glance: [0, -0.35] } },
  angryTalk: { label: "angry", p: { eyeOpen: 0.72, browAngle: 0.85, browY: -0.55, mouthForm: 0.2 } },
  surprisedTalk: { label: "surprised", p: { eyeOpen: 1.18, browY: 0.9, mouthForm: 0.9 } },
  relaxedTalk: { label: "relaxed", p: { eyeOpen: 0.82, eyeSmile: 0.35, blush: 0.15, browY: 0.1 } }
}, wn = {
  happy: ["happyTalk", "nod"],
  sad: ["sadTalk", "sigh"],
  angry: ["angryTalk", "no"],
  surprised: ["surprisedTalk", "surprise"],
  relaxed: ["relaxedTalk", "sway"],
  neutral: ["normal", null]
}, Nr = {
  gazeX: [260, 0.9],
  gazeY: [260, 0.9],
  angleX: [55, 0.72],
  angleY: [55, 0.72],
  angleZ: [45, 0.75],
  bodyAngleX: [14, 0.9],
  bodyAngleZ: [12, 0.9],
  weightShift: [14, 0.9],
  armAngle: [20, 0.85],
  handAngle: [30, 0.8]
};
function Xr(e) {
  const n = (e + 0.45) % 5, r = n < 2.5 ? -0.7 : 0.7, o = -r, s = n % 2.5;
  if (s >= 0.9) return o;
  const i = s / 0.9, u = i * i * i * (10 + i * (-15 + 6 * i));
  return r + (o - r) * u;
}
class zr {
  /** @param {number[]} gazeCenter @param {boolean} [planted] @param {import('../rig/types').Rig|null} [armRig] */
  constructor(t, n = !1, r = null) {
    this.armRig = r, this.armFollow = 0, this.armVelocity = 0, this.planted = n, this.mode = "auto", this.P = Object.fromEntries(bt.map((o) => [o.id, o.def])), this.manual = { ...this.P }, this.cur = { ...this.P }, this.vel = Object.fromEntries(bt.map((o) => [o.id, 0])), this.expr = "normal", this.exprMix = {}, this.t = 0, this.blink = { t: 0, start: 1.5, double: !1 }, this.gaze = { x: 0, y: 0, next: 0 }, this.tap = { next: 4, until: -1 }, this.pointer = null, this.faceCenter = [...t], this.lipOpen = null, this.lipForm = 0, this.speaking = !1, this.voice = 0, this.mouth = 0, this.vowel = "a", this.vowelForm = 0, this.lipSync = dn(), this.lipMotion = gn(this.lipSync), this.syllableArmed = !0, this.voicePeak = 0, this.voiceTrough = 0, this.kana = null, this.lipHold = null, this.emotionUntil = 0, this.talkGain = 1, this.play = null, this.autoMotion = !0, this.nextAuto = 14, this.autoIdle = !0, this.nextIdle = 3, this.lastAuto = null, this.onMotion = null;
  }
  setExpression(t) {
    this.expr = t;
  }
  hasMotion(t) {
    return t in jt;
  }
  // ---- speech (driven from outside, e.g. by the TTS audio analyser) ----
  setVoiceLevel(t) {
    this.voice = Math.min(1, Math.max(0, Number(t) || 0));
  }
  setLipSync(t) {
    this.lipSync = dn(t, this.lipSync), this.lipMotion = gn(this.lipSync);
  }
  setSpeaking(t) {
    t !== this.speaking && (this.speaking = !!t, t || (this.emotionUntil = this.t + 1.2, this.voice = 0));
  }
  /** `playMotion: false` changes only the face (a caller that picks motions itself). */
  setEmotion(t, { playMotion: n = !0 } = {}) {
    const r = wn[t] ?? wn.neutral;
    this.expr = r[0], this.emotionUntil = 1 / 0, r[1] && n && this.playMotion(r[1]);
  }
  /** Mouth shapes from kana text, without audio (preview / tuning). */
  /** @param {string} text @param {{ speed?: number, loop?: boolean }} [options] */
  speakKana(t, { speed: n, loop: r = !1 } = {}) {
    this.lipHold = null;
    const o = Ur(t, n === void 0 ? 0.14 : 1 / ke(Number(n) || 7, 4, 12));
    this.kana = o.length ? { moras: o, t: 0, loop: r, duration: o.reduce((s, i) => s + i.dur, 0) } : null;
  }
  holdMouth(t) {
    this.kana = null, this.lipHold = Object.hasOwn(pt, t) ? t : null;
  }
  stopLipSync() {
    this.kana = null, this.lipHold = null, this.lipOpen = null, this.mouth = 0;
  }
  getLipSyncState() {
    return { active: this.kana !== null || this.lipHold !== null, open: this.P.mouthOpen, form: this.P.mouthForm };
  }
  // Mouth from the TTS loudness. A volume signal has no vowel information, so each syllable
  // (the voice dipping and rising again) gets one vowel at random, weighted towards a, and
  // keeps it until the next syllable: the drawn mouths must not change shape mid-syllable.
  // Syllables are found relative to the recent peak (not an absolute level), and the mouth
  // is scaled by where the voice sits between the recent trough and peak, so it closes in
  // the dip before each mora even when a loud voice never gets quiet.
  speechMouth(t) {
    if (this.kana || this.lipHold) {
      let c;
      if (this.lipHold ? c = pt[this.lipHold] : (this.kana.t += t, this.kana.loop && (this.kana.t %= this.kana.duration), c = Br(this.kana.moras, this.kana.t, this.lipSync.granularity)), !c)
        return this.kana = null, this.mouth > 0.01 ? [this.mouth *= this.lipSync.closeSpeed === 0.5 ? 0.6 : Math.exp(-t * this.lipMotion.kanaRelease), this.vowelForm] : null;
      const f = this.lipMotion.openness === 1 ? c.open : Math.min(1, c.open * this.lipMotion.openness), h = f > this.mouth ? 1 - Math.exp(-t * 30) : 1 - Math.exp(-t * this.lipMotion.kanaRelease);
      return this.mouth += (f - this.mouth) * h, c.form !== null && (this.vowelForm = c.form), [this.mouth, this.vowelForm];
    }
    const n = this.speaking ? this.voice : 0, r = 1 - Math.exp(-t * this.lipMotion.relax);
    this.voicePeak = n > this.voicePeak ? n : this.voicePeak + (n - this.voicePeak) * r, this.voiceTrough = n < this.voiceTrough ? n : this.voiceTrough + (n - this.voiceTrough) * r;
    const o = Math.max(this.voicePeak, 0.05);
    if (n < o * this.lipMotion.arm) this.syllableArmed = !0;
    else if (this.syllableArmed && n > o * this.lipMotion.trigger && n > 0.1) {
      this.syllableArmed = !1;
      const c = Math.random();
      this.vowel = c < 0.4 ? "a" : c < 0.58 ? "o" : c < 0.74 ? "e" : c < 0.88 ? "i" : "u";
    }
    const s = this.voicePeak - this.voiceTrough, i = s < o * this.lipMotion.range ? 1 : Math.max(0, (n - this.voiceTrough) / s), u = pt[this.vowel ?? "a"], y = Math.min(1, Math.pow(n, 0.7) * 1.15) * Math.pow(i, this.lipMotion.risePower), v = this.speaking ? Math.min(0.95, y) * (0.45 + 0.55 * u.open / 0.9) : 0, m = this.lipMotion.openness === 1 ? v : Math.min(1, v * this.lipMotion.openness), l = m > this.mouth ? 1 - Math.exp(-t * 40) : 1 - Math.exp(-t * this.lipMotion.audioRelease);
    return this.mouth += (m - this.mouth) * l, this.speaking && (this.vowelForm = u.form), this.speaking || this.mouth > 0.01 ? [this.mouth, this.vowelForm] : null;
  }
  // Breathing: inhale ~40% of the cycle, a slower exhale, a short pause at the bottom,
  // and a period that drifts between ~3.2 and 4.6 s so it never looks metronomic.
  breathValue(t) {
    this.breathPhase = (this.breathPhase ?? 0) + t / (this.breathPeriod ?? 3.8), this.breathPhase >= 1 && (this.breathPhase -= 1, this.breathPeriod = 3.2 + Math.random() * 1.4);
    const n = this.breathPhase;
    return n < 0.4 ? xt(0, 0.4, n) : n < 0.88 ? 1 - xt(0.4, 0.88, n) : 0;
  }
  // pick one at random, never the one that just played
  playRandom(t) {
    const n = t.filter((r) => r !== this.lastAuto);
    this.playMotion(n[Math.floor(Math.random() * n.length)]);
  }
  playMotion(t) {
    this.lastAuto = t, this.play = { id: t, t: 0 }, this.onMotion?.(t);
  }
  blinkValue(t) {
    const n = this.blink;
    if (n.t += t, n.t < n.start) return 1;
    const r = (n.t - n.start) / 0.17;
    return r >= 1 ? (n.double ? (n.double = !1, n.start = n.t + 0.07) : (n.start = n.t + 1.8 + Math.random() * 4.2, n.double = Math.random() < 0.18), 1) : r < 0.45 ? 1 - r / 0.45 : (r - 0.45) / 0.55;
  }
  update(t) {
    this.t += t;
    const n = this.t, r = {};
    for (const h of bt) r[h.id] = h.def;
    if (this.mode === "manual")
      Object.assign(r, this.manual);
    else if (this.mode === "auto") {
      if (r.angleX = ze(n * 0.18, 1) * 10 + this.gaze.x * 11, r.angleY = ze(n * 0.15, 2) * 6 - 1 + this.gaze.y * 7, r.angleZ = ze(n * 0.12, 3) * 10, r.bodyAngleX = ze(n * 0.1, 4) * 5 * (this.planted ? 0.35 : 1), r.bodyAngleZ = ze(n * 0.09, 5) * 4 * (this.planted ? 0.35 : 1), r.weightShift = this.planted ? Xr(n) : 0.7 * Math.sin(n * Math.PI * 2 / 5), r.armAngle = ze(n * 0.14, 6) * 5, r.handAngle = ze(n * 0.21, 7) * 5, n > this.gaze.next) {
        const h = Math.random();
        this.gaze.x = h < 0.45 ? 0 : (Math.random() * 2 - 1) * 0.8, this.gaze.y = h < 0.45 ? 0 : (Math.random() * 2 - 1) * 0.5, this.gaze.next = n + 0.8 + Math.random() * 2.5;
      }
      if (r.gazeX = this.gaze.x + r.angleX / 60, r.gazeY = this.gaze.y + r.angleY / 60, n > this.tap.next && (this.tap.until = n + 1.1, this.tap.next = n + 5 + Math.random() * 6), this.speaking) {
        this.nextIdle = Math.max(this.nextIdle, n + 2.5), this.nextAuto = Math.max(this.nextAuto, n + 6);
        const h = this.talkGain;
        this.talkNod = (this.talkNod ?? 0) + (this.voice * 7 * h - (this.talkNod ?? 0)) * Math.min(1, t * 6), r.angleY -= this.talkNod, r.angleX += ze(n * 0.6, 11) * 5 * h, r.angleZ += ze(n * 0.5, 12) * 4 * h;
      }
      !this.speaking && n > this.emotionUntil && (this.expr = "normal", this.emotionUntil = 1 / 0), this.speaking || (!this.play && this.autoMotion && n > this.nextAuto ? (this.playRandom(Object.keys(nn).filter((h) => h !== "surprise")), this.nextAuto = n + 15 + Math.random() * 10, this.nextIdle = Math.max(this.nextIdle, n + 5)) : !this.play && this.autoIdle && n > this.nextIdle && (this.playRandom(Object.keys(rn)), this.nextIdle = n + 5 + Math.random() * 5));
    } else if (this.mode === "mouse" && this.pointer) {
      const h = (this.pointer[0] - this.faceCenter[0]) / 500, p = (this.pointer[1] - this.faceCenter[1]) / 500;
      r.angleX = ke(h * 30, -30, 30), r.angleY = ke(-p * 30, -30, 30), r.angleZ = ke(-h * p * 25, -12, 12), r.bodyAngleX = ke(h * 10, -10, 10) * 0.6, r.gazeX = ke(h * 1.4, -1, 1), r.gazeY = ke(-p * 1.4, -1, 1), r.handAngle = ke(h * 4, -5, 5);
    }
    this.mode !== "manual" && (r.breath = this.breathValue(t), n < this.tap.until && (r.fingerTap = Math.max(0, Math.sin((this.tap.until - n) * Math.PI * 3.6)) ** 2));
    let o = null, s = 0;
    if (this.play) {
      const h = jt[this.play.id];
      if (this.play.t += t, this.play.t >= h.dur)
        this.play = null, this.onMotion?.(null);
      else {
        o = {};
        for (const [p, d] of Object.entries(h.tracks))
          o[p] = Rr(d, this.play.t) * (h.idle && Yr.test(p) ? vn.amp : 1);
        s = xt(0, 0.15, this.play.t) * (1 - xt(h.dur - 0.25, h.dur, this.play.t));
        for (const [p, d] of Object.entries(o))
          Tr.has(p) ? r[p] += d : p === "breath" ? r[p] += (d - r[p]) * s : Ir.has(p) || (r[p] = Math.max(r[p], Math.max(0, d)));
      }
    }
    if (this.mode !== "manual" && (r.angleY += r.breath * 1.6), this.armRig?.arms && this.mode !== "manual") {
      const { arms: h, body: p, legs: d } = this.armRig, w = -r.bodyAngleZ / 10 * p.maxRoll + (d ? d.tilt * (1 - (d.spine ?? 0.7)) * r.weightShift : 0), a = ke(t, 0, 0.05), g = Math.ceil(a * 240);
      for (let A = 0; A < g; A++) {
        const k = a / g;
        this.armVelocity += (100 * (-w * 0.65 - this.armFollow) - 18 * this.armVelocity) * k, this.armFollow += this.armVelocity * k;
      }
      const x = (h.swing ?? mt.swing) * Math.PI / 180, b = h.inward ?? mt.inward;
      for (const [A, k] of [["L", 1], ["R", -1]]) {
        const N = k * this.armFollow, $ = x * (N < 0 ? b : 1);
        r[`armSwing${A}`] = ke(($ > 0 ? N / $ : 0) + (r.breath - 0.5) * 0.06, -1, 1), r[`elbowBend${A}`] = r.breath * 0.025;
      }
    }
    const i = Bn[this.expr].p, u = ["eyeOpen", "eyeOpenL", "eyeSmileL", "eyeSmile", "mouthOpen", "mouthForm", "blush", "browY", "browAngle", "gx", "gy"], y = {
      eyeOpen: i.eyeOpen ?? 1,
      eyeOpenL: i.eyeOpenL ?? i.eyeOpen ?? 1,
      eyeSmileL: i.eyeSmileL ?? i.eyeSmile ?? 0,
      eyeSmile: i.eyeSmile ?? 0,
      mouthOpen: i.mouthOpen ?? 0,
      mouthForm: i.mouthForm ?? 0,
      blush: i.blush ?? 0,
      browY: i.browY ?? 0,
      browAngle: i.browAngle ?? 0,
      gx: i.glance?.[0] ?? 0,
      gy: i.glance?.[1] ?? 0
    }, v = 1 - Math.exp(-t * 9);
    for (const h of u)
      this.exprMix[h] === void 0 && (this.exprMix[h] = y[h]), this.exprMix[h] += (y[h] - this.exprMix[h]) * v;
    const m = this.exprMix, l = {};
    for (const h of bt) {
      const p = h.id;
      if (this.mode === "manual" && !o) {
        l[p] = r[p], this.cur[p] = r[p], this.vel[p] = 0;
        continue;
      }
      let [d, w] = Nr[p] ?? [120, 0.95];
      o && /^angle|^body/.test(p) && (jt[this.play?.id ?? ""]?.idle ? (d *= vn.stiff, w = 0.8) : /^angle/.test(p) && (d *= 4.5, w = 0.75));
      const a = 2 * Math.sqrt(d) * w;
      this.vel[p] += (d * (r[p] - this.cur[p]) - a * this.vel[p]) * t, this.cur[p] += this.vel[p] * t, l[p] = this.cur[p];
    }
    let c = 1;
    if (this.mode !== "manual" ? (c = this.blinkValue(t), l.eyeROpen = m.eyeOpen * c, l.eyeLOpen = m.eyeOpenL * c, l.eyeSmile = m.eyeSmile, l.eyeSmileL = m.eyeSmileL, l.mouthOpen = m.mouthOpen, l.mouthForm = m.mouthForm, l.blush = m.blush, l.browY = m.browY + (l.angleY > 0 ? l.angleY / 60 : 0) - (1 - c) * 0.18, l.browAngle = m.browAngle, l.gazeX = ke(l.gazeX + m.gx, -1, 1), l.gazeY = ke(l.gazeY + m.gy, -1, 1)) : l.eyeSmileL = l.eyeSmile, o) {
      const h = (d, w) => {
        l[d] += (w - l[d]) * s;
      }, p = (d) => Math.min(1.3, Math.max(0, d));
      "eyeOpen" in o && (h("eyeROpen", p(o.eyeOpen) * c), "eyeOpenL" in o || h("eyeLOpen", p(o.eyeOpen) * c)), "eyeOpenL" in o && h("eyeLOpen", p(o.eyeOpenL) * c), "eyeSmile" in o && (h("eyeSmile", o.eyeSmile), "eyeSmileL" in o || h("eyeSmileL", o.eyeSmile)), "eyeSmileL" in o && h("eyeSmileL", o.eyeSmileL);
      for (const d of ["mouthOpen", "mouthForm", "blush", "browY", "browAngle"])
        d in o && h(d, d === "mouthOpen" || d === "blush" ? Math.max(0, o[d]) : o[d]);
    }
    const f = this.speechMouth(t);
    return f ? (this.lipOpen = f[0], this.lipForm = f[1]) : this.lipOpen !== null && !this.speaking && !this.kana && (this.lipOpen = null), this.lipOpen !== null && (l.mouthOpen = Math.max(l.mouthOpen * 0.3, this.lipOpen), l.mouthForm = ke(this.lipForm, -1, 1)), this.P = l, l;
  }
}
const Ot = {
  neutral: "normal",
  smile: "smile",
  shy: "shy",
  surprise: "surprise",
  halfLidded: "jito",
  angry: "angryTalk",
  sad: "sadTalk",
  wink: "wink"
}, Cr = { sad: { pitch: -6, gy: -0.45 } }, lt = (e, t, n) => Math.max(t, Math.min(n, e)), ct = Object.freeze({ eyeOpen: 1, eyeOpenL: 1, eyeSmile: 0, eyeSmileL: 0, blush: 0, browY: 0, browAngle: 0, mouthOpen: 0, mouthForm: 0, gx: 0, gy: 0, pitch: 0 });
function Dr(e, t = {}) {
  const n = Bn[Ot[e]]?.p ?? {}, r = Cr[e] ?? {}, o = e === "neutral" ? void 0 : t[e]?.mouthOpen;
  return {
    eyeOpen: n.eyeOpen ?? 1,
    eyeOpenL: n.eyeOpenL ?? n.eyeOpen ?? 1,
    eyeSmile: n.eyeSmile ?? 0,
    eyeSmileL: n.eyeSmileL ?? n.eyeSmile ?? 0,
    blush: n.blush ?? 0,
    browY: n.browY ?? 0,
    browAngle: n.browAngle ?? 0,
    mouthOpen: o ?? n.mouthOpen ?? 0,
    mouthForm: n.mouthForm ?? 0,
    gx: n.glance?.[0] ?? 0,
    gy: r.gy ?? n.glance?.[1] ?? 0,
    pitch: r.pitch ?? 0
  };
}
function Pr(e, t) {
  const n = { ...e };
  return n.eyeROpen = (e.eyeROpen ?? 1) * t.eyeOpen, n.eyeLOpen = (e.eyeLOpen ?? 1) * t.eyeOpenL, n.eyeSmile = Math.max(e.eyeSmile ?? 0, t.eyeSmile), n.eyeSmileL = Math.max(e.eyeSmileL ?? e.eyeSmile ?? 0, t.eyeSmileL), n.blush = Math.max(e.blush ?? 0, t.blush), n.browY = lt((e.browY ?? 0) + t.browY, -1, 1), n.browAngle = lt((e.browAngle ?? 0) + t.browAngle, -1, 1), n.mouthOpen = Math.max(e.mouthOpen ?? 0, t.mouthOpen), t.mouthOpen > (e.mouthOpen ?? 0) && (n.mouthForm = t.mouthForm), n.gazeX = lt((e.gazeX ?? 0) + t.gx, -1, 1), n.gazeY = lt((e.gazeY ?? 0) + t.gy, -1, 1), n.angleY = lt((e.angleY ?? 0) + t.pitch, -30, 30), n;
}
class Hr {
  /** @type {keyof typeof OVERLAY_EXPRESSIONS} */
  name = "neutral";
  mix = { ...ct };
  /** @param {Record<string, { mouthOpen?: number }>} [settings] parsed per-expression settings */
  constructor(t = {}) {
    this.settings = t;
  }
  /** @param {string} name */
  set(t) {
    this.name = Object.hasOwn(Ot, t) ? (
      /** @type {keyof typeof OVERLAY_EXPRESSIONS} */
      t
    ) : "neutral";
  }
  /** True while an expression is shown or still fading out. */
  get active() {
    return this.name !== "neutral" || Object.keys(ct).some((t) => Math.abs(this.mix[t] - ct[t]) > 1e-3);
  }
  apply(t, n) {
    if (!this.active)
      return this.mix = { ...ct }, t;
    const r = Dr(this.name, this.settings), o = 1 - Math.exp(-Math.max(0, n) * 12);
    for (const s of Object.keys(ct)) this.mix[s] += (r[s] - this.mix[s]) * o;
    return Pr(t, this.mix);
  }
}
const xn = (e) => !!e && typeof e == "object" && !Array.isArray(e);
function on(e) {
  if (!xn(e)) throw new TypeError("expressions: expected an object");
  const t = {};
  for (const [n, r] of Object.entries(e)) {
    if (n === "neutral" || !Object.hasOwn(Ot, n)) continue;
    if (!xn(r)) throw new TypeError(`expressions.${n}: expected an object`);
    const o = {}, s = r.mouthOpen;
    if (s !== void 0) {
      if (typeof s != "number" || !Number.isFinite(s) || s < 0 || s > 1)
        throw new RangeError(`expressions.${n}.mouthOpen: expected 0–1`);
      o.mouthOpen = s;
    }
    t[n] = o;
  }
  return t;
}
function Vr(e = {}, t = {}) {
  const n = {};
  for (const r of /* @__PURE__ */ new Set([...Object.keys(e), ...Object.keys(t)]))
    n[r] = { ...e[r], ...t[r] };
  return n;
}
const Mn = ["ball", "low", "crease", "lash"], Ut = /* @__PURE__ */ new Map(), Bt = /* @__PURE__ */ new Map();
async function $t(e) {
  return Bt.has(e) || Bt.set(e, fetch(e).then((t) => {
    if (!t.ok) throw new Error(`failed to load ${e}`);
    return t.json();
  })), Bt.get(e);
}
function Yt(e) {
  if (Ut.has(e)) return Ut.get(e);
  const t = new Promise((n, r) => {
    const o = new Image();
    o.onload = () => n(o), o.onerror = () => r(new Error(`failed to load ${e}`)), o.src = e;
  });
  return Ut.set(e, t), t;
}
function $n(e, t) {
  const n = document.createElement("canvas");
  n.width = e.width, n.height = e.height;
  const r = n.getContext("2d");
  r.drawImage(e, 0, 0);
  const o = r.getImageData(0, 0, n.width, n.height).data, s = new Uint8Array(n.width * n.height);
  for (let i = 0; i < s.length; i++) s[i] = o[i * 4 + t];
  return s;
}
const We = (e) => $n(e, 3);
function Zr(e, [t, n, r, o]) {
  const s = document.createElement("canvas");
  return s.width = r, s.height = o, s.getContext("2d").drawImage(e, t, n, r, o, 0, 0, r, o), s;
}
function Wr(e, t) {
  const [n, r] = e.t.pivot, o = e.dir, s = e.pts, i = (f, h, p) => {
    const d = Math.min(1, Math.max(0, (p - f) / (h - f)));
    return d * d * (3 - 2 * d);
  }, u = Math.cos(e.phi[0]), y = Math.sin(e.phi[0]), v = Math.cos(e.phi[1]), m = Math.sin(e.phi[1]), l = t.rest, c = t.pos;
  for (let f = 0; f < l.length; f += 2) {
    const h = l[f] - n, p = l[f + 1] - r, d = h * o[0] + p * o[1], w = s[0][0] + h * u - p * y, a = s[0][1] + h * y + p * u, g = h - o[0] * e.L1, x = p - o[1] * e.L1, b = s[1][0] + g * v - x * m, A = s[1][1] + g * m + x * v, k = i(e.L1 * 0.55, e.L1 * 1.35, d);
    c[f] = w + (b - w) * k, c[f + 1] = a + (A - a) * k;
  }
}
async function Gr(e, t) {
  if (!t.assets && t.assetsBase === void 0)
    throw new Error("createMeshAvatar requires assets or assetsBase.");
  const n = t.rig, r = tr(n), {
    IMG: o,
    EYES: s,
    baseWeights: i,
    deformBase: u,
    eyePartY: y,
    eyePartAlpha: v,
    handWeights: m,
    handFrame: l,
    deformHand: c,
    TASSELS: f
  } = r, { Renderer: h, buildGrid: p } = dr(r, n), { Physics: d } = gr(r, n), { Cloth: w } = Mr(r, n), a = n.cloth ?? [], { createSprites: g } = Ar(r, n), x = (t.assetsBase ?? "").replace(/\/?$/, "/"), b = (E, T) => {
    if (t.assets) {
      if (!t.assets[E]) throw new Error(`Missing project asset: ${E}`);
      return t.assets[E];
    }
    return `${x}${E}${T === void 0 ? "" : `?b=${T}`}`;
  }, A = await $t(b("layers.json")), N = [a.length ? "base_cloth" : "base", ...n.hand ? ["hand"] : [], ...f.map((E) => E.name), ...a.map((E) => `cloth_${E.name}`), ...[0, 1].flatMap((E) => Mn.map((T) => `eye${E}_${T}`)), "hairmask"], $ = Object.fromEntries(await Promise.all(N.map(async (E) => [E, await Yt(b(`${E}.png`, A.build))])));
  a.length && ($.base = $.base_cloth);
  const Y = $n($.hairmask, 0), D = (E, T) => Y[Math.min(o.h - 1, Math.max(0, Math.round(T))) * o.w + Math.min(o.w - 1, Math.max(0, Math.round(E)))] / 255, R = new h(e, { padTop: t.padTop ?? n.view.padTop, padSide: t.padSide ?? n.view.padSide, fit: t.fit }), L = { base: [0, 0, o.w, o.h], ...A.layers }, C = new w(), X = (E) => {
    const T = `cloth_${E.name}`, J = p(L[T], n.mesh.clothCell ?? 8, We($[T]), $[T].width);
    C.attach(E.name, J), R.addLayer(T, $[T], J);
  };
  a.filter((E) => E.behind).forEach(X);
  const U = p(L.base, n.mesh.baseCell, We($.base), $.base.width, n.mesh.fine), P = [];
  for (let E = 0; E < U.rest.length / 2; E++) {
    const T = U.rest[E * 2], J = U.rest[E * 2 + 1];
    P.push(i(T, J, D(T, J)));
  }
  R.addLayer("base", $.base, U, { face: !0 });
  const I = [];
  s.forEach((E, T) => {
    for (const J of Mn) {
      const ie = `eye${T}_${J}`, ce = p(L[ie], J === "ball" ? n.mesh.eyeBallCell : n.mesh.eyeCell, We($[ie]), $[ie].width), ye = [];
      for (let Ee = 0; Ee < ce.rest.length / 2; Ee++) ye.push(i(ce.rest[Ee * 2], ce.rest[Ee * 2 + 1], 0));
      const xe = R.addLayer(ie, $[ie], ce, { eyeBall: J === "ball" ? T : void 0 });
      I.push({ e: E, eye: T, part: J, mesh: ce, W: ye, layer: xe });
    }
  });
  let re = null;
  try {
    {
      const E = await $t(b("sprites/sprites.json")), T = Object.fromEntries(await Promise.all(Object.keys(E.layers).map(async (J) => [J, await Yt(b(`sprites/${J}.png`, E.build))])));
      re = g(R, E, T, p, We);
    }
  } catch (E) {
    console.warn("eye / mouth sprites not loaded:", E);
  }
  a.filter((E) => !E.behind).forEach(X);
  let Q = null;
  try {
    const E = await $t(b("overlays/overlays.json")), T = Object.fromEntries(await Promise.all(E.overlays.map(async (J) => [J.name, await Yt(b(`overlays/${J.file}`))])));
    Q = Or(R, E, T, p, We, i, n.mesh.spriteCell, o.w, o.h, Zr);
  } catch (E) {
    t.assets?.["overlays/overlays.json"] && console.warn("overlay layers not loaded:", E);
  }
  const q = f.map((E) => {
    const T = p(L[E.name], n.mesh.tasselCell, We($[E.name]), $[E.name].width);
    return R.addLayer(E.name, $[E.name], T);
  }), B = n.hand ? p(L.hand, n.mesh.handCell, We($.hand), $.hand.width) : { rest: [], pos: [] }, G = [];
  for (let E = 0; E < B.rest.length / 2; E++) G.push(m(B.rest[E * 2], B.rest[E * 2 + 1]));
  n.hand && R.addLayer("hand", $.hand, B);
  const oe = new d(), Z = new zr(n.view.gazeCenter ?? [n.head.cx, n.head.cy], !!n.legs, n.arms ? n : null);
  t.lipSync !== void 0 && Z.setLipSync(t.lipSync);
  const te = /* @__PURE__ */ new Set();
  Z.onMotion = (E) => {
    for (const T of te) T(E);
  };
  let se = {}, V = 1, M = {}, S = {};
  const O = new Hr(t.expressions === void 0 ? void 0 : on(t.expressions));
  let _ = !0;
  const j = [0, 0];
  function H(E) {
    const T = { ...Z.update(E) };
    for (const [ce, ye] of Object.entries(se)) {
      const xe = V * (M[ce] ?? 1);
      T[ce] = xe === 1 ? ye : (T[ce] ?? 0) + (ye - (T[ce] ?? 0)) * xe;
    }
    Z.lipOpen !== null && (T.mouthOpen = Z.P.mouthOpen, (!t.preserveMouthForm || se.mouthForm === void 0) && (T.mouthForm = Z.P.mouthForm));
    const J = O.apply(T, E), ie = _ ? J : T;
    return S = ie, ie;
  }
  function F(E) {
    const T = H(E), J = oe.step(T, E), ie = U.pos, ce = U.rest;
    for (let ee = 0; ee < P.length; ee++)
      u(ce[ee * 2], ce[ee * 2 + 1], P[ee], T, J, j), ie[ee * 2] = j[0], ie[ee * 2 + 1] = j[1];
    const ye = (ee, le) => re?.eyesDrawn[le] ? 1 : ee;
    for (const ee of I) {
      const le = ye(ee.eye === 0 ? T.eyeROpen : T.eyeLOpen, ee.eye), _e = ee.eye === 0 ? T.eyeSmile : T.eyeSmileL ?? T.eyeSmile;
      ee.layer.alpha = v(ee.part, le, _e);
      const Oe = ee.mesh.rest, Te = ee.mesh.pos;
      for (let be = 0; be < ee.W.length; be++) {
        const Ue = Oe[be * 2], Ze = Oe[be * 2 + 1];
        u(Ue, y(ee.e, ee.part, Ue, Ze, le, _e), ee.W[be], T, J, j), Te[be * 2] = j[0], Te[be * 2 + 1] = j[1];
      }
    }
    const xe = re?.update(T, J, E, Er(O.name, Z.mode === "manual" ? null : Z.expr));
    if (xe) for (const ee of I) xe.eyes[ee.eye] && (ee.layer.alpha = 0);
    Q?.update(T, J, u, j);
    const Ee = B.pos, ve = B.rest, pe = l(T);
    for (let ee = 0; ee < G.length; ee++)
      c(ve[ee * 2], ve[ee * 2 + 1], G[ee], T, pe, j), Ee[ee * 2] = j[0], Ee[ee * 2 + 1] = j[1];
    oe.chains.forEach((ee, le) => Wr(ee, q[le].mesh)), a.length && (C.step(T, E, J), C.deform());
    const fe = n.view.irisTravel ?? 7;
    R.draw({
      angleX: T.angleX,
      angleY: T.angleY,
      angleZ: T.angleZ,
      eyes: [
        ye(T.eyeROpen, 0),
        T.eyeSmile,
        T.gazeX * fe,
        -T.gazeY * fe * 0.6,
        ye(T.eyeLOpen, 1),
        T.eyeSmileL ?? T.eyeSmile,
        T.gazeX * fe * 0.85,
        -T.gazeY * fe * 0.6
      ],
      // with sprites the drawn mouths replace the shader-painted one
      mouthOpen: xe?.mouthDrawn ? 0 : T.mouthOpen,
      mouthForm: T.mouthForm,
      cheek: T.blush,
      showMesh: !1,
      originalAlpha: 0,
      joints: []
    });
  }
  let z = 0, W = performance.now(), K = !1;
  const ne = (E) => {
    const T = Math.min(0.05, (E - W) / 1e3);
    W = E, F(T), z = requestAnimationFrame(ne);
  };
  return t.manual || (z = requestAnimationFrame(ne)), {
    motions: [
      ...Object.entries(nn).map(([E, T]) => ({ id: E, label: T.label, idle: !1 })),
      ...Object.entries(rn).map(([E, T]) => ({ id: E, label: T.label, idle: !0 }))
    ],
    setParameters(E, T = 1, J = {}) {
      se = { ...E }, V = Math.min(1, Math.max(0, Number(T) || 0)), M = Object.fromEntries(Object.entries(J ?? {}).map(([ie, ce]) => [ie, Math.min(1, Math.max(0, Number(ce) || 0))]));
    },
    getParameters() {
      return { ...S };
    },
    /** 0..1 loudness of the voice being played (e.g. normalised RMS). */
    setVoiceLevel(E) {
      Z.setVoiceLevel(E);
    },
    /** Partial mouth-movement settings; omitted fields retain their current values. */
    setLipSync(E) {
      Z.setLipSync(E);
    },
    /** true while TTS audio is playing: idle motions pause and the head nods along. */
    setSpeaking(E) {
      Z.setSpeaking(E);
    },
    /** AITuber OnAir emotion tag: happy / sad / angry / surprised / relaxed / neutral (or null). */
    setEmotion(E, T) {
      Z.setEmotion(E, T);
    },
    /** Live expression layered over tracking (see OVERLAY_EXPRESSIONS); 'neutral' clears it. */
    // parameters:false selects drawn expression sprites without changing numeric parameters.
    setExpression(E, { parameters: T = !0 } = {}) {
      O.set(E), _ = T;
    },
    /** Show the named overlay layers (built/overlays/overlays.json) and hide the others. */
    setOverlays(E) {
      Q?.set(E);
    },
    getExpression() {
      return { name: O.name, active: O.active };
    },
    /** How much the head moves with the voice while speaking (1 = default, calmer below). */
    setTalkGain(E) {
      Z.talkGain = Math.max(0, Number(E) || 0);
    },
    /** Play a motion or idle motion by id (see `motions`). */
    play(E) {
      Z.hasMotion(E) && Z.playMotion(E);
    },
    /** Move the mouth through the vowels of kana text (no audio; for previews). */
    speakKana(E, T) {
      Z.speakKana(String(E ?? ""), T);
    },
    holdMouth(E) {
      Z.holdMouth(E);
    },
    stopLipSync() {
      Z.stopLipSync();
    },
    getLipSyncState() {
      return Z.getLipSyncState();
    },
    setAutoIdle(E) {
      Z.autoIdle = !!E;
    },
    setLighting(E) {
      R.setLighting(E);
    },
    getLightingStats() {
      return { ...R.lightingStats };
    },
    setAutoMotion(E) {
      Z.autoMotion = !!E;
    },
    /** Hair / tassel sway multiplier (1 = default). */
    setSwayGain(E) {
      oe.gain = E, C.gain = E;
    },
    setClothTuning(E, T) {
      C.setTuning(E, T);
    },
    /** Called with the motion id when a motion starts and with null when it ends. */
    onMotion(E) {
      return te.add(E), () => te.delete(E);
    },
    /** Advance the simulation by `sec` and draw (for tests / hidden tabs). */
    advance(E, T = 60) {
      if (!K)
        if (E === 0) F(0);
        else for (let J = 0; J < Math.round(E * T); J++) F(1 / T);
    },
    /** Update motion and lip sync without drawing a hidden preview. */
    advanceParameters(E) {
      K || H(E);
    },
    destroy() {
      K || (K = !0, cancelAnimationFrame(z), te.clear(), R.destroy());
    }
  };
}
const So = Object.keys(Ot);
async function qr(e, t) {
  return Gr(e, { ...t, rig: en(t.rig) });
}
function nt(e) {
  if (!e || typeof e != "object" || Array.isArray(e))
    throw new Error("avatar.json: expected an object");
  const t = e, n = [];
  t.format !== "mesh-avatar" && n.push('avatar.json.format: expected "mesh-avatar"'), t.version !== 1 && n.push(`avatar.json.version: unsupported version ${JSON.stringify(t.version) ?? "missing"} (expected 1)`), (typeof t.name != "string" || !t.name.trim()) && n.push("avatar.json.name: expected a non-empty string");
  const r = { format: "mesh-avatar", version: 1, name: t.name };
  for (const o of ["author", "license", "thumbnail", "source"])
    t[o] !== void 0 && (typeof t[o] != "string" ? n.push(`avatar.json.${o}: expected a string`) : r[o] = t[o]);
  if (t.studio !== void 0) {
    const o = t.studio;
    !o || typeof o != "object" || Array.isArray(o) || !("version" in o) || typeof o.version != "string" || !o.version.trim() ? n.push("avatar.json.studio.version: expected a non-empty string") : r.studio = { version: o.version };
  }
  if (t.lipSync !== void 0)
    try {
      r.lipSync = tn(t.lipSync);
    } catch (o) {
      n.push(`avatar.json.lipSync: ${o instanceof Error ? o.message : String(o)}`);
    }
  if (t.expressions !== void 0)
    try {
      r.expressions = on(t.expressions);
    } catch (o) {
      n.push(`avatar.json.expressions: ${o instanceof Error ? o.message : String(o)}`);
    }
  if (n.length) throw new Error(n.join(`
`));
  return r;
}
function Yn(e) {
  return nt({ format: "mesh-avatar", version: 1, name: e });
}
const Mt = (e) => !!e && typeof e == "object" && !Array.isArray(e), Ge = (e, t) => Array.isArray(e) && e.length === t && e.every((n) => typeof n == "number" && Number.isFinite(n)), It = (e, t) => Object.hasOwn(e, t);
function In(e) {
  const t = [];
  function n(f, h = !0) {
    if (!It(e, f)) {
      h && t.push(`${f}: missing file`);
      return;
    }
    const p = e[f];
    if (!(p instanceof Uint8Array)) {
      t.push(`${f}: JSON bytes are required`);
      return;
    }
    let d;
    try {
      d = JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(p));
    } catch {
      t.push(`${f}: invalid UTF-8 JSON`);
      return;
    }
    if (!Mt(d)) {
      t.push(`${f}: expected an object`);
      return;
    }
    return d;
  }
  function r(f, h, p = !0) {
    return f.version === 1 || p && f.version === void 0 ? !0 : (t.push(`${h}.version: unsupported version ${JSON.stringify(f.version) ?? "missing"} (expected 1)`), !1);
  }
  function o(f) {
    if (!It(e, f)) {
      t.push(`${f}: missing file`);
      return;
    }
    const h = e[f], p = h instanceof Uint8Array ? h.byteLength : h?.size;
    (!Number.isSafeInteger(p) || p <= 0) && t.push(`${f}: expected a non-empty file`);
  }
  function s(f, h, p, d) {
    if (!Mt(f)) {
      t.push(`${h}.layers: expected a layer rectangle map`);
      return;
    }
    for (const [w, a] of Object.entries(f)) {
      const g = `${h}.layers.${w}`;
      if (!/^[A-Za-z0-9_-]+$/.test(w)) {
        t.push(`${g}: expected a safe layer name (letters, digits, hyphens or underscores)`);
        continue;
      }
      !Ge(a, 4) || !a.every(Number.isInteger) || a[0] < 0 || a[1] < 0 || a[2] <= 0 || a[3] <= 0 ? t.push(`${g}: expected [x, y, width, height] with non-negative integer origins and positive integer dimensions`) : d && (a[0] + a[2] > d[0] || a[1] + a[3] > d[1]) && t.push(`${g}: rectangle must stay inside the image`), o(`${p}/${w}.png`);
    }
    return f;
  }
  function i(f, h) {
    (typeof f.build != "string" || !f.build.trim()) && t.push(`${h}.build: expected a non-empty string`);
  }
  const u = n("avatar.json", !1);
  if (u)
    try {
      nt(u);
    } catch (f) {
      t.push(f.message);
    }
  const y = n("rig.json");
  let v;
  if (y && r(y, "rig.json", !1)) {
    const f = Ln(y);
    t.push(...f.map((h) => `rig.json: ${h}`)), f.length || (v = y);
  }
  o("built/base.png"), o("built/hairmask.png"), v?.cloth?.length && o("built/base_cloth.png");
  const m = n("built/layers.json");
  if (m && r(m, "built/layers.json")) {
    i(m, "built/layers.json");
    let f;
    !Ge(m.size, 2) || !m.size.every((p) => Number.isInteger(p) && p > 0) ? t.push("built/layers.json.size: expected [width, height] with positive integer dimensions") : (f = m.size, v && (f[0] !== v.image.width || f[1] !== v.image.height) && t.push("built/layers.json.size: must match rig.json.image"));
    const h = s(m.layers, "built/layers.json", "built", f);
    if (v && h) {
      const p = [
        ...v.eyes.flatMap((d, w) => ["ball", "low", "crease", "lash"].map((a) => `eye${w}_${a}`)),
        ...v.hand ? ["hand"] : [],
        ...(v.accessories ?? []).map((d) => d.name),
        ...(v.cloth ?? []).map((d) => `cloth_${d.name}`)
      ];
      for (const d of p) It(h, d) || t.push(`built/layers.json.layers.${d}: missing required layer`);
    }
    !Array.isArray(m.eyes) || m.eyes.length !== 2 ? t.push("built/layers.json.eyes: expected two eye curves") : m.eyes.forEach((p, d) => {
      const w = `built/layers.json.eyes[${d}]`;
      if (!Mt(p)) {
        t.push(`${w}: expected an object`);
        return;
      }
      Ge([p.x0, p.x1], 2) && p.x0 < p.x1 || t.push(`${w}: expected finite x0 < x1`);
      for (const g of ["top", "bot"])
        Ge(p[g], 24) || t.push(`${w}.${g}: expected 24 finite numbers`);
      if (Ge(p.top, 24) && Ge(p.bot, 24) && p.top.some((g, x) => g > p.bot[x]) && t.push(`${w}.top: must not exceed bottom curve`), v) for (const g of ["x0", "x1", "top", "bot"]) {
        const x = p[g], b = v.eyes[d][g];
        (Array.isArray(b) ? Ge(x, b.length) && x.every((k, N) => k === b[N]) : x === b) || t.push(`${w}.${g}: must match rig.json.eyes[${d}].${g}`);
      }
    });
  }
  const l = n("built/sprites/sprites.json", !1);
  l && r(l, "built/sprites/sprites.json") && (i(l, "built/sprites/sprites.json"), s(l.layers, "built/sprites/sprites.json", "built/sprites", v ? [v.image.width, v.image.height] : void 0));
  const c = n("built/overlays/overlays.json", !1);
  if (c && r(c, "built/overlays/overlays.json"))
    if (!Array.isArray(c.overlays)) t.push("built/overlays/overlays.json.overlays: expected an array");
    else {
      const f = /* @__PURE__ */ new Set();
      for (const [h, p] of c.overlays.entries()) {
        const d = `built/overlays/overlays.json.overlays[${h}]`;
        if (!Mt(p) || typeof p.name != "string" || !/^[A-Za-z0-9_-]+$/.test(p.name) || typeof p.file != "string" || !/^[A-Za-z0-9_-]+\.png$/.test(p.file)) {
          t.push(`${d}: expected { name, file } with safe names`);
          continue;
        }
        f.has(p.name) && t.push(`${d}.name: duplicate overlay name`), f.add(p.name), o(`built/overlays/${p.file}`);
      }
    }
  return t;
}
var ge = Uint8Array, Le = Uint16Array, sn = Int32Array, Tt = new ge([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]), Rt = new ge([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]), Ht = new ge([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]), Nn = function(e, t) {
  for (var n = new Le(31), r = 0; r < 31; ++r)
    n[r] = t += 1 << e[r - 1];
  for (var o = new sn(n[30]), r = 1; r < 30; ++r)
    for (var s = n[r]; s < n[r + 1]; ++s)
      o[s] = s - n[r] << 5 | r;
  return { b: n, r: o };
}, Xn = Nn(Tt, 2), zn = Xn.b, Vt = Xn.r;
zn[28] = 258, Vt[258] = 28;
var Cn = Nn(Rt, 0), Jr = Cn.b, An = Cn.r, Zt = new Le(32768);
for (var me = 0; me < 32768; ++me) {
  var He = (me & 43690) >> 1 | (me & 21845) << 1;
  He = (He & 52428) >> 2 | (He & 13107) << 2, He = (He & 61680) >> 4 | (He & 3855) << 4, Zt[me] = ((He & 65280) >> 8 | (He & 255) << 8) >> 1;
}
var Ne = (function(e, t, n) {
  for (var r = e.length, o = 0, s = new Le(t); o < r; ++o)
    e[o] && ++s[e[o] - 1];
  var i = new Le(t);
  for (o = 1; o < t; ++o)
    i[o] = i[o - 1] + s[o - 1] << 1;
  var u;
  if (n) {
    u = new Le(1 << t);
    var y = 15 - t;
    for (o = 0; o < r; ++o)
      if (e[o])
        for (var v = o << 4 | e[o], m = t - e[o], l = i[e[o] - 1]++ << m, c = l | (1 << m) - 1; l <= c; ++l)
          u[Zt[l] >> y] = v;
  } else
    for (u = new Le(r), o = 0; o < r; ++o)
      e[o] && (u[o] = Zt[i[e[o] - 1]++] >> 15 - e[o]);
  return u;
}), Ve = new ge(288);
for (var me = 0; me < 144; ++me)
  Ve[me] = 8;
for (var me = 144; me < 256; ++me)
  Ve[me] = 9;
for (var me = 256; me < 280; ++me)
  Ve[me] = 7;
for (var me = 280; me < 288; ++me)
  Ve[me] = 8;
var dt = new ge(32);
for (var me = 0; me < 32; ++me)
  dt[me] = 5;
var Kr = /* @__PURE__ */ Ne(Ve, 9, 0), Qr = /* @__PURE__ */ Ne(Ve, 9, 1), eo = /* @__PURE__ */ Ne(dt, 5, 0), to = /* @__PURE__ */ Ne(dt, 5, 1), Nt = function(e) {
  for (var t = e[0], n = 1; n < e.length; ++n)
    e[n] > t && (t = e[n]);
  return t;
}, Be = function(e, t, n) {
  var r = t / 8 | 0;
  return (e[r] | e[r + 1] << 8) >> (t & 7) & n;
}, Xt = function(e, t) {
  var n = t / 8 | 0;
  return (e[n] | e[n + 1] << 8 | e[n + 2] << 16) >> (t & 7);
}, an = function(e) {
  return (e + 7) / 8 | 0;
}, gt = function(e, t, n) {
  return (t == null || t < 0) && (t = 0), (n == null || n > e.length) && (n = e.length), new ge(e.subarray(t, n));
}, no = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  // determined by compression function
  "no callback",
  "invalid UTF-8 data",
  "extra field too long",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data"
  // determined by unknown compression method
], Ae = function(e, t, n) {
  var r = new Error(t || no[e]);
  if (r.code = e, Error.captureStackTrace && Error.captureStackTrace(r, Ae), !n)
    throw r;
  return r;
}, ro = function(e, t, n, r) {
  var o = e.length, s = r ? r.length : 0;
  if (!o || t.f && !t.l)
    return n || new ge(0);
  var i = !n, u = i || t.i != 2, y = t.i;
  i && (n = new ge(o * 3));
  var v = function(O) {
    var _ = n.length;
    if (O > _) {
      var j = new ge(Math.max(_ * 2, O));
      j.set(n), n = j;
    }
  }, m = t.f || 0, l = t.p || 0, c = t.b || 0, f = t.l, h = t.d, p = t.m, d = t.n, w = o * 8;
  do {
    if (!f) {
      m = Be(e, l, 1);
      var a = Be(e, l + 1, 3);
      if (l += 3, a)
        if (a == 1)
          f = Qr, h = to, p = 9, d = 5;
        else if (a == 2) {
          var A = Be(e, l, 31) + 257, k = Be(e, l + 10, 15) + 4, N = A + Be(e, l + 5, 31) + 1;
          l += 14;
          for (var $ = new ge(N), Y = new ge(19), D = 0; D < k; ++D)
            Y[Ht[D]] = Be(e, l + D * 3, 7);
          l += k * 3;
          for (var R = Nt(Y), L = (1 << R) - 1, C = Ne(Y, R, 1), D = 0; D < N; ) {
            var X = C[Be(e, l, L)];
            l += X & 15;
            var g = X >> 4;
            if (g < 16)
              $[D++] = g;
            else {
              var U = 0, P = 0;
              for (g == 16 ? (P = 3 + Be(e, l, 3), l += 2, U = $[D - 1]) : g == 17 ? (P = 3 + Be(e, l, 7), l += 3) : g == 18 && (P = 11 + Be(e, l, 127), l += 7); P--; )
                $[D++] = U;
            }
          }
          var I = $.subarray(0, A), re = $.subarray(A);
          p = Nt(I), d = Nt(re), f = Ne(I, p, 1), h = Ne(re, d, 1);
        } else
          Ae(1);
      else {
        var g = an(l) + 4, x = e[g - 4] | e[g - 3] << 8, b = g + x;
        if (b > o) {
          y && Ae(0);
          break;
        }
        u && v(c + x), n.set(e.subarray(g, b), c), t.b = c += x, t.p = l = b * 8, t.f = m;
        continue;
      }
      if (l > w) {
        y && Ae(0);
        break;
      }
    }
    u && v(c + 131072);
    for (var Q = (1 << p) - 1, q = (1 << d) - 1, B = l; ; B = l) {
      var U = f[Xt(e, l) & Q], G = U >> 4;
      if (l += U & 15, l > w) {
        y && Ae(0);
        break;
      }
      if (U || Ae(2), G < 256)
        n[c++] = G;
      else if (G == 256) {
        B = l, f = null;
        break;
      } else {
        var oe = G - 254;
        if (G > 264) {
          var D = G - 257, Z = Tt[D];
          oe = Be(e, l, (1 << Z) - 1) + zn[D], l += Z;
        }
        var te = h[Xt(e, l) & q], se = te >> 4;
        te || Ae(3), l += te & 15;
        var re = Jr[se];
        if (se > 3) {
          var Z = Rt[se];
          re += Xt(e, l) & (1 << Z) - 1, l += Z;
        }
        if (l > w) {
          y && Ae(0);
          break;
        }
        u && v(c + 131072);
        var V = c + oe;
        if (c < re) {
          var M = s - re, S = Math.min(re, V);
          for (M + c < 0 && Ae(3); c < S; ++c)
            n[c] = r[M + c];
        }
        for (; c < V; ++c)
          n[c] = n[c - re];
      }
    }
    t.l = f, t.p = B, t.b = c, t.f = m, f && (m = 1, t.m = p, t.d = h, t.n = d);
  } while (!m);
  return c != n.length && i ? gt(n, 0, c) : n.subarray(0, c);
}, Ce = function(e, t, n) {
  n <<= t & 7;
  var r = t / 8 | 0;
  e[r] |= n, e[r + 1] |= n >> 8;
}, ht = function(e, t, n) {
  n <<= t & 7;
  var r = t / 8 | 0;
  e[r] |= n, e[r + 1] |= n >> 8, e[r + 2] |= n >> 16;
}, zt = function(e, t) {
  for (var n = [], r = 0; r < e.length; ++r)
    e[r] && n.push({ s: r, f: e[r] });
  var o = n.length, s = n.slice();
  if (!o)
    return { t: Pn, l: 0 };
  if (o == 1) {
    var i = new ge(n[0].s + 1);
    return i[n[0].s] = 1, { t: i, l: 1 };
  }
  n.sort(function(b, A) {
    return b.f - A.f;
  }), n.push({ s: -1, f: 25001 });
  var u = n[0], y = n[1], v = 0, m = 1, l = 2;
  for (n[0] = { s: -1, f: u.f + y.f, l: u, r: y }; m != o - 1; )
    u = n[n[v].f < n[l].f ? v++ : l++], y = n[v != m && n[v].f < n[l].f ? v++ : l++], n[m++] = { s: -1, f: u.f + y.f, l: u, r: y };
  for (var c = s[0].s, r = 1; r < o; ++r)
    s[r].s > c && (c = s[r].s);
  var f = new Le(c + 1), h = Wt(n[m - 1], f, 0);
  if (h > t) {
    var r = 0, p = 0, d = h - t, w = 1 << d;
    for (s.sort(function(A, k) {
      return f[k.s] - f[A.s] || A.f - k.f;
    }); r < o; ++r) {
      var a = s[r].s;
      if (f[a] > t)
        p += w - (1 << h - f[a]), f[a] = t;
      else
        break;
    }
    for (p >>= d; p > 0; ) {
      var g = s[r].s;
      f[g] < t ? p -= 1 << t - f[g]++ - 1 : ++r;
    }
    for (; r >= 0 && p; --r) {
      var x = s[r].s;
      f[x] == t && (--f[x], ++p);
    }
    h = t;
  }
  return { t: new ge(f), l: h };
}, Wt = function(e, t, n) {
  return e.s == -1 ? Math.max(Wt(e.l, t, n + 1), Wt(e.r, t, n + 1)) : t[e.s] = n;
}, En = function(e) {
  for (var t = e.length; t && !e[--t]; )
    ;
  for (var n = new Le(++t), r = 0, o = e[0], s = 1, i = function(y) {
    n[r++] = y;
  }, u = 1; u <= t; ++u)
    if (e[u] == o && u != t)
      ++s;
    else {
      if (!o && s > 2) {
        for (; s > 138; s -= 138)
          i(32754);
        s > 2 && (i(s > 10 ? s - 11 << 5 | 28690 : s - 3 << 5 | 12305), s = 0);
      } else if (s > 3) {
        for (i(o), --s; s > 6; s -= 6)
          i(8304);
        s > 2 && (i(s - 3 << 5 | 8208), s = 0);
      }
      for (; s--; )
        i(o);
      s = 1, o = e[u];
    }
  return { c: n.subarray(0, r), n: t };
}, ut = function(e, t) {
  for (var n = 0, r = 0; r < t.length; ++r)
    n += e[r] * t[r];
  return n;
}, Dn = function(e, t, n) {
  var r = n.length, o = an(t + 2);
  e[o] = r & 255, e[o + 1] = r >> 8, e[o + 2] = e[o] ^ 255, e[o + 3] = e[o + 1] ^ 255;
  for (var s = 0; s < r; ++s)
    e[o + s + 4] = n[s];
  return (o + 4 + r) * 8;
}, Sn = function(e, t, n, r, o, s, i, u, y, v, m) {
  Ce(t, m++, n), ++o[256];
  for (var l = zt(o, 15), c = l.t, f = l.l, h = zt(s, 15), p = h.t, d = h.l, w = En(c), a = w.c, g = w.n, x = En(p), b = x.c, A = x.n, k = new Le(19), N = 0; N < a.length; ++N)
    ++k[a[N] & 31];
  for (var N = 0; N < b.length; ++N)
    ++k[b[N] & 31];
  for (var $ = zt(k, 7), Y = $.t, D = $.l, R = 19; R > 4 && !Y[Ht[R - 1]]; --R)
    ;
  var L = v + 5 << 3, C = ut(o, Ve) + ut(s, dt) + i, X = ut(o, c) + ut(s, p) + i + 14 + 3 * R + ut(k, Y) + 2 * k[16] + 3 * k[17] + 7 * k[18];
  if (y >= 0 && L <= C && L <= X)
    return Dn(t, m, e.subarray(y, y + v));
  var U, P, I, re;
  if (Ce(t, m, 1 + (X < C)), m += 2, X < C) {
    U = Ne(c, f, 0), P = c, I = Ne(p, d, 0), re = p;
    var Q = Ne(Y, D, 0);
    Ce(t, m, g - 257), Ce(t, m + 5, A - 1), Ce(t, m + 10, R - 4), m += 14;
    for (var N = 0; N < R; ++N)
      Ce(t, m + 3 * N, Y[Ht[N]]);
    m += 3 * R;
    for (var q = [a, b], B = 0; B < 2; ++B)
      for (var G = q[B], N = 0; N < G.length; ++N) {
        var oe = G[N] & 31;
        Ce(t, m, Q[oe]), m += Y[oe], oe > 15 && (Ce(t, m, G[N] >> 5 & 127), m += G[N] >> 12);
      }
  } else
    U = Kr, P = Ve, I = eo, re = dt;
  for (var N = 0; N < u; ++N) {
    var Z = r[N];
    if (Z > 255) {
      var oe = Z >> 18 & 31;
      ht(t, m, U[oe + 257]), m += P[oe + 257], oe > 7 && (Ce(t, m, Z >> 23 & 31), m += Tt[oe]);
      var te = Z & 31;
      ht(t, m, I[te]), m += re[te], te > 3 && (ht(t, m, Z >> 5 & 8191), m += Rt[te]);
    } else
      ht(t, m, U[Z]), m += P[Z];
  }
  return ht(t, m, U[256]), m + P[256];
}, oo = /* @__PURE__ */ new sn([65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632]), Pn = /* @__PURE__ */ new ge(0), so = function(e, t, n, r, o, s) {
  var i = s.z || e.length, u = new ge(r + i + 5 * (1 + Math.ceil(i / 7e3)) + o), y = u.subarray(r, u.length - o), v = s.l, m = (s.r || 0) & 7;
  if (t) {
    m && (y[0] = s.r >> 3);
    for (var l = oo[t - 1], c = l >> 13, f = l & 8191, h = (1 << n) - 1, p = s.p || new Le(32768), d = s.h || new Le(h + 1), w = Math.ceil(n / 3), a = 2 * w, g = function(H) {
      return (e[H] ^ e[H + 1] << w ^ e[H + 2] << a) & h;
    }, x = new sn(25e3), b = new Le(288), A = new Le(32), k = 0, N = 0, $ = s.i || 0, Y = 0, D = s.w || 0, R = 0; $ + 2 < i; ++$) {
      var L = g($), C = $ & 32767, X = d[L];
      if (p[C] = X, d[L] = C, D <= $) {
        var U = i - $;
        if ((k > 7e3 || Y > 24576) && (U > 423 || !v)) {
          m = Sn(e, y, 0, x, b, A, N, Y, R, $ - R, m), Y = k = N = 0, R = $;
          for (var P = 0; P < 286; ++P)
            b[P] = 0;
          for (var P = 0; P < 30; ++P)
            A[P] = 0;
        }
        var I = 2, re = 0, Q = f, q = C - X & 32767;
        if (U > 2 && L == g($ - q))
          for (var B = Math.min(c, U) - 1, G = Math.min(32767, $), oe = Math.min(258, U); q <= G && --Q && C != X; ) {
            if (e[$ + I] == e[$ + I - q]) {
              for (var Z = 0; Z < oe && e[$ + Z] == e[$ + Z - q]; ++Z)
                ;
              if (Z > I) {
                if (I = Z, re = q, Z > B)
                  break;
                for (var te = Math.min(q, Z - 2), se = 0, P = 0; P < te; ++P) {
                  var V = $ - q + P & 32767, M = p[V], S = V - M & 32767;
                  S > se && (se = S, X = V);
                }
              }
            }
            C = X, X = p[C], q += C - X & 32767;
          }
        if (re) {
          x[Y++] = 268435456 | Vt[I] << 18 | An[re];
          var O = Vt[I] & 31, _ = An[re] & 31;
          N += Tt[O] + Rt[_], ++b[257 + O], ++A[_], D = $ + I, ++k;
        } else
          x[Y++] = e[$], ++b[e[$]];
      }
    }
    for ($ = Math.max($, D); $ < i; ++$)
      x[Y++] = e[$], ++b[e[$]];
    m = Sn(e, y, v, x, b, A, N, Y, R, $ - R, m), v || (s.r = m & 7 | y[m / 8 | 0] << 3, m -= 7, s.h = d, s.p = p, s.i = $, s.w = D);
  } else {
    for (var $ = s.w || 0; $ < i + v; $ += 65535) {
      var j = $ + 65535;
      j >= i && (y[m / 8 | 0] = v, j = i), m = Dn(y, m + 1, e.subarray($, j));
    }
    s.i = i;
  }
  return gt(u, 0, r + an(m) + o);
}, ao = /* @__PURE__ */ (function() {
  for (var e = new Int32Array(256), t = 0; t < 256; ++t) {
    for (var n = t, r = 9; --r; )
      n = (n & 1 && -306674912) ^ n >>> 1;
    e[t] = n;
  }
  return e;
})(), io = function() {
  var e = -1;
  return {
    p: function(t) {
      for (var n = e, r = 0; r < t.length; ++r)
        n = ao[n & 255 ^ t[r]] ^ n >>> 8;
      e = n;
    },
    d: function() {
      return ~e;
    }
  };
}, lo = function(e, t, n, r, o) {
  if (!o && (o = { l: 1 }, t.dictionary)) {
    var s = t.dictionary.subarray(-32768), i = new ge(s.length + e.length);
    i.set(s), i.set(e, s.length), e = i, o.w = s.length;
  }
  return so(e, t.level == null ? 6 : t.level, t.mem == null ? o.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(e.length))) * 1.5) : 20 : 12 + t.mem, n, r, o);
}, Hn = function(e, t) {
  var n = {};
  for (var r in e)
    n[r] = e[r];
  for (var r in t)
    n[r] = t[r];
  return n;
}, Ie = function(e, t) {
  return e[t] | e[t + 1] << 8;
}, je = function(e, t) {
  return (e[t] | e[t + 1] << 8 | e[t + 2] << 16 | e[t + 3] << 24) >>> 0;
}, Ct = function(e, t) {
  return je(e, t) + je(e, t + 4) * 4294967296;
}, we = function(e, t, n) {
  for (; n; ++t)
    e[t] = n, n >>>= 8;
};
function co(e, t) {
  return lo(e, t || {}, 0, 0);
}
function ho(e, t) {
  return ro(e, { i: 2 }, t && t.out, t && t.dictionary);
}
var Vn = function(e, t, n, r) {
  for (var o in e) {
    var s = e[o], i = t + o, u = r;
    Array.isArray(s) && (u = Hn(r, s[1]), s = s[0]), ArrayBuffer.isView(s) ? n[i] = [s, u] : (n[i += "/"] = [new ge(0), u], Vn(s, i, n, r));
  }
}, On = typeof TextEncoder < "u" && /* @__PURE__ */ new TextEncoder(), Gt = typeof TextDecoder < "u" && /* @__PURE__ */ new TextDecoder(), uo = 0;
try {
  Gt.decode(Pn, { stream: !0 }), uo = 1;
} catch {
}
var fo = function(e) {
  for (var t = "", n = 0; ; ) {
    var r = e[n++], o = (r > 127) + (r > 223) + (r > 239);
    if (n + o > e.length)
      return { s: t, r: gt(e, n - 1) };
    o ? o == 3 ? (r = ((r & 15) << 18 | (e[n++] & 63) << 12 | (e[n++] & 63) << 6 | e[n++] & 63) - 65536, t += String.fromCharCode(55296 | r >> 10, 56320 | r & 1023)) : o & 1 ? t += String.fromCharCode((r & 31) << 6 | e[n++] & 63) : t += String.fromCharCode((r & 15) << 12 | (e[n++] & 63) << 6 | e[n++] & 63) : t += String.fromCharCode(r);
  }
};
function Tn(e, t) {
  var n;
  if (On)
    return On.encode(e);
  for (var r = e.length, o = new ge(e.length + (e.length >> 1)), s = 0, i = function(v) {
    o[s++] = v;
  }, n = 0; n < r; ++n) {
    if (s + 5 > o.length) {
      var u = new ge(s + 8 + (r - n << 1));
      u.set(o), o = u;
    }
    var y = e.charCodeAt(n);
    y < 128 || t ? i(y) : y < 2048 ? (i(192 | y >> 6), i(128 | y & 63)) : y > 55295 && y < 57344 ? (y = 65536 + (y & 1047552) | e.charCodeAt(++n) & 1023, i(240 | y >> 18), i(128 | y >> 12 & 63), i(128 | y >> 6 & 63), i(128 | y & 63)) : (i(224 | y >> 12), i(128 | y >> 6 & 63), i(128 | y & 63));
  }
  return gt(o, 0, s);
}
function mo(e, t) {
  if (t) {
    for (var n = "", r = 0; r < e.length; r += 16384)
      n += String.fromCharCode.apply(null, e.subarray(r, r + 16384));
    return n;
  } else {
    if (Gt)
      return Gt.decode(e);
    var o = fo(e), s = o.s, n = o.r;
    return n.length && Ae(8), s;
  }
}
var po = function(e, t) {
  return t + 30 + Ie(e, t + 26) + Ie(e, t + 28);
}, go = function(e, t, n) {
  var r = Ie(e, t + 28), o = Ie(e, t + 30), s = mo(e.subarray(t + 46, t + 46 + r), !(Ie(e, t + 8) & 2048)), i = t + 46 + r, u = yo(e, i, o, n, je(e, t + 20), je(e, t + 24), je(e, t + 42)), y = u[0], v = u[1], m = u[2];
  return [Ie(e, t + 10), y, v, s, i + o + Ie(e, t + 32), m];
}, yo = function(e, t, n, r, o, s, i) {
  var u = o == 4294967295, y = s == 4294967295, v = i == 4294967295, m = t + n, l = u + y + v;
  if (r && l) {
    for (; t + 4 < m; t += 4 + Ie(e, t + 2))
      if (Ie(e, t) == 1)
        return [
          u ? Ct(e, t + 4 + 8 * y) : o,
          y ? Ct(e, t + 4) : s,
          v ? Ct(e, t + 4 + 8 * (y + u)) : i,
          1
        ];
    r < 2 && Ae(13);
  }
  return [o, s, i, 0];
}, qt = function(e) {
  var t = 0;
  if (e)
    for (var n in e) {
      var r = e[n].length;
      r > 65535 && Ae(9), t += r + 4;
    }
  return t;
}, Rn = function(e, t, n, r, o, s, i, u) {
  var y = r.length, v = n.extra, m = u && u.length, l = qt(v);
  we(e, t, i != null ? 33639248 : 67324752), t += 4, i != null && (e[t++] = 20, e[t++] = n.os), e[t] = 20, t += 2, e[t++] = n.flag << 1 | (s < 0 && 8), e[t++] = o && 8, e[t++] = n.compression & 255, e[t++] = n.compression >> 8;
  var c = new Date(n.mtime == null ? Date.now() : n.mtime), f = c.getFullYear() - 1980;
  if ((f < 0 || f > 119) && Ae(10), we(e, t, f << 25 | c.getMonth() + 1 << 21 | c.getDate() << 16 | c.getHours() << 11 | c.getMinutes() << 5 | c.getSeconds() >> 1), t += 4, s != -1 && (we(e, t, n.crc), we(e, t + 4, s < 0 ? -s - 2 : s), we(e, t + 8, n.size)), we(e, t + 12, y), we(e, t + 14, l), t += 16, i != null && (we(e, t, m), we(e, t + 6, n.attrs), we(e, t + 10, i), t += 14), e.set(r, t), t += y, l)
    for (var h in v) {
      var p = v[h], d = p.length;
      we(e, t, +h), we(e, t + 2, d), e.set(p, t + 4), t += 4 + d;
    }
  return m && (e.set(u, t), t += m), t;
}, vo = function(e, t, n, r, o) {
  we(e, t, 101010256), we(e, t + 8, n), we(e, t + 10, n), we(e, t + 12, r), we(e, t + 16, o);
};
function bo(e, t) {
  t || (t = {});
  var n = {}, r = [];
  Vn(e, "", n, t);
  var o = 0, s = 0;
  for (var i in n) {
    var u = n[i], y = u[0], v = u[1], m = v.level == 0 ? 0 : 8, l = Tn(i), c = l.length, f = v.comment, h = f && Tn(f), p = h && h.length, d = qt(v.extra);
    c > 65535 && Ae(11);
    var w = m ? co(y, v) : y, a = w.length, g = io();
    g.p(y), r.push(Hn(v, {
      size: y.length,
      crc: g.d(),
      c: w,
      f: l,
      m: h,
      u: c != i.length || h && f.length != p,
      o,
      compression: m
    })), o += 30 + c + d + a, s += 76 + 2 * (c + d) + (p || 0) + a;
  }
  for (var x = new ge(s + 22), b = o, A = s - o, k = 0; k < r.length; ++k) {
    var l = r[k];
    Rn(x, l.o, l, l.f, l.u, l.c.length);
    var N = 30 + l.f.length + qt(l.extra);
    x.set(l.c, l.o + N), Rn(x, o, l, l.f, l.u, l.c.length, l.o, l.m), o += 16 + N + (l.m ? l.m.length : 0);
  }
  return vo(x, o, r.length, A, b), x;
}
function wo(e, t) {
  for (var n = {}, r = e.length - 22; je(e, r) != 101010256; --r)
    (!r || e.length - r > 65558) && Ae(13);
  var o = Ie(e, r + 8);
  if (!o)
    return {};
  var s = je(e, r + 16), i = je(e, r - 20) == 117853008;
  if (i) {
    var u = je(e, r - 12);
    i = je(e, u) == 101075792, i && (o = je(e, u + 32), s = je(e, u + 48));
  }
  for (var y = t && t.filter, v = 0; v < o; ++v) {
    var m = go(e, s, i), l = m[0], c = m[1], f = m[2], h = m[3], p = m[4], d = m[5], w = po(e, d);
    s = p, (!y || y({
      name: h,
      size: c,
      originalSize: f,
      compression: l
    })) && (l ? l == 8 ? n[h] = ho(e.subarray(w, w + c), { out: new ge(f) }) : Ae(14, "unknown compression type " + l) : n[h] = gt(e, w, w + c));
  }
  return n;
}
const St = 200, Jt = 64 * 1024 * 1024, Kt = new TextDecoder("utf-8", { fatal: !0 });
function ln(e) {
  if (!e || e.startsWith("/") || /^[A-Za-z]:/.test(e) || e.includes("\\") || e.includes("\0") || e.split("/").includes(".."))
    throw new Error(`ZIP entry ${JSON.stringify(e)}: path must be relative, without .. or backslashes`);
}
function Qt(e) {
  const t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = (c = "(archive)") => {
    throw new Error(`ZIP entry ${JSON.stringify(c)}: invalid or truncated ZIP`);
  }, r = (c) => c >= 0 && c + 2 <= e.length ? t.getUint16(c, !0) : n(), o = (c) => c >= 0 && c + 4 <= e.length ? t.getUint32(c, !0) : n();
  let s = e.length - 22;
  for (; s >= Math.max(0, e.length - 65557) && !(o(s) === 101010256 && s + 22 + r(s + 20) === e.length); s--)
    ;
  (s < 0 || s < e.length - 65557) && n(), (r(s + 4) || r(s + 6) || r(s + 8) !== r(s + 10)) && n();
  const i = r(s + 10), u = o(s + 16), y = u + o(s + 12);
  y !== s && n();
  const v = [], m = /* @__PURE__ */ new Set();
  let l = u;
  for (let c = 0; c < i; c++) {
    (l + 46 > y || o(l) !== 33639248) && n();
    const f = r(l + 28), h = l + 46 + f + r(l + 30) + r(l + 32);
    h > y && n();
    let p;
    try {
      p = Kt.decode(e.subarray(l + 46, l + 46 + f));
    } catch {
      throw new Error("ZIP entry (invalid UTF-8 name): invalid filename");
    }
    if (ln(p), c >= St) throw new Error(`ZIP entry ${JSON.stringify(p)}: more than ${St} entries`);
    if (m.has(p)) throw new Error(`ZIP entry ${JSON.stringify(p)}: duplicate entry`);
    m.add(p);
    const d = o(l + 24), w = o(l + 20), a = o(l + 42);
    if (d > Jt || w > Jt) throw new Error(`ZIP entry ${JSON.stringify(p)}: exceeds 64 MB`);
    if (r(l + 10) !== 0) throw new Error(`ZIP entry ${JSON.stringify(p)}: expected stored compression (method 0)`);
    if (r(l + 8) & 1) throw new Error(`ZIP entry ${JSON.stringify(p)}: encrypted entries are not supported`);
    (w !== d || a + 30 > u || o(a) !== 67324752) && n(p);
    const g = a + 30 + r(a + 26) + r(a + 28);
    (g + d > u || r(a + 8) !== 0 || r(a + 6) !== r(l + 8)) && n(p);
    let x;
    try {
      x = Kt.decode(e.subarray(a + 30, a + 30 + r(a + 26)));
    } catch {
      n(p);
    }
    x !== p && n(p), v.push({ name: p, offset: a, start: g, size: d, central: l }), l = h;
  }
  return l !== y && n(), { files: v };
}
function xo(e) {
  const t = e instanceof Uint8Array ? e : new Uint8Array(e), n = Qt(t), r = wo(t, { filter: (s) => s.name !== "__proto__" }), o = /* @__PURE__ */ Object.create(null);
  for (const s of n.files) {
    const i = s.name === "__proto__" ? t.slice(s.start, s.start + s.size) : r[s.name];
    if (!(i instanceof Uint8Array) || i.length !== s.size) throw new Error(`ZIP entry ${JSON.stringify(s.name)}: invalid size`);
    o[s.name] = i;
  }
  return o;
}
function Oo(e, t = {}) {
  const n = Object.hasOwn(e, "avatar.json") ? e["avatar.json"] : void 0, r = n ? nt(JSON.parse(Kt.decode(n))) : Yn("Avatar"), o = n && !t.manifest ? n : new TextEncoder().encode(JSON.stringify(nt({ ...r, ...t.manifest }), null, 2) + `
`), s = /* @__PURE__ */ Object.create(null);
  s["avatar.json"] = o;
  for (const [c, f] of Object.entries(e)) c !== "avatar.json" && (s[c] = f);
  for (const [c, [f, h]] of Object.entries(s).entries()) {
    if (ln(f), c >= St) throw new Error(`ZIP entry ${JSON.stringify(f)}: more than ${St} entries`);
    if (h.byteLength > Jt) throw new Error(`ZIP entry ${JSON.stringify(f)}: exceeds 64 MB`);
  }
  const i = In(s);
  if (i.length) throw new Error(i.join(`
`));
  let u = "proto0000";
  for (let c = 0; Object.hasOwn(s, u); c++) u = `proto${String(c + 1).padStart(4, "0")}`;
  const y = Object.fromEntries(Object.entries(s).map(([c, f]) => [c === "__proto__" ? u : c, f])), v = bo(y, { level: 0 });
  if (Object.hasOwn(s, "__proto__")) {
    const c = Qt(v).files.find((h) => h.name === u), f = new TextEncoder().encode("__proto__");
    v.set(f, c.offset + 30), v.set(f, c.central + 46);
  }
  const m = Qt(v), l = m.files.find((c) => c.name === "avatar.json");
  if (l.offset !== 0) {
    const c = l.start + l.size - l.offset, f = new Uint8Array(v.length);
    f.set(v.subarray(l.offset, l.offset + c)), f.set(v.subarray(0, l.offset), c), f.set(v.subarray(l.offset + c), l.offset + c);
    const h = new DataView(f.buffer);
    for (const p of m.files) h.setUint32(p.central + 42, p === l ? 0 : p.offset < l.offset ? p.offset + c : p.offset, !0);
    return f;
  }
  return v;
}
const Mo = (e) => JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(e));
function et(e, t) {
  try {
    return Mo(e);
  } catch {
    throw new Error(`${t}: invalid UTF-8 JSON`);
  }
}
function Zn(e, t, n, r) {
  return [
    "layers.json",
    "base.png",
    "hairmask.png",
    ...r?.cloth?.length ? ["base_cloth.png"] : [],
    ...Object.keys(e?.layers ?? {}).map((o) => `${o}.png`),
    ...t ? ["sprites/sprites.json", ...Object.keys(t.layers ?? {}).map((o) => `sprites/${o}.png`)] : [],
    // malformed entries are left to validateAvatarFiles, which reports them
    ...n ? ["overlays/overlays.json", ...(Array.isArray(n.overlays) ? n.overlays : []).flatMap((o) => typeof o?.file == "string" ? [`overlays/${o.file}`] : [])] : []
  ];
}
function Wn(e) {
  const t = In(e);
  if (t.length) throw new Error(t.join(`
`));
}
function Gn(e) {
  return !!e && typeof e == "object" && "manifest" in e && "rig" in e && "assets" in e && "release" in e;
}
function Dt(e) {
  const t = xo(e);
  if (!Object.hasOwn(t, "avatar.json")) throw new Error("avatar.json: missing file in .mavatar archive");
  Wn(t);
  const n = nt(et(t["avatar.json"], "avatar.json")), r = en(et(t["rig.json"], "rig.json")), o = t["built/overlays/overlays.json"] ? et(t["built/overlays/overlays.json"], "built/overlays/overlays.json") : void 0, s = Zn(
    et(t["built/layers.json"], "built/layers.json"),
    t["built/sprites/sprites.json"] ? et(t["built/sprites/sprites.json"], "built/sprites/sprites.json") : void 0,
    o,
    r
  ), i = {}, u = [], y = () => {
    u.splice(0).forEach((v) => URL.revokeObjectURL(v));
  };
  try {
    for (const v of new Set(s)) {
      const m = URL.createObjectURL(new Blob([new Uint8Array(t[`built/${v}`])], { type: v.endsWith(".json") ? "application/json" : "image/png" }));
      u.push(m), i[v] = m;
    }
  } catch (v) {
    throw y(), v;
  }
  return { manifest: n, rig: r, assets: i, release: y };
}
async function Ao(e, t = {}) {
  if (Gn(e)) return e;
  if (e instanceof Blob) return Dt(await e.arrayBuffer());
  if (e instanceof ArrayBuffer || e instanceof Uint8Array) return Dt(e);
  const n = new URL(e, typeof location > "u" ? void 0 : location.href);
  if (/\.mavatar$/i.test(n.pathname)) {
    const d = await fetch(n);
    if (!d.ok) throw new Error(`.mavatar: could not load (${d.status})`);
    return Dt(await d.arrayBuffer());
  }
  n.pathname.endsWith("/") || (n.pathname += "/");
  const r = (d) => {
    const w = new URL(n);
    return w.pathname += d.split("/").map(encodeURIComponent).join("/"), t.version !== void 0 && w.searchParams.set("v", String(t.version)), w.href;
  }, o = {};
  async function s(d, w = !1) {
    const a = await fetch(r(d));
    if (w && (a.status === 404 || a.ok && a.headers.get("content-type")?.includes("text/html"))) return;
    if (!a.ok) throw new Error(`${d}: could not load (${a.status})`);
    const g = new Uint8Array(await a.arrayBuffer());
    return o[d] = g, et(g, d);
  }
  const i = t.rigFile ?? "rig.json";
  ln(i);
  const [u, y, v, m, l] = await Promise.all([
    s(i),
    s("built/layers.json"),
    s("avatar.json", !0),
    s("built/sprites/sprites.json", !0),
    s("built/overlays/overlays.json", !0)
  ]);
  Array.isArray(u?.eyes) && Array.isArray(y?.eyes) && (u.eyes = u.eyes.map((d, w) => {
    if (!d || typeof d != "object") return d;
    const a = { ...d };
    for (const g of ["x0", "x1", "top", "bot"]) a[g] === void 0 && (a[g] = y.eyes[w]?.[g]);
    return a;
  })), o["rig.json"] = new TextEncoder().encode(JSON.stringify(u));
  const c = Zn(y, m, l, u);
  for (const d of c) d.endsWith(".png") && (o[`built/${d}`] = { size: 1 });
  Wn(o);
  const f = en(u), h = Object.fromEntries(c.map((d) => [d, r(`built/${d}`)])), p = decodeURIComponent(n.pathname.split("/").filter(Boolean).at(-1) ?? "Avatar");
  return { manifest: v === void 0 ? Yn(p) : nt(v), rig: f, assets: h, release() {
  } };
}
async function To(e, t, n = {}) {
  const r = !Gn(t), o = await Ao(t);
  try {
    const s = n.lipSync === void 0 ? o.manifest.lipSync : { ...o.manifest.lipSync, ...tn(n.lipSync) }, i = n.expressions === void 0 ? o.manifest.expressions : Vr(o.manifest.expressions, on(n.expressions)), u = await qr(e, {
      ...n,
      ...s === void 0 ? {} : { lipSync: s },
      ...i === void 0 ? {} : { expressions: i },
      rig: o.rig,
      assets: o.assets
    }), y = u.destroy.bind(u);
    let v = !1;
    return Object.assign(u, { package: o, destroy() {
      if (!v) {
        v = !0;
        try {
          y();
        } finally {
          r && o.release();
        }
      }
    } });
  } catch (s) {
    throw r && o.release(), s;
  }
}
export {
  mt as ARM_DEFAULTS,
  tt as DEFAULT_LIGHTING,
  So as LIVE_EXPRESSIONS,
  bt as PARAMS,
  Eo as colorHex,
  qr as createMeshAvatar,
  To as loadMeshAvatar,
  Ao as openAvatar,
  Oo as packAvatar,
  lr as parseLighting,
  nt as parseManifest,
  en as parseRig,
  xo as unpackAvatar,
  In as validateAvatarFiles,
  Ln as validateRig
};
