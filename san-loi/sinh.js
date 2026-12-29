// Sinh mô-đun WebAssembly 2.0 ngẫu nhiên, hợp lệ, tất định, viết bằng @_x. Cùng hạt giống ra cùng byte.
// NaN: đặc tả để ngỏ bit của NaN do phép tính sinh ra, nên mọi chỗ bit đó có thể lộ (reinterpret, store, copysign,
// vectơ thực đọc như vectơ nguyên) đều đi qua nút "canon" đổi NaN về một mẫu cố định.
"use strict";
const fs = require("fs"), path = require("path");
const ATX = process.env.ATX || "/tmp/neutral-assembly";
const { assemble } = require(ATX + "/src/ghep.js");
const MA = {};                                                  // tên lệnh -> mã, lấy từ bảng trích đặc tả của repo
for (const l of fs.readFileSync(ATX + "/tests/dac-ta-2.0.txt", "utf8").split("\n")) if (l && l[0] !== "#") { const [n, t] = l.split(" "); if (!(t in MA)) MA[t] = n; }

const REAL = { i: 127, l: 126, f: 125, d: 124, v: 123, vf: 123, vd: 123, r: 112 };
const PRE = { i: "i32", l: "i64", f: "f32", d: "f64" }, BIT = { i: 32, l: 64 };

// ---- bảng lệnh: [tên, kiểu ra, kiểu vào, số làn hay null]
const OPS = [];
const op = (t, ins, names, lane) => names.trim().split(/\s+/).forEach(n => { if (!MA[n]) throw Error("không có lệnh " + n); OPS.push({ n, t, ins, lane }); });
const each = (p, names) => names.trim().split(/\s+/).map(x => p + "." + x).join(" ");
for (const t of ["i", "l"]) {
  const p = PRE[t];
  op(t, [t], each(p, "clz ctz popcnt extend8_s extend16_s"));
  op(t, [t, t], each(p, "add sub mul and or xor shl shr_s shr_u rotl rotr"));
  op(t, [t, "K" + t], each(p, "div_s div_u rem_s rem_u"));      // K: số chia, ít khi bằng 0
  op("i", [t], p + ".eqz");
  op("i", [t, t], each(p, "eq ne lt_s lt_u gt_s gt_u le_s le_u ge_s ge_u"));
  for (const f of ["f", "d"]) {
    op(t, [f], each(p, `trunc_sat_${PRE[f]}_s trunc_sat_${PRE[f]}_u`));
    op(t, ["T" + f], each(p, `trunc_${PRE[f]}_s trunc_${PRE[f]}_u`));  // T: số vừa khoảng, ít khi bẫy
    op(f, [t], each(PRE[f], `convert_${p}_s convert_${p}_u`));
  }
}
op("l", ["l"], "i64.extend32_s"); op("i", ["l"], "i32.wrap_i64"); op("l", ["i"], "i64.extend_i32_s i64.extend_i32_u");
op("d", ["f"], "f64.promote_f32"); op("f", ["d"], "f32.demote_f64");
op("i", ["Cf"], "i32.reinterpret_f32"); op("l", ["Cd"], "i64.reinterpret_f64");        // C: phải canon trước
op("f", ["i"], "f32.reinterpret_i32"); op("d", ["l"], "f64.reinterpret_i64");
for (const t of ["f", "d"]) {
  op(t, [t], each(PRE[t], "abs neg ceil floor trunc nearest sqrt"));
  op(t, [t, t], each(PRE[t], "add sub mul div min max")); op(t, [t, "C" + t], PRE[t] + ".copysign");
  op("i", [t, t], each(PRE[t], "eq ne lt gt le ge"));
}
op("v", ["v"], "v128.not"); op("v", ["v", "v"], "v128.and v128.andnot v128.or v128.xor i8x16.swizzle"); op("v", ["v", "v", "v"], "v128.bitselect v128.bitselect"); op("i", ["v"], "v128.any_true");
for (const [p, s, n] of [["i8x16", "i", 16], ["i16x8", "i", 8], ["i32x4", "i", 4], ["i64x2", "l", 2]]) {
  op("v", ["v"], each(p, "abs neg")); op("i", ["v"], each(p, "all_true bitmask")); op("v", ["v", "i"], each(p, "shl shr_s shr_u"));
  op("v", ["v", "v"], each(p, "add sub eq ne lt_s gt_s le_s ge_s")); op("v", [s], p + ".splat"); op("v", ["v", s], p + ".replace_lane", n);
  if (n > 2) op("v", ["v", "v"], each(p, "lt_u gt_u le_u ge_u min_s min_u max_s max_u"));
  if (n < 16) op("v", ["v", "v"], p + ".mul");
  if (n >= 8) { op("v", ["v", "v"], each(p, "add_sat_s add_sat_u sub_sat_s sub_sat_u avgr_u")); op("i", ["v"], each(p, "extract_lane_s extract_lane_u"), n); } else op(s, ["v"], p + ".extract_lane", n);
}
op("v", ["v"], "i8x16.popcnt i16x8.extadd_pairwise_i8x16_s i16x8.extadd_pairwise_i8x16_u i32x4.extadd_pairwise_i16x8_s i32x4.extadd_pairwise_i16x8_u");
op("v", ["v", "v"], "i8x16.narrow_i16x8_s i8x16.narrow_i16x8_u i16x8.narrow_i32x4_s i16x8.narrow_i32x4_u i16x8.q15mulr_sat_s i32x4.dot_i16x8_s");
for (const [p, q] of [["i16x8", "i8x16"], ["i32x4", "i16x8"], ["i64x2", "i32x4"]]) for (const h of ["low", "high"]) for (const s of ["s", "u"]) { op("v", ["v"], `${p}.extend_${h}_${q}_${s}`); op("v", ["v", "v"], `${p}.extmul_${h}_${q}_${s}`); }
for (const [p, t, s, n] of [["f32x4", "vf", "f", 4], ["f64x2", "vd", "d", 2]]) {
  op(t, [t], each(p, "abs neg sqrt ceil floor trunc nearest")); op(t, [t, t], each(p, "add sub mul div min max pmin pmax"));
  op("v", [t, t], each(p, "eq ne lt gt le ge")); op(t, [s], p + ".splat"); op(t, [t, s], p + ".replace_lane", n); op(s, [t], p + ".extract_lane", n);
}
op("v", ["vf"], "i32x4.trunc_sat_f32x4_s i32x4.trunc_sat_f32x4_u"); op("v", ["vd"], "i32x4.trunc_sat_f64x2_s_zero i32x4.trunc_sat_f64x2_u_zero");
op("vf", ["v"], "f32x4.convert_i32x4_s f32x4.convert_i32x4_u"); op("vd", ["v"], "f64x2.convert_low_i32x4_s f64x2.convert_low_i32x4_u");
op("vf", ["vd"], "f32x4.demote_f64x2_zero"); op("vd", ["vf"], "f64x2.promote_low_f32x4");
const LOADS = [], STORES = [];                                  // [tên, kiểu, số byte, số làn]
const ld = (t, w, names) => names.split(" ").forEach(n => LOADS.push({ n, t, w }));
ld("i", 4, "i32.load"); ld("i", 1, "i32.load8_s i32.load8_u"); ld("i", 2, "i32.load16_s i32.load16_u"); ld("l", 8, "i64.load"); ld("l", 1, "i64.load8_s i64.load8_u"); ld("l", 2, "i64.load16_s i64.load16_u"); ld("l", 4, "i64.load32_s i64.load32_u");
ld("f", 4, "f32.load"); ld("d", 8, "f64.load"); ld("v", 16, "v128.load"); ld("v", 8, "v128.load8x8_s v128.load8x8_u v128.load16x4_s v128.load16x4_u v128.load32x2_s v128.load32x2_u v128.load64_splat v128.load64_zero"); ld("v", 1, "v128.load8_splat"); ld("v", 2, "v128.load16_splat"); ld("v", 4, "v128.load32_splat v128.load32_zero");
for (const w of [1, 2, 4, 8]) { LOADS.push({ n: `v128.load${w * 8}_lane`, t: "v", w, lane: 16 / w }); STORES.push({ n: `v128.store${w * 8}_lane`, t: "v", w, lane: 16 / w }); }
for (const [n, t, w] of [["i32.store", "i", 4], ["i32.store8", "i", 1], ["i32.store16", "i", 2], ["i64.store", "l", 8], ["i64.store8", "l", 1], ["i64.store16", "l", 2], ["i64.store32", "l", 4], ["f32.store", "Cf", 4], ["f64.store", "Cd", 8], ["v128.store", "v", 16]]) STORES.push({ n, t, w });

