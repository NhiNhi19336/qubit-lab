// Sinh shader WGSL số nguyên ngẫu nhiên kèm bản tham chiếu viết bằng @_x (cùng một cây). Hạt giống cho ra cùng một bài.
"use strict";
const N = 16, IN = 0, OUT = 512, MANG = 1024;
const n_ = t => +t[1], tn = t => n_(t) === 1 ? { i: "i32", u: "u32", b: "bool" }[t[0]] : `vec${n_(t)}<${{ i: "i32", u: "u32", b: "bool" }[t[0]]}>`;
const HS = { // hàm phụ @_x: tên -> chữ
  mins: "@0:1 -mins 127 127 : 127\n@32 0 @32 1 @32 0 @32 1 @72 @27 @11", minu: "@0:1 -minu 127 127 : 127\n@32 0 @32 1 @32 0 @32 1 @73 @27 @11",
  maxs: "@0:1 -maxs 127 127 : 127\n@32 0 @32 1 @32 0 @32 1 @74 @27 @11", maxu: "@0:1 -maxu 127 127 : 127\n@32 0 @32 1 @32 0 @32 1 @75 @27 @11",
  chias: "@0:1 -chias 127 127 : 127\n@32 1 @69 @4 64 @32 0 @15 @11 @32 1 @65 -1 @70 @4 64 @65 0 @32 0 @107 @15 @11 @32 0 @32 1 @109 @11",
  chiau: "@0:1 -chiau 127 127 : 127\n@32 1 @69 @4 64 @32 0 @15 @11 @32 0 @32 1 @110 @11",
  dus: "@0:1 -dus 127 127 : 127\n@32 1 @69 @4 64 @65 0 @15 @11 @32 0 @32 1 @111 @11", duu: "@0:1 -duu 127 127 : 127\n@32 1 @69 @4 64 @65 0 @15 @11 @32 0 @32 1 @112 @11",
  lat: "@0:1 -lat 127 : 127\n@0:2 127 127\n@3 64 @32 1 @65 1 @116 @32 0 @65 1 @113 @114 @33 1 @32 0 @65 1 @118 @33 0 @32 2 @65 1 @106 @34 2 @65 32 @73 @13 0 @11 @32 1 @11",
  flbu: "@0:1 -flbu 127 : 127\n@65 31 @32 0 @103 @107 @11", ftb: "@0:1 -ftb 127 : 127\n@65 -1 @32 0 @104 @32 0 @69 @27 @11",
  flbi: "@0:1 -flbi 127 : 127\n@32 0 @32 0 @65 31 @117 @115 @16 flbu @11",
  absi: "@0:1 -absi 127 : 127\n@32 0 @32 0 @65 31 @117 @115 @32 0 @65 31 @117 @107 @11", dau: "@0:1 -dau 127 : 127\n@32 0 @65 0 @74 @32 0 @65 0 @72 @107 @11",
  // o = min(off,32); c = min(cnt,32-o)
  rutu: "@0:1 -rutu 127 127 127 : 127\n@32 1 @65 32 @16 minu @33 1 @32 2 @65 32 @32 1 @107 @16 minu @34 2 @69 @4 64 @65 0 @15 @11 @32 0 @65 32 @32 1 @32 2 @106 @107 @116 @65 32 @32 2 @107 @118 @11",
  ruti: "@0:1 -ruti 127 127 127 : 127\n@32 1 @65 32 @16 minu @33 1 @32 2 @65 32 @32 1 @107 @16 minu @34 2 @69 @4 64 @65 0 @15 @11 @32 0 @65 32 @32 1 @32 2 @106 @107 @116 @65 32 @32 2 @107 @117 @11",
  chen: "@0:1 -chen 127 127 127 127 : 127\n@0:2 127\n@32 2 @65 32 @16 minu @33 2 @32 3 @65 32 @32 2 @107 @16 minu @34 3 @69 @4 64 @32 0 @15 @11 @65 -1 @65 32 @32 3 @107 @118 @32 2 @116 @33 4 @32 0 @32 4 @65 -1 @115 @113 @32 1 @32 2 @116 @32 4 @113 @114 @11",
};
function lcg(s) { let a = (s * 2654435761 + 0x9e3779b9) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const HAY = [0, 1, 2, 3, 4, 5, 7, 8, 15, 16, 24, 31, 32, 33, 63, 127, 128, 255, 256, 0x7fff, 0x8000, 0xffff, 0x10000, 0x7fffffff, 0x80000000, 0x80000001, 0xfffffffe, 0xffffffff, 0x55555555, 0xdeadbeef];
const hang = e => e.k === "lit" || (e.c || []).length > 0 && e.c.every(hang) && e.k !== "goi";
function sinh(seed) {
  const R = lcg(seed), r = n => Math.floor(R() * n), P = p => R() < p, ch = a => a[r(a.length)];
  const lit = (t, v) => ({ k: "lit", t, v: v === undefined ? (P(.75) ? ch(HAY) : r(4294967296)) >>> 0 : v });
  const doc = t => t === "u1" ? { k: "in", t, i: r(8) } : t === "i1" ? { k: "cast", t, c: [{ k: "in", t: "u1", i: r(8) }] } : { k: "ss", t: "b1", op: "!=", c: [doc("u1"), lit("u1")] };
  const song = (e, t) => hang(e) ? (n_(t) === 1 ? doc(t) : { k: "splat", t, c: [doc(t[0] + "1")] }) : e; // ép khác hằng
  // naga từ chối số dịch >= 32 hay số chia 0 nằm lẫn trong vectơ (đặc tả cho phép): che lại để săn lỗi nặng hơn
  const che = (y, op) => { const g = y.k === "splat" ? y.c[0] : y; if (g.k === "in" || g.k === "cast" && g.c[0].k === "in") return y; const m = lit(y.t[0] + "1", /<|>/.test(op) ? 31 : 1); return { k: "bin", t: y.t, op: /<|>/.test(op) ? "&" : "|", c: [y, n_(y.t) === 1 ? m : { k: "splat", t: y.t, c: [m] }] }; };
  const hams = []; let vid = 0;
  const T = (b = "iuiub") => ch(b.split("")) + (P(.6) ? 1 : 2 + r(3));
  function ex(t, S, d) {
    const n = n_(t), b = t[0], s1 = b + "1", vs = S.filter(v => !v.m && v.t === t);
    if (d <= 0 || P(.12)) {
      if (vs.length && P(.75)) return { k: "var", t, v: ch(vs) };
      if (n > 1) return P(.5) ? { k: "vec", t, c: Array.from({ length: n }, () => ex(s1, S, 0)) } : { k: "splat", t, c: [ex(s1, S, 0)] };
      return b === "b" ? doc(t) : P(.5) ? lit(t) : doc(t);
    }
    const e = (x, dd = d - 1) => ex(x, S, dd), chung = [];
    if (vs.length) chung.push(() => ({ k: "var", t, v: ch(vs) }));
    const ms = S.filter(v => v.m && v.t === t); if (ms.length) chung.push(() => ({ k: "mang", t, v: ch(ms), c: [e("u1", 1)] }), () => ({ k: "mang", t, v: ch(ms), c: [e("u1", 1)] }));
    chung.push(() => ({ k: "chon", t, c: [e(t), e(t), e(n > 1 && P(.5) ? "b" + n : "b1")] }));
    const fs = hams.filter(f => f.t === t); if (fs.length) { const g = () => { const f = ch(fs); return { k: "goi", t, f, c: f.ts.map(p => ex(p.t, S, 1)) }; }; chung.push(g, g); }
    if (n === 1) {
      const vv = S.filter(v => !v.m && v.t[0] === b && n_(v.t) > 1);
      if (vv.length) chung.push(() => { const v = ch(vv); return { k: "tp", t, i: r(n_(v.t)), c: [{ k: "var", t: v.t, v }] }; }, () => { const v = ch(vv); return { k: "tpd", t, c: [{ k: "var", t: v.t, v }, e("u1", 1)] }; });
      chung.push(() => { const m = 2 + r(3); return { k: "tp", t, i: r(m), c: [e(b + m)] }; });
    } else chung.push(() => ({ k: "vec", t, c: Array.from({ length: n }, () => e(s1, 1)) }), () => { const m = 2 + r(3); return { k: "xao", t, i: Array.from({ length: n }, () => r(m)), c: [e(b + m)] }; });
    if (b === "b") {
      const ts = ch(["i", "u"]) + n;
      chung.push(...Array(4).fill(() => ({ k: "ss", t, op: ch(["==", "!=", "<", "<=", ">", ">="]), c: [e(ts), e(ts)] })), () => ({ k: "un", t, op: "!", c: [e(t)] }), () => ({ k: "bin", t, op: n === 1 ? ch(["&&", "||", "&", "|"]) : ch(["&", "|"]), c: [e(t), e(t)] }), () => ({ k: "cast", t, c: [e(ch(["i", "u"]) + n)] }));
      if (n === 1) chung.push(() => ({ k: "ham", t, op: ch(["all", "any"]), c: [e("b" + (2 + r(3)))] }));
    } else {
      const u = "u" + n, kia = (b === "i" ? "u" : "i") + n;
      const B = () => { const op = ch(["+", "-", "*", "/", "%", "&", "|", "^", "<<", ">>"]); let x = e(t), y = e(/<|>/.test(op) ? u : t); if (/[\/%]|<<|>>/.test(op)) y = che(song(y, y.t), op); else if (hang(x)) y = song(y, t); return { k: "bin", t, op, c: [x, y] }; };
      chung.push(B, B, B, B, B, () => ({ k: "un", t, op: b === "i" ? ch(["-", "~"]) : "~", c: [song(e(t), t)] }), () => ({ k: "cast", t, c: [e(kia)] }), () => ({ k: "bit", t, c: [e(kia)] }), () => ({ k: "cast", t, c: [e("b" + n)] }));
      const H = () => {
        const op = ch(["countOneBits", "countLeadingZeros", "countTrailingZeros", "reverseBits", "firstLeadingBit", "firstTrailingBit", "abs", "min", "max", "clamp", "extractBits", "extractBits", "insertBits", "insertBits", ...(b === "i" ? ["sign"] : [])]);
        const so = { min: 2, max: 2, clamp: 3, extractBits: 3, insertBits: 4 }[op] || 1, c = Array.from({ length: so }, () => e(t));
        if (op === "clamp") { c[1] = song(c[1], t); c[2] = song(c[2], t); }
        if (/Bits$/.test(op) && so > 2) { c[so - 2] = song(e("u1", 1), "u1"); c[so - 1] = song(e("u1", 1), "u1"); if (P(.4)) c[so - 1] = { k: "bin", t: "u1", op: "&", c: [c[so - 1], lit("u1", 31)] }; if (P(.4)) c[so - 2] = { k: "bin", t: "u1", op: "&", c: [c[so - 2], lit("u1", 31)] }; }
        return { k: "ham", t, op, c };
      };
      chung.push(H, H, H, H);
      if (n === 1) {
        chung.push(() => { const m = b + (2 + r(3)); return { k: "ham", t, op: "dot", c: [e(m), song(e(m), m)] }; });
        chung.push(() => b === "u" ? { k: "ham", t, op: ch(["dot4U8Packed", "pack4xU8", "pack4xI8", "pack4xU8Clamp", "pack4xI8Clamp"]), c: null } : { k: "ham", t, op: "dot4I8Packed", c: null });
      } else if (n === 4) chung.push(() => ({ k: "ham", t, op: b === "u" ? "unpack4xU8" : "unpack4xI8", c: [e("u1")] }));
    }
    const o = ch(chung)();
    if (o.c === null) o.c = /^dot4/.test(o.op) ? [e("u1"), song(e("u1"), "u1")] : [e(/U8/.test(o.op) ? "u4" : "i4")];
    return o;
  }
  function than(S, d, trong, ret, so = 2 + r(4)) { // khối lệnh; trong: {lap, chon}
    S = S.slice(); const L = [];
    for (let j = 0; j < so; j++) {
      const w = S.filter(v => v.ghi), x = R();
      if (x < .3 || !w.length) { const m = P(.2) ? 2 + r(5) : 0, t = m ? T("iu") : T(), v = { id: vid++, t, m, ghi: m || P(.8) }; L.push({ k: "khai", v, c: m ? Array.from({ length: P(.5) ? m : 0 }, () => ex(t, S, 1)) : [ex(t, S, 3)] }); S.push(v); }
      else if (x < .62) {
        const v = ch(w), n = n_(v.t), i = v.m ? ex("u1", S, 1) : null;
        if (n > 1 && P(.4)) L.push({ k: "gantp", v, i, tp: r(n), c: [ex(v.t[0] + "1", S, 3)] });
        else if (n > 1 && P(.2) && !v.m) L.push({ k: "gantpd", v, j: ex("u1", S, 1), c: [ex(v.t[0] + "1", S, 2)] });
        else { const op = v.t[0] === "b" ? "" : ch(["", "", "+", "-", "*", "/", "%", "&", "|", "^", "<<", ">>"]); const ty = /<<|>>/.test(op) ? "u" + n : v.t; let c = ex(ty, S, 3); if (/[\/%]|<<|>>/.test(op)) c = che(song(c, ty), op); L.push({ k: "gan", v, i, op, c: [c] }); }
      }
      else if (x < .75 && d > 0) L.push({ k: "neu", dk: ex("b1", S, 2), a: than(S, d - 1, trong, ret), b: P(.5) ? than(S, d - 1, trong, ret) : null });
      else if (x < .88 && d > 0 && trong.sau < 2) { const v = { id: vid++, t: "u1" }, B = P(.6) ? lit("u1", 1 + r(6)) : { k: "bin", t: "u1", op: "&", c: [ex("u1", S, 1), lit("u1", 7)] }; L.push({ k: ch(["for", "loop", "while"]), v, B, a: than([...S, v], d - 1, { lap: 1, sau: trong.sau + 1 }, ret) }); }
      else if (x < .94 && d > 0) { const t = ch(["i1", "u1"]), so = [...new Set(Array.from({ length: 1 + r(4) }, () => P(.8) ? r(5) : ch(HAY)))]; L.push({ k: "switch", c: [P(.6) ? { k: "bin", t, op: "&", c: [ex(t, S, 2), lit(t, 3)] } : song(ex(t, S, 2), t)], ca: so.map(v => ({ v: [v], a: than(S, d - 1, { ...trong, chon: 1 }, ret, 1 + r(2)) })), md: than(S, d - 1, { ...trong, chon: 1 }, ret, 1), vt: r(so.length + 1) }); }
      else if (d < 2 && P(.5)) { if (trong.lap && P(.5)) { L.push({ k: "neu", dk: ex("b1", S, 1), a: [{ k: "continue" }], b: null }); } else if (trong.lap || trong.chon) L.push({ k: "neu", dk: ex("b1", S, 1), a: [{ k: "break" }], b: null }); else if (ret) L.push({ k: "neu", dk: ex("b1", S, 1), a: [{ k: "tra", c: [ex(ret, S, 2)] }], b: null }); }
    }
    than.S = S; return L;
  }
  for (let j = r(4); j-- > 0;) { const ts = Array.from({ length: 1 + r(3) }, () => ({ id: vid++, t: T() })), t = T(), a = than(ts, 2, { sau: 1 }, t); hams.push({ ten: "g" + hams.length, ts, t, a, tra: ex(t, than.S, 2) }); }
  const a = than([], 3, { sau: 0 }, null, 4 + r(6)), S = than.S, ra = Array.from({ length: 8 }, () => ex("u1", S, 2));
  return { hams, a, ra };
}
// ---- in WGSL
const li = (t, v) => t[0] === "b" ? String(!!v) : t[0] === "u" ? v + "u" : `i32(${v | 0})`;
const vt = (v) => (v.gt || "v") + v.id;
const chi = (v, i) => v.m ? `[${w(i)} % ${v.m}u]` : "";
function w(e) {
  const c = (e.c || []).map(w), n = n_(e.t);
  switch (e.k) {
    case "lit": return li(e.t, e.v);
    case "in": return `vao[hang * 8u + ${e.i}u]`;
    case "var": return vt(e.v);
    case "mang": return `${vt(e.v)}[${c[0]} % ${e.v.m}u]`;
    case "chon": return `select(${c[0]}, ${c[1]}, ${c[2]})`;
    case "goi": return `${e.f.ten}(${c.join(", ")})`;
    case "tp": return `${c[0]}.${"xyzw"[e.i]}`;
    case "tpd": return `${c[0]}[${c[1]} % ${n_(e.c[0].t)}u]`;
    case "xao": return `${c[0]}.${e.i.map(i => "xyzw"[i]).join("")}`;
    case "vec": case "splat": case "cast": return `${tn(e.t)}(${c.join(", ")})`;
    case "bit": return `bitcast<${tn(e.t)}>(${c[0]})`;
    case "un": return `(${e.op}(${c[0]}))`;
    case "ss": case "bin": return `(${c[0]} ${e.op} ${c[1]})`;
    case "ham": return `${e.op}(${c.join(", ")})`;
  }
}
function wk(L, th) {
  return L.map(s => { switch (s.k) {
    case "khai": return s.v.m ? `${th}var ${vt(s.v)}${s.c.length ? ` = array<${tn(s.v.t)}, ${s.v.m}>(${s.c.map(w).join(", ")})` : `: array<${tn(s.v.t)}, ${s.v.m}>`};\n` : `${th}${s.v.ghi ? "var" : "let"} ${vt(s.v)} = ${w(s.c[0])};\n`;
    case "gan": return `${th}${vt(s.v)}${chi(s.v, s.i)} ${s.op}= ${w(s.c[0])};\n`;
    case "gantp": return `${th}${vt(s.v)}${chi(s.v, s.i)}.${"xyzw"[s.tp]} = ${w(s.c[0])};\n`;
    case "gantpd": return `${th}${vt(s.v)}[${w(s.j)} % ${n_(s.v.t)}u] = ${w(s.c[0])};\n`;
    case "neu": return `${th}if (${w(s.dk)}) {\n${wk(s.a, th + "  ")}${th}}${s.b ? ` else {\n${wk(s.b, th + "  ")}${th}}` : ""}\n`;
    case "for": return `${th}for (var ${vt(s.v)} = 0u; ${vt(s.v)} < ${w(s.B)}; ${vt(s.v)}++) {\n${wk(s.a, th + "  ")}${th}}\n`;
    case "while": return `${th}{\n${th}  var ${vt(s.v)} = 0u;\n${th}  loop {\n${th}    if (!(${vt(s.v)} < ${w(s.B)})) { break; }\n${wk(s.a, th + "    ")}${th}    continuing { ${vt(s.v)} += 1u; }\n${th}  }\n${th}}\n`;
    case "loop": return `${th}{\n${th}  var ${vt(s.v)} = 0u;\n${th}  loop {\n${wk(s.a, th + "    ")}${th}    continuing {\n${th}      ${vt(s.v)}++;\n${th}      break if ${vt(s.v)} >= ${w(s.B)};\n${th}    }\n${th}  }\n${th}}\n`;
    case "switch": { const t = s.c[0].t, C = s.ca.map(c => `${th}  case ${c.v.map(v => li(t, v)).join(", ")}: {\n${wk(c.a, th + "    ")}${th}  }\n`); C.splice(s.vt, 0, `${th}  default: {\n${wk(s.md, th + "    ")}${th}  }\n`); return `${th}switch (${w(s.c[0])}) {\n${C.join("")}${th}}\n`; }
    case "tra": return `${th}return ${w(s.c[0])};\n`;
    default: return `${th}${s.k};\n`;
  } }).join("");
}
const wgsl = B => `@group(0) @binding(0) var<storage, read> vao: array<u32>;\n@group(0) @binding(1) var<storage, read_write> ra: array<u32>;\nvar<private> hang: u32;\n` +
  B.hams.map(f => `fn ${f.ten}(${f.ts.map(p => vt(p) + ": " + tn(p.t)).join(", ")}) -> ${tn(f.t)} {\n${wk(f.a, "  ")}  return ${w(f.tra)};\n}\n`).join("") +
  `@compute @workgroup_size(1)\nfn main(@builtin(global_invocation_id) id: vec3<u32>) {\n  hang = id.x;\n${wk(B.a, "  ")}${B.ra.map((e, i) => `  ra[hang * 8u + ${i}u] = ${w(e)};\n`).join("")}}\n`;
// ---- in bản tham chiếu @_x
function lenh(B) {
  let mp = MANG; const mb = new Map(); let loc, so, nhan, ff;
  const o1 = { "+": 106, "-": 107, "*": 108, "&": 113, "|": 114, "^": 115, "<<": 116, "&&": 113, "||": 114 };
  const hai = (op, b, x, y) => op in o1 ? `${x} ${y} @${o1[op]}` : op === ">>" ? `${x} ${y} @${b === "i" ? 117 : 118}` : `${x} ${y} @16 ${{ "/": "chia", "%": "du" }[op]}${b === "i" ? "s" : "u"}`;
  const lo = v => { if (!loc.has(v.id)) { loc.set(v.id, so); so += n_(v.t); } return loc.get(v.id); };
  const tam = () => so++;
  const ma = v => { if (!mb.has(v.id)) { mb.set(v.id, mp); mp += v.m * n_(v.t) * 4; } return mb.get(v.id); };
  const kep = (lo_, hi, x, s) => `${x} @65 ${lo_} @16 max${s} @65 ${hi} @16 min${s}`;
  function r(e, i) {
    const c = (j, k = i) => r(e.c[j], n_(e.c[j].t) === 1 ? 0 : k), b = e.t[0];
    switch (e.k) {
      case "lit": return `@65 ${e.v | 0}`;
      case "in": return `@35 hang @65 5 @116 @40 2 ${IN + e.i * 4}`;
      case "var": return `@32 ${lo(e.v) + i}`;
      case "mang": return `${c(0)} @65 ${e.v.m} @112 @65 ${n_(e.t) * 4} @108 @40 2 ${ma(e.v) + i * 4}`;
      case "chon": return `${c(1)} ${c(0)} ${c(2)} @27`;
      case "goi": return `${e.c.map(x => Array.from({ length: n_(x.t) }, (_, k) => r(x, k)).join(" ")).join(" ")} @65 ${i} @16 ${e.f.ten}`;
      case "tp": return c(0, e.i);
      case "tpd": { const n = n_(e.c[0].t), t = tam(); let s = `${c(1)} @65 ${n} @112 @33 ${t} ` + c(0, n - 1); for (let k = n - 2; k >= 0; k--) s += ` ${c(0, k)} @32 ${t} @65 ${k} @71 @27`; return s; }
      case "xao": return c(0, e.i[i]);
      case "vec": return c(i);
      case "splat": return c(0);
      case "cast": return b === "b" && e.c[0].t[0] !== "b" ? `${c(0)} @65 0 @71` : c(0);
      case "bit": return c(0);
      case "un": return e.op === "!" ? `${c(0)} @69` : e.op === "~" ? `${c(0)} @65 -1 @115` : `@65 0 ${c(0)} @107`;
      case "ss": return `${c(0)} ${c(1)} @${{ "==": 70, "!=": 71, "<": 72, ">": 74, "<=": 76, ">=": 78 }[e.op] + (/<|>/.test(e.op) && e.c[0].t[0] === "u" ? 1 : 0)}`;
      case "bin": return hai(e.op, b, c(0), c(1));
      case "ham": {
        const s = b === "i" ? "s" : "u", n0 = n_(e.c[0].t), D = f => Array.from({ length: n0 }, (_, k) => f(k)), cong = a => a[0] + a.slice(1).map(x => " " + x + " @106").join(""), hoac = a => a[0] + a.slice(1).map(x => " " + x + " @114").join("");
        const byte = (x, k, I) => I ? `${x} @65 ${24 - 8 * k} @116 @65 24 @117` : `${x} @65 ${8 * k} @118 @65 255 @113`;
        switch (e.op) {
          case "countOneBits": return c(0) + " @105"; case "countLeadingZeros": return c(0) + " @103"; case "countTrailingZeros": return c(0) + " @104";
          case "reverseBits": return c(0) + " @16 lat"; case "firstTrailingBit": return c(0) + " @16 ftb"; case "firstLeadingBit": return c(0) + (b === "i" ? " @16 flbi" : " @16 flbu");
          case "abs": return c(0) + (b === "i" ? " @16 absi" : ""); case "sign": return c(0) + " @16 dau";
          case "min": case "max": return `${c(0)} ${c(1)} @16 ${e.op}${s}`; case "clamp": return `${c(0)} ${c(1)} @16 max${s} ${c(2)} @16 min${s}`;
          case "extractBits": return `${c(0)} ${c(1)} ${c(2)} @16 rut${b}`; case "insertBits": return `${c(0)} ${c(1)} ${c(2)} ${c(3)} @16 chen`;
          case "all": return D(k => c(0, k)).join(" ") + " @113".repeat(n0 - 1); case "any": return D(k => c(0, k)).join(" ") + " @114".repeat(n0 - 1);
          case "dot": return cong(D(k => `${c(0, k)} ${c(1, k)} @108`));
          case "dot4U8Packed": case "dot4I8Packed": { const I = e.op[4] === "I"; return cong([0, 1, 2, 3].map(k => `${byte(c(0), k, I)} ${byte(c(1), k, I)} @108`)); }
          case "pack4xU8": case "pack4xI8": return hoac(D(k => `${c(0, k)} @65 255 @113 @65 ${8 * k} @116`));
          case "pack4xU8Clamp": return hoac(D(k => `${c(0, k)} @65 255 @16 minu @65 ${8 * k} @116`)); case "pack4xI8Clamp": return hoac(D(k => `${kep(-128, 127, c(0, k), "s")} @65 255 @113 @65 ${8 * k} @116`));
          case "unpack4xU8": return byte(c(0), i, false); case "unpack4xI8": return byte(c(0), i, true);
        }
      }
    }
    throw Error("r " + e.k + " " + e.op);
  }
  const nh = k => { const i = nhan.lastIndexOf(k); return nhan.length - 1 - i; }, thoat = () => { for (let i = nhan.length - 1; i >= 0; i--) if (nhan[i] === "brk") return nhan.length - 1 - i; };
  const ghi = (v, t, F) => { const ts = t.map(() => tam()); return t.map((x, k) => `${x} @33 ${ts[k]}`).join(" ") + "\n" + F(ts); };
  const D = (n, f) => Array.from({ length: n }, (_, k) => f(k));
  const vao = (k, f) => { nhan.push(k); const s = f(); nhan.pop(); return s; };
  function st(L) { return L.map(s => { const n = s.v ? n_(s.v.t) : 0; switch (s.k) {
    case "khai": if (s.v.m) { const M = ma(s.v); return D(s.v.m, j => D(n, k => `@65 ${M + (j * n + k) * 4} ${s.c.length ? r(s.c[j], k) : "@65 0"} @54 2 0`).join(" ")).join("\n"); }
      return ghi(s.v, D(n, k => r(s.c[0], k)), ts => ts.map((t, k) => `@32 ${t} @33 ${lo(s.v) + k}`).join(" "));
    case "gan": case "gantp": case "gantpd": {
      if (s.k === "gantpd") { const a = tam(), b = tam(); return `${r(s.j, 0)} @65 ${n} @112 @33 ${a} ${r(s.c[0], 0)} @33 ${b}\n` + D(n, k => `@32 ${b} @32 ${lo(s.v) + k} @32 ${a} @65 ${k} @70 @27 @33 ${lo(s.v) + k}`).join(" "); }
      const ks = s.k === "gantp" ? [s.tp] : D(n, k => k); let p = "", A;
      if (s.v.m) { A = tam(); p = `${r(s.i, 0)} @65 ${s.v.m} @112 @65 ${n * 4} @108 @33 ${A}\n`; }
      const doc = k => s.v.m ? `@32 ${A} @40 2 ${ma(s.v) + k * 4}` : `@32 ${lo(s.v) + k}`;
      return p + ghi(s.v, ks.map((k, j) => { const x = r(s.c[0], n_(s.c[0].t) === 1 ? 0 : k); return s.op ? hai(s.op, s.v.t[0], doc(k), x) : x; }), ts => ts.map((t, j) => s.v.m ? `@32 ${A} @32 ${t} @54 2 ${ma(s.v) + ks[j] * 4}` : `@32 ${t} @33 ${lo(s.v) + ks[j]}`).join(" "));
    }
    case "neu": return `${r(s.dk, 0)} @4 64\n${vao("if", () => st(s.a) + (s.b ? "\n@5\n" + st(s.b) : ""))}\n@11`;
    case "for": case "while": { const v = lo(s.v); return `@65 0 @33 ${v} @2 64 @3 64\n${vao("brk", () => vao("top", () => `@32 ${v} ${r(s.B, 0)} @73 @69 @13 1 @2 64\n${vao("cont", () => st(s.a))}\n@11 @32 ${v} @65 1 @106 @33 ${v} @12 0`))}\n@11 @11`; }
    case "loop": { const v = lo(s.v); return `@65 0 @33 ${v} @2 64 @3 64\n${vao("brk", () => vao("top", () => `@2 64\n${vao("cont", () => st(s.a))}\n@11 @32 ${v} @65 1 @106 @34 ${v} ${r(s.B, 0)} @73 @13 0`))}\n@11 @11`; }
    case "switch": { const t = tam(), di = j => j === s.ca.length ? st(s.md) : `@32 ${t} @65 ${s.ca[j].v[0] | 0} @70 @4 64\n${vao("if", () => st(s.ca[j].a) + "\n@5\n" + di(j + 1))}\n@11`; return `${r(s.c[0], 0)} @33 ${t} @2 64\n${vao("brk", () => di(0))}\n@11`; }
    case "tra": return D(n_(ff.t), k => `@32 ${ff.tpi} @65 ${k} @70 @4 64 ${r(s.c[0], k)} @15 @11`).join(" ");
    case "break": return `@12 ${thoat()}`; case "continue": return `@12 ${nh("cont")}`;
  } }).join("\n"); }
  const ham = (dau, ts, f) => { loc = new Map(); so = 0; nhan = []; ts.forEach(lo); const tpi = so; if (ff) { ff.tpi = so++; } const p = so, s = f(); return `${dau(p)}\n${so > p ? "@0:2" + " 127".repeat(so - p) + "\n" : ""}${s}\n@11\n`; };
  const G = B.hams.map(f => { ff = { t: f.t }; return ham(p => `@0:1 -${f.ten}${" 127".repeat(p)} : 127`, f.ts, () => st(f.a) + "\n" + D(n_(f.t) - 1, k => `@32 ${ff.tpi} @65 ${k} @70 @4 64 ${r(f.tra, k)} @15 @11`).join(" ") + " " + r(f.tra, n_(f.t) - 1)); });
  ff = null;
  const M = ham(() => "@0:1 chay 127 :", [{ id: -1, t: "u1" }], () => "@32 0 @36 hang\n" + st(B.a) + "\n" + B.ra.map((e, i) => `@35 hang @65 5 @116 ${r(e, 0)} @54 2 ${OUT + i * 4}`).join("\n"));
  return "@0:5 1 1\n@0:7 2 0 nho\n@0:6 127 1 0 hang\n" + Object.values(HS).join("\n") + "\n" + G.join("") + M;
}
function vao(seed = 1) { const R = lcg(seed ^ 0x5bd1e995), a = new Uint32Array(N * 8); for (let i = 0; i < a.length; i++) a[i] = R() < .6 ? HAY[Math.floor(R() * HAY.length)] : R() * 4294967296; return a; }
module.exports = { sinh, wgsl, lenh, vao, hang, N, OUT };
if (require.main === module) { const B = sinh(+process.argv[2] || 1); console.log(process.argv[3] === "x" ? lenh(B) : wgsl(B)); }