function rng(seed) {                                            // splitmix64 rút 32 bit
  let s = BigInt.asUintN(64, BigInt(seed) * 0x9e3779b97f4a7c15n + 0x1234567n);
  const u32 = () => { s = BigInt.asUintN(64, s + 0x9e3779b97f4a7c15n); let z = s; z = BigInt.asUintN(64, (z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n); z = BigInt.asUintN(64, (z ^ (z >> 27n)) * 0x94d049bb133111ebn); return Number((z ^ (z >> 31n)) >> 32n); };
  const n = k => Math.floor(u32() / 4294967296 * k);
  return { u32, n, p: x => u32() / 4294967296 < x, pick: a => a[n(a.length)] };
}
const C32 = [0, 1, 2, 3, 4, 5, 7, 8, 15, 16, 24, 31, 32, 33, 63, 64, 127, 128, 255, 256, 0x7fff, 0x8000, 0xffff, 0x10000, 0xff00, 0xff0000, 0xff000000, 0x7fffffff, 0x80000000, 0x80000001, 0xfffffffe, 0xffffffff, 0xffffff80, 0xffff8000, 0x55555555, 0xf0f0f0f];
const C64 = [...C32.map(BigInt), 0x7fffffffffffffffn, 0x8000000000000000n, 0x8000000000000001n, 0xffffffffffffffffn, 0xfffffffffffffffen, 0x100000000n, 0xffffffff00000000n, 0xffffffff80000000n, 0xffffffffffffff80n, 0xffffffffffff8000n, 0x7fffffff00000000n, 0x5555555555555555n, 0x20000000000001n, 0x7ffffffffffffc00n];
const F32 = [0, 0x80000000, 0x3f800000, 0xbf800000, 0x3f000000, 0xbf000000, 0x3fc00000, 0x40200000, 0x7f800000, 0xff800000, 0x7fc00000, 1, 0x80000001, 0x7fffff, 0x800000, 0x7f7fffff, 0x4effffff, 0x4f000000, 0xcf000000, 0xcf000001, 0x4f7fffff, 0x4f800000, 0x5f000000, 0xdf000000, 0x5f7fffff, 0x4b000000, 0x4affffff, 0x4b7fffff, 0xbf7fffff, 0x3effffff, 0x7fa00000];
const F64 = [0n, 1n << 63n, 0x3ff0000000000000n, 0xbff0000000000000n, 0x3fe0000000000000n, 0xbfe0000000000000n, 0x4004000000000000n, 0x7ff0000000000000n, 0xfff0000000000000n, 0x7ff8000000000000n, 1n, 0xfffffffffffffn, 0x10000000000000n, 0x7fefffffffffffffn, 0x41dfffffffc00000n, 0x41e0000000000000n, 0xc1e0000000000000n, 0xc1e0000000200000n, 0x41efffffffe00000n, 0x41f0000000000000n, 0x43e0000000000000n, 0xc3e0000000000000n, 0x43f0000000000000n, 0x4330000000000000n, 0x432fffffffffffffn, 0x3fdfffffffffffffn, 0x47efffffe0000000n, 0x47effffff0000000n, 0x36a0000000000000n, 0x3690000000000001n, 0x7ff4000000000000n];

const N = (n, t, k = [], a = []) => ({ n, t, k, a });
const real = t => REAL[t[0] === "K" || t[0] === "C" || t[0] === "T" ? t.slice(1) : t];
const CLEAN = /\.(load|const|convert_\w+|reinterpret_\w+)$/;
const clean = e => CLEAN.test(e.n) || (/\.(abs|neg)$/.test(e.n) && clean(e.k[0]));
let choSnan = true;                                              // --khong-snan: không cho NaN báo hiệu đi qua lệnh số thực
const snan = e => e.n === "f32.const" ? (Number(e.a[0]) & 0x7fc00000) === 0x7f800000 && (Number(e.a[0]) & 0x3fffff) !== 0 : e.n === "f64.const" ? /^0x[7f]ff[0-7]/.test(e.a[0]) && !/^0x[7f]ff0{13}$/.test(e.a[0]) : !/convert/.test(e.n);
const canon = e => clean(e) && (choSnan || !snan(e.k.length && /abs|neg/.test(e.n) ? e.k[0] : e)) ? e : N("canon", e.t, [e]);

function gen(seed, opt = {}) {
  choSnan = opt.snan !== false;
  const R = rng(seed), simd = opt.simd !== false && R.p(opt.simd === true ? 1 : 0.7);
  const TY = simd ? ["i", "i", "l", "l", "f", "d", "v", "v", "vf", "vd"] : ["i", "i", "i", "l", "l", "f", "d"];
  const byT = {}; for (const o of OPS) if (!(opt.bo && opt.bo.includes(o.n)) && (simd || !/x\d|v128/.test(o.n))) (byT[o.t] ||= []).push(o);
  const loads = LOADS.filter(o => simd || o.t !== "v"), stores = STORES.filter(o => simd || o.t !== "v");
  const nF = 2 + R.n(4), nG = 6;
  const tranh = (t, _, L) => opt.mv === false && t[0] === "v" ? "l" : t; // --tranh-mv: không để v128 đi trong nhóm nhiều giá trị
  const globals = Array.from({ length: nG }, () => R.pick(TY));
  const fns = Array.from({ length: nF }, () => {
    const many = R.p(0.12);
    return { ps: Array.from({ length: many ? 6 + R.n(12) : R.n(5) }, () => R.pick(TY)), rs: Array.from({ length: R.p(0.75) ? 1 : R.n(5) }, () => R.pick(TY)).map((t, i, L) => L.length > 1 ? tranh(t, i, L) : t), ls: Array.from({ length: R.p(0.1) ? 12 + R.n(14) : 2 + R.n(7) }, () => R.pick(TY)) };
  });
  const M = { seed, globals, fns, simd }, moi = opt.v !== 1;      // --v1: bản sinh trước 28/12 14:50, giữ để chạy lại hạt cũ

  const k32 = () => R.p(0.7) ? R.pick(C32) : R.p(0.5) ? (1 << R.n(32)) >>> 0 : R.u32();
  const k64 = () => moi && R.p(0.06) ? R.pick([0x4000004000000001n, 0x8000008000000001n, 0xbfffffbfffffffffn, 0x20000010000001n]) : R.p(0.7) ? R.pick(C64) : R.p(0.5) ? 1n << BigInt(R.n(64)) : (BigInt(R.u32()) << 32n) | BigInt(R.u32());
  const bytesOf = (v, w) => Array.from({ length: w }, (_, i) => Number((BigInt(v) >> BigInt(8 * i)) & 255n));
  const konst = t => {
    if (t === "i") return N("i32.const", t, [], [k32() | 0]);
    if (t === "l") return N("i64.const", t, [], [String(BigInt.asIntN(64, k64()))]);
    if (t === "f") return N("f32.const", t, [], ["0x" + (R.p(0.8) ? R.pick(F32) : R.u32()).toString(16)]);
    if (t === "d") return N("f64.const", t, [], ["0x" + (R.p(0.8) ? R.pick(F64) : k64()).toString(16)]);
    if (t === "r") return R.p(0.3) ? N("ref.null", t, [], [112]) : N("ref.func", t, [], ["f" + R.n(nF)]);
    const w = t === "vf" ? 4 : t === "vd" ? 8 : R.pick([1, 2, 4, 8]), one = () => w === 8 ? (t === "vd" ? R.pick(F64) : k64()) : t === "vf" ? R.pick(F32) : k32();
    const same = R.p(0.5) && one(), b = []; while (b.length < 16) b.push(...bytesOf(same !== false ? same : one(), w));
    return N("v128.const", t, [], b);
  };
  const shuf = () => {                                          // xáo làn: mẫu hay gặp trong bộ chọn lệnh, hoặc bất kỳ
    const w = R.pick([1, 2, 4, 8]), n = 16 / w, c = R.n(8); let L;
    if (c === 0) L = Array.from({ length: n }, () => R.n(2 * n));
    else if (c === 1) { const h = R.n(2) * n / 2; L = Array.from({ length: n }, (_, i) => h + (i >> 1) + (i & 1) * n); }     // unpack
    else if (c === 2) { const s = R.n(n + 1); L = Array.from({ length: n }, (_, i) => (i + s) % (2 * n)); }                  // ghép rồi dịch
    else if (c === 3) { const s = R.n(2 * n); L = Array(n).fill(s); }                                                          // splat
    else if (c === 4) L = Array.from({ length: n }, (_, i) => i + n * R.n(2));                                                 // trộn
    else if (c === 5) { const m = R.n(n), o = R.n(2) * n; L = Array.from({ length: n }, (_, i) => o + (i ^ m)); }              // đảo
    else if (c === 6) { const o = R.n(2); L = Array.from({ length: n }, (_, i) => (2 * i + o) % (2 * n)); }                    // chẵn, lẻ
    else L = Array.from({ length: n }, (_, i) => R.p(0.8) ? i : R.n(2 * n));
    return L.flatMap(x => Array.from({ length: w }, (_, j) => x * w + j));
  };

  function body(fi, F) {
    const vars = [...F.ps, ...F.ls], labels = [], lp = [];
    const getv = t => { const c = vars.map((x, i) => [x, i]).filter(x => x[0] === t); return c.length ? N("local.get", t, [], [R.pick(c)[1]]) : null; };
    const leaf = t => {
      if (t[0] === "C") return canon(leaf(t.slice(1)));
      if (t[0] === "K") return R.p(0.6) ? nz(konst(t[1])) : N(PRE[t[1]] + ".or", t[1], [leaf(t[1]), one(t[1])]);
      if (t[0] === "T") return N(PRE[t[1]] + ".const", t[1], [], [String(R.n(200) - 0.5)]);
      const g = globals.map((x, i) => [x, i]).filter(x => x[0] === t);
      if (R.p(0.65)) { const v = getv(t); if (v) return v; }
      if (g.length && R.p(0.3)) return N("global.get", t, [], ["g" + R.pick(g)[1]]);
      return konst(t);
    };
    const one = t => N(PRE[t] + ".const", t, [], ["1"]);
    const nz = c => (String(c.a[0]) === "0" ? { ...c, a: ["3"] } : c);
    const addr = (d, w) => {                                    // [địa chỉ, độ lệch]
      if (R.p(0.02)) return [expr("i", d), R.pick([0, 1, 0xffffffff, 0x7fffffff, 65535])];
      if (R.p(0.06)) { const o = R.n(20); return [N("i32.const", "i", [], [65536 - w - o - (R.p(0.9) ? 0 : -1)]), o]; }
      const m = N("i32.and", "i", [expr("i", d), N("i32.const", "i", [], [R.pick([0xff, 0x7fff, 0x3ff8, 0xfff0, 0x1000])])]);
      return R.p(0.3) ? [N("i32.add", "i", [m, N("i32.const", "i", [], [R.n(64)])]), R.n(64)] : [m, R.p(0.5) ? 0 : R.n(256)];
    };
    const mem = (o, ks, w, d) => { const [a, off] = addr(d, w), al = R.n(Math.log2(w) + 1); return N(o.n, o.t, [a, ...ks], [al, off, ...(o.lane ? [R.n(o.lane)] : [])]); };
    const goi = L => { const c = L.filter(i => i > fi); return c.length ? (R.p(0.9) ? R.pick(c) : R.pick(L)) : R.p(0.15) ? R.pick(L) : -1; };
    const args = (ts, d) => ts.map(t => expr(t, d));
    function idiom(t, d) {                                      // cụm lệnh mà bộ tối ưu hay thay bằng một lệnh máy
      const p = PRE[t], x = expr(t, d - 1), K = n => N(p + ".const", t, [], [String(n)]);
      if (t === "i" || t === "l") {
        const b = BIT[t], c = R.n(b), y = expr(t, d - 1);
        switch (R.n(13)) {
          case 0: return N(p + R.pick([".shr_s", ".shr_u"]), t, [N(p + ".shl", t, [x, K(c)]), K(R.p(0.7) ? c : R.n(b))]);
          case 1: return N(p + ".and", t, [N(p + R.pick([".shr_u", ".shr_s"]), t, [x, K(c)]), K((1n << BigInt(1 + R.n(b - 1))) - 1n)]);
          case 2: return N(p + ".shl", t, [N(p + ".and", t, [x, K((1n << BigInt(1 + R.n(b - 1))) - 1n)]), K(c)]);
          case 3: return N(p + R.pick([".or", ".xor", ".add"]), t, [N(p + ".shl", t, [x, K(c)]), N(p + ".shr_u", t, [x, K((b - c) % b)])]);
          case 4: return N("select", t, [x, y, N(p + R.pick([".lt_s", ".lt_u", ".gt_s", ".gt_u", ".le_s", ".ge_u"]), "i", [x, y])]);
          case 5: return N(p + ".mul", t, [x, K((1n << BigInt(R.n(b - 1))) + BigInt(R.n(3)) - 1n)]);
          case 6: return N(p + R.pick([".div_s", ".div_u", ".rem_s", ".rem_u"]), t, [x, R.p(0.5) ? K(1n << BigInt(R.n(b - 1))) : nz(konst(t))]);
          case 7: return N(p + ".sub", t, [K(0), x]);
          case 8: return t === "l" ? N(R.pick(["i64.extend_i32_s", "i64.extend_i32_u"]), t, [N("i32.wrap_i64", "i", [x])]) : N("i32.wrap_i64", t, [N("i64." + R.pick(["shr_u", "mul", "add", "shr_s"]), "l", [expr("l", d - 1), konst("l")])]);
          case 9: return t === "l" ? N("i64.mul", t, [N(R.pick(["i64.extend_i32_s", "i64.extend_i32_u"]), t, [expr("i", d - 1)]), N(R.pick(["i64.extend_i32_s", "i64.extend_i32_u"]), t, [expr("i", d - 1)])]) : N("i32.eqz", t, [N("i32.eqz", t, [x])]);
          case 10: return N(p + ".add", t, [N(p + ".add", t, [x, K(R.n(100))]), N(p + ".shl", t, [y, K(R.n(4))])]);
          case 11: return N(p + ".xor", t, [N(p + ".and", t, [N(p + ".xor", t, [x, y]), konst(t)]), y]);
          default: return N(p + ".and", t, [x, N(p + ".xor", t, [y, K(-1)])]);
        }
      }
      if (t === "f" || t === "d") return R.p(0.5) ? N("select", t, [x, expr(t, d - 1), N(p + R.pick([".lt", ".gt", ".le", ".ge"]), "i", [x, expr(t, 0)])]) : N(p + R.pick([".add", ".sub"]), t, [N(p + ".mul", t, [x, expr(t, d - 1)]), expr(t, d - 1)]);
      if (t === "v") {
        const s = R.pick([["i16x8", "i8x16", 16], ["i32x4", "i16x8", 8], ["i64x2", "i32x4", 4]]), h = R.pick(["low", "high"]), e = () => N(`${s[0]}.extend_${h}_${s[1]}_${R.pick("su")}`, t, [expr("v", d - 1)]);
        if (moi && R.p(0.2)) {                                   // phép bão hoà, nới rộng với làn ở đúng hai đầu khoảng
          const [w, L] = R.pick([[1, "i8x16.add_sat_s i8x16.sub_sat_s i8x16.add_sat_u i8x16.sub_sat_u i8x16.avgr_u i16x8.extmul_low_i8x16_s i16x8.extmul_high_i8x16_u"], [2, "i16x8.q15mulr_sat_s i32x4.dot_i16x8_s i16x8.add_sat_s i16x8.sub_sat_s i16x8.avgr_u i8x16.narrow_i16x8_s i8x16.narrow_i16x8_u i32x4.extmul_low_i16x8_s"], [4, "i16x8.narrow_i32x4_s i16x8.narrow_i32x4_u i64x2.extmul_low_i32x4_s i64x2.extmul_high_i32x4_u i32x4.mul"]]);
          const bien = () => { const b = 8n * BigInt(w), v = R.pick([1n << (b - 1n), 1n << (b - 1n), (1n << (b - 1n)) - 1n, (1n << b) - 1n, 1n]), a = []; while (a.length < 16) a.push(...bytesOf(v, w)); return N("v128.const", t, [], a); };
          return N(R.pick(L.split(" ")), t, [bien(), R.p(0.7) ? bien() : x]);
        }
        switch (R.n(5)) {
          case 0: return N(s[0] + "." + R.pick(["mul", "add", "sub"]), t, [e(), e()]);
          case 1: return N(s[1] + "." + R.pick(["shr_s", "shr_u", "shl"]), t, [N(s[1] + ".shl", t, [x, N("i32.const", "i", [], [R.n(70)])]), N("i32.const", "i", [], [R.n(70)])]);
          case 2: return N("v128.bitselect", t, [x, expr("v", d - 1), N(s[1] + "." + R.pick(["gt_s", "eq", "lt_s", "ne"]), "v", [x, expr("v", d - 1)])]);
          case 3: return N("v128.xor", t, [x, N("v128.const", t, [], Array(16).fill(255))]);
          default: return N(R.pick(["i8x16.narrow_i16x8_s", "i8x16.narrow_i16x8_u"]), t, [N("i16x8." + R.pick(["shr_u", "shr_s"]), t, [x, N("i32.const", "i", [], [8])]), expr("v", d - 1)]);
        }
      }
      return x;
    }
    function expr(t, d) {
      if (t[0] === "C") return canon(expr(t.slice(1), d));
      if (t[0] === "K") return R.p(0.95) || d <= 0 ? leaf(t) : expr(t[1], d - 1);
      if (t[0] === "T") return R.p(0.01) ? expr(t[1], d) : R.p(0.5) || d <= 0 ? leaf(t) : N(PRE[t[1]] + "." + (t[1] === "f" ? "convert_i32_u" : "convert_i32_u"), t[1], [N("i32.and", "i", [expr("i", d - 1), N("i32.const", "i", [], [0x7fffff])])]);
      if (d <= 0 || R.p(0.12)) return leaf(t);
      if (moi && R.p(0.04)) {                                   // hai toán hạng cùng là số ở biên, hoặc là cùng một biểu thức
        const L = byT[t].filter(o => o.ins.length === 2 && !o.lane && o.ins.every(x => x[0] !== "C" && x[0] !== "K")), o = R.pick(L);
        const same = o && o.ins[0] === o.ins[1], x = o && (R.p(0.6) ? konst(o.ins[0]) : expr(o.ins[0], d - 1));
        if (o) return N(o.n, t, [x, same && R.p(0.7) ? x : konst(o.ins[1])]);
      }
      const c = R.n(100);
      if (c < 48) { const o = R.pick(byT[t]); return N(o.n, t, o.ins.map(x => expr(x, d - 1)), o.lane ? [R.n(o.lane)] : []); }
      if (c < 64) return idiom(t, d);
      if (c < 72) { const L = loads.filter(o => o.t === t); if (L.length) { const o = R.pick(L); return mem(o, o.lane ? [expr("v", d - 1)] : [], o.w, d - 1); } if (t === "vf" || t === "vd") return N("cast", t, [expr("v", d - 1)]); }
      if (c < 76 && t === "v") return R.p(0.7) ? N("i8x16.shuffle", t, [expr(t, d - 1), expr(t, d - 1)], shuf()) : N("cast", t, [canon(expr(R.pick(["vf", "vd"]), d - 1))]);
      if (c < 81) return N("select", t, [expr(t, d - 1), expr(t, d - 1), expr("i", d - 1)]);
      if (c < 85) { const v = getv(t); if (v) return N("local.tee", t, [expr(t, d - 1)], v.a); }
      if (c < 89) return blockE([], [t], d);
      if (c < 92) { const f = fns.map((x, i) => [x, i]).filter(x => x[0].rs.length === 1 && x[0].rs[0] === t).map(x => x[1]), i = f.length ? goi(f) : -1; if (i >= 0) return call(i, d - 1); }
      if (c < 94) { const l = labels.map((x, i) => [x, labels.length - 1 - i]).filter(x => x[0].length === 1 && x[0][0] === t); if (l.length) { const j = R.pick(l)[1]; return N("br_if", t, [expr(t, d - 1), cond(j, d - 1)], [j]); } }
      if (c < 95 && labels.length > 1) return jump(t, d);
      if (c < 96 && t === "i") return N(R.pick(["memory.size", "table.size"]), t, [], []);
      const o = R.pick(byT[t]); return N(o.n, t, o.ins.map(x => expr(x, d - 1)), o.lane ? [R.n(o.lane)] : []);
    }
    const cond = (l, d) => labels[labels.length - 1 - l] && lp[labels.length - 1 - l] && R.p(0.97) ? N("i32.and", "i", [N("i32.gt_s", "i", [N("global.get", "i", [], ["xang"]), N("i32.const", "i", [], [330])]), expr("i", d)]) : expr("i", d);
    const call = (i, d) => { const f = fns[i]; const A = args(f.ps, d); return R.p(0.6) ? N("call", f.rs.length === 1 ? f.rs[0] : null, A, ["f" + i]) : { ...N("call_indirect", f.rs.length === 1 ? f.rs[0] : null, [...A, R.p(0.95) ? N("i32.const", "i", [], [i]) : N("i32.and", "i", [expr("i", d), N("i32.const", "i", [], [7])])]), sig: [f.ps, f.rs] }; };
    function jump(t, d) {                                       // br, br_table, return: kiểu ra là gì cũng được
      let i = R.n(labels.length); while (lp[labels.length - 1 - i] && R.p(0.97)) i++;
      const L = labels[labels.length - 1 - i], A = args(L, d - 1), same = labels.map((x, j) => [x, labels.length - 1 - j]).filter(x => x[0].map(real).join() === L.map(real).join() && x[0].join() === L.join() && !lp[labels.length - 1 - x[1]]).map(x => x[1]);
      if (R.p(0.4) && same.length) return N("br_table", t, [...A, expr("i", d - 1)], Array.from({ length: 2 + R.n(6) }, () => R.pick(same)));
      return i === labels.length - 1 ? N("return", t, A) : N("br", t, A, [i]);
    }
    function blockE(ps, rs, d) {
      const kind = R.pick(["block", "if", "if", "loop"]), A = args(ps, d - 1), nd = { ...N(kind, rs.length === 1 ? rs[0] : null, A), sig: [ps, rs], ps: sets(ps) };
      if (kind === "if") A.push(expr("i", d - 1));
      const part = () => { const B = stmts(d - 1, 1 + R.n(2)), E = args(rs, d - 1); return [B, E]; };
      labels.push(kind === "loop" ? ps : rs); lp.push(kind === "loop");
      nd.b = [part()]; if (kind === "if") nd.b.push(part()); labels.pop(); lp.pop();
      return nd;
    }
    const sets = rs => rs.map(t => { const v = getv(t); return v ? v.a[0] : -1; });
    function stmt(d) {
      const c = R.n(100);
      if (c < 40 || d <= 0) { const i = R.n(vars.length); if (vars.length) return N("local.set", null, [expr(vars[i], d)], [i]); }
      if (c < 48) { const i = R.n(nG); return N("global.set", null, [expr(globals[i], d)], ["g" + i]); }
      if (c < 68) { const o = R.pick(stores); return { ...mem(o, [expr(o.t, d - 1)], o.w, d - 1), t: null }; }
      if (c < 80) return blockE([], [], d);
      if (c < 86) { const n = R.n(4), m = R.n(4), ty = k => Array.from({ length: k }, () => R.pick(TY)).map(tranh); const b = blockE(ty(n), ty(m), d); return { ...N("multi", null, [b], sets(b.sig[1])), rs: b.sig[1] }; }
      if (c < 91) { const i = goi(fns.map((_, j) => j)); if (i >= 0) return { ...N("multi", null, [call(i, d - 1)], sets(fns[i].rs)), rs: fns[i].rs }; }
      if (c < 94) { const l = labels.map((x, i) => [x, labels.length - 1 - i]).filter(x => x[0].length === 0); if (l.length) { const j = R.pick(l)[1]; return N("br_if", null, [cond(j, d - 1)], [j]); } }
      const ic = n => N("i32.const", "i", [], [n]), sm = n => N("i32.and", "i", [expr("i", d - 1), ic(n)]);
      if (moi && c < 96 && R.p(0.3)) { const x = R.p(0.7) ? sm(0x38) : sm(0x7ff8), y = N("i32.add", "i", [x, ic(1 + R.n(24))]); return N("memory.copy", null, [...(R.p(0.5) ? [x, y] : [y, x]), sm(0xff)]); }
      if (c < 96) return R.p(0.5) ? N("memory.copy", null, [sm(0x7fff), sm(0x7fff), sm(0xff)]) : N("memory.fill", null, [sm(0x7fff), expr("i", d - 1), sm(0xff)]);
      if (c < 97) return R.p(0.8) ? N("memory.init", null, [sm(0x7fff), sm(7), sm(7)], [1]) : N("drop", null, [N("memory.grow", "i", [ic(R.n(2))])]);
      if (c < 99) return R.pick([() => N("table.set", null, [ic(8 + R.n(8)), konst("r")], [0]), () => N("table.fill", null, [ic(8 + R.n(4)), konst("r"), ic(R.n(4))], [0]), () => N("table.copy", null, [ic(8 + R.n(4)), ic(R.n(8)), ic(R.n(4))], [0, 0]), () => N("table.init", null, [ic(8 + R.n(4)), ic(R.n(3)), ic(R.n(3))], [1, 0])])();
      return N("drop", null, [expr(R.pick(TY), d)]);
    }
    const stmts = (d, n) => Array.from({ length: n }, () => stmt(d));
    labels.push(F.rs); lp.push(false);
    const D = 2 + R.n(3);
    F.b = stmts(D, 1 + R.n(5)); F.e = args(F.rs, D);
  }
  fns.forEach((F, i) => body(i, F));
  M.ginit = globals.map(konst);
  M.data = Array.from({ length: 64 }, () => R.n(256));
  M.calls = Array.from({ length: 8 }, () => { const i = R.n(nF); return { f: i, a: fns[i].ps.map(t => R.p(0.75) ? konst(t) : N("global.get", null, [], [t])) }; });
  for (const c of M.calls) c.a = c.a.map((x, j) => x.n === "global.get" ? (globals.includes(fns[c.f].ps[j]) ? N("global.get", fns[c.f].ps[j], [], ["g" + globals.indexOf(fns[c.f].ps[j])]) : konst(fns[c.f].ps[j])) : x);
  return M;
}

// ---- in ra chữ @_x
const at = (n, a = []) => { if (!MA[n]) throw Error("mã? " + n); return "@" + MA[n] + (a.length ? " " + a.join(" ") : ""); };
const NAN = { f: "@67 0x7fc00000", d: "@68 0x7ff8000000000000", vf: "@253:12 0 0 192 127 0 0 192 127 0 0 192 127 0 0 192 127", vd: "@253:12 0 0 0 0 0 0 248 127 0 0 0 0 0 0 248 127" };
function print(M) {
  const { globals, fns } = M, sig = ([p, r]) => `${p.map(real).join(" ")} : ${r.map(real).join(" ")}`.trim();
  const L = ["@0:4 16 16", "@0:5 1 3"];
  globals.forEach((t, i) => { const c = M.ginit[i]; L.push(`@0:6 ${real(t)} 1 ${t[0] === "v" ? "@253:12." + c.a.join(".") : c.a[0]} g${i}`); });
  L.push("@0:6 127 1 0 xang");
  const SC = ["f", "d", ...(M.simd ? ["vf", "vd"] : [])];       // biến phụ cho canon
  const emit = (e, o, base) => {
    const go = x => emit(x, o, base);
    const fuel = "@35 xang @65 1 @107 @36 xang @35 xang @69 @4 @0 @11";
    if (e.n === "cast") return go(e.k[0]);
    if (e.n === "canon") { go(e.k[0]); const s = base + SC.indexOf(e.t), T = { f: "@91", d: "@97", vf: "@253:65", vd: "@253:71" }[e.t]; o.push(`@34 ${s} ${NAN[e.t]} @32 ${s} @32 ${s} ${T} ${e.t[0] === "v" ? "@253:82" : "@27"}`); return; }
    if (e.n === "multi") { e.k.forEach(go); [...e.a].reverse().forEach(i => o.push(i < 0 ? "@26" : "@33 " + i)); return; }
    if (e.b) {
      e.k.forEach(go); o.push(at(e.n, [sig(e.sig).trim() === ":" ? 64 : sig(e.sig)]));
      if (e.n === "loop" && !e.nf) o.push(fuel);
      e.b.forEach(([B, E], i) => { if (i) o.push("@5"); if (e.sig[0].length) o.push(...[...e.ps].reverse().map(i => i < 0 ? "@26" : "@33 " + i)); B.forEach(go); E.forEach(go); });
      o.push("@11"); return;
    }
    e.k.forEach(go);
    if (e.n === "call_indirect") return void o.push(at(e.n, [sig(e.sig) || ":"]));
    if (e.n === "table.size") return void o.push(at(e.n, [0]));
    o.push(at(e.n, e.a));
  };
  fns.forEach((F, i) => {
    const o = [], base = F.ps.length + F.ls.length;
    F.b.forEach(s => emit(s, o, base)); F.e.forEach(s => emit(s, o, base));
    L.push(`@0:1 -f${i} ${sig([F.ps, F.rs])}`, `@0:2 ${[...F.ls, ...SC].map(real).join(" ")}`, ...(F.nf ? [] : ["@35 xang @65 1 @107 @36 xang @35 xang @69 @4 @0 @11"]), ...o, "@11");
  });
  const mix = t => {                                            // giá trị trên đỉnh ngăn xếp -> trộn vào biến băm h (biến cục bộ 0)
    const S = { f: 1, d: 2, v: 3, vf: 3, vd: 3 }, h = "@33 4 @32 0 @66 7 @137 @32 4 @133 @66 0x9e3779b97f4a7c15 @126 @33 0";
    if (t === "i") return "@173 " + h; if (t === "l") return h;
    if (t === "f" || t === "d") return `@34 ${S[t]} ${NAN[t]} @32 ${S[t]} @32 ${S[t]} ${t === "f" ? "@91 @27 @188 @173" : "@97 @27 @189"} ${h}`;
    const c = t === "v" ? "@33 3" : `@34 3 ${NAN[t]} @32 3 @32 3 ${t === "vf" ? "@253:65" : "@253:71"} @253:82 @33 3`;
    return `${c} @32 3 @253:29 0 ${h} @32 3 @253:29 1 ${h}`;
  };
  const loc = `@0:2 126 125 124 ${M.simd ? 123 : 127} 126 127`, reset = `@65 ${M.fuel || 400} @36 xang`;
  M.calls.forEach((c, j) => { const o = []; c.a.forEach(e => emit(e, o, 0)); L.push(`@0:1 k${j} : 126`, loc, reset, ...o, `@16 f${c.f}`, ...[...fns[c.f].rs].reverse().map(mix), "@32 0", "@11"); });
  L.push("@0:1 m : 126", loc, ...globals.map((t, i) => `@35 g${i} ${mix(t)}`), "@63 " + mix("i"),
    `@3 @32 5 @41 3 0 ${mix("l")} @32 5 @65 8 @106 @34 5 @63 @65 16 @116 @73 @13 0 @11`, "@32 0", "@11");
  L.push(`@0:9 0 ${Array.from({ length: 8 }, (_, i) => "f" + i % fns.length).join(" ")}`, `@0:9:1 ${Array.from({ length: 6 }, (_, i) => "f" + i % fns.length).join(" ")}`, `@0:11 16 ${M.data.join(" ")}`, `@0:11:1 ${M.data.slice(0, 16).join(" ")}`);
  return L.join("\n");
}
const build = M => { const text = print(M); return { text, bytes: Buffer.from(assemble(text).bytes) }; };
const co = a => ({ ...(a.includes("--khong-simd") ? { simd: false } : {}), ...(a.includes("--tranh-mv") ? { mv: false } : {}), ...(a.some(x => /^--bo=/.test(x)) ? { bo: a.find(x => /^--bo=/.test(x)).slice(5).split(",") } : {}), ...(a.includes("--v1") ? { v: 1 } : {}), ...(a.includes("--khong-snan") ? { snan: false } : {}) });
module.exports = { co, gen, print, build, rng, MA, OPS, LOADS, STORES, N, REAL, real };

if (require.main === module) {                                  // node sinh.js <từ> <số tệp> <thư mục> [--khong-simd]
  const [a, n, dir] = process.argv.slice(2), opt = co(process.argv);
  fs.mkdirSync(dir, { recursive: true }); let sai = 0, tong = 0;
  for (let s = +a; s < +a + +n; s++) {
    const { text, bytes } = build(gen(s, opt)); tong += bytes.length;
    if (!WebAssembly.validate(bytes)) { sai++; fs.writeFileSync(path.join(dir, s + ".sai.lenh"), text); try { new WebAssembly.Module(bytes); } catch (e) { console.log(s, e.message); } }
    fs.writeFileSync(path.join(dir, String(s).padStart(8, "0") + ".wasm"), bytes);
  }
  console.log(`${n} tệp, ${tong} byte, ${sai} không hợp lệ`);
}
