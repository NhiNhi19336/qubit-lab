// Copyright 2026 Lê Nguyễn Tuệ Nhi
// SPDX-License-Identifier: Apache-2.0
//
// Kiểm app so với neutral-assembly: www/wasm.js khớp đầu ra ghép từ commit ghim; mạch của app (qua may.js)
// khớp mô hình tham chiếu JS độc lập luong-tu/tham-chieu.js, cả có nhiễu; mã lặp đúng lý thuyết.
// Chạy: NA=<bản clone neutral-assembly> node --test tests/
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const NA = process.env.NA;
if (!NA) throw new Error("đặt biến NA = đường dẫn bản clone neutral-assembly");
const W = require("../www/wasm.js");
const May = require("../www/may.js");
const { assemble } = require(path.resolve(NA, "src", "ghep.js"));
const { State, Rng, noise, noisePauli, idle } = require(path.resolve(NA, "luong-tu", "tham-chieu.js"));
const EPS = 1e-12;

function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Mạch ngẫu nhiên theo dạng cột của app: mỗi qubit tối đa một cổng mỗi cột.
function mach(r, n, soCot) {
  const cot = [];
  for (let c = 0; c < soCot; c++) {
    const ranh = new Set(Array.from({ length: n }, (_, q) => q)), col = [];
    for (let k = 0; k < n; k++) {
      if (r() < 0.3 || !ranh.size) continue;
      const ds = [...ranh], q = ds[Math.floor(r() * ds.length)];
      const g = ["h", "x", "y", "z", "s", "t", "rz", "cnot"][Math.floor(r() * 8)];
      if (g === "cnot") {
        const khac = ds.filter(x => x !== q); if (!khac.length) continue;
        const t = khac[Math.floor(r() * khac.length)]; col.push({ g, q, t }); ranh.delete(q); ranh.delete(t);
      } else { const o = { g, q }; if (g === "rz") o.th = (r() * 2 - 1) * 7; col.push(o); ranh.delete(q); }
    }
    cot.push(col);
  }
  return cot;
}
const thamChieu = o => o.g === "cnot" ? ["cnot", o.q, o.t] : o.g === "rz" ? ["rz", o.q, o.th] : [o.g, o.q];

test("www/wasm.js khớp ghép từ commit ghim / embedded wasm matches", () => {
  const sha = b => crypto.createHash("sha256").update(b).digest("hex");
  for (const [k, f] of [["luongTu", "luong-tu/luong-tu.lenh"], ["giaiMa", "giai-ma/giai-ma.lenh"]]) {
    const a = Buffer.from(assemble(fs.readFileSync(path.join(NA, f), "utf8")).bytes);
    assert.equal(sha(Buffer.from(W[k], "base64")), sha(a), f);
  }
});

test("mạch không nhiễu khớp tham chiếu, 1..5 qubit, 300 mạch", async () => {
  const { lt } = await May.nap(W);
  const r = rng(7);
  let lech = 0;
  for (let i = 0; i < 300; i++) {
    const n = 1 + (i % 5), cot = mach(r, n, 10);
    const a = May.chay(lt, n, cot, null), s = new State(n);
    for (const c of cot) for (const o of c) s.apply(thamChieu(o));
    s.probs().forEach((p, k) => { lech = Math.max(lech, Math.abs(p - a.p[k])); });
    assert.ok(Math.abs(a.tong - 1) <= EPS);
  }
  assert.ok(lech <= EPS, "lệch " + lech);
});

test("mạch có nhiễu sau mỗi cổng khớp tham chiếu cùng hạt giống", async () => {
  const { lt } = await May.nap(W);
  const r = rng(11);
  for (let i = 0; i < 40; i++) {
    const n = 1 + (i % 5), cot = mach(r, n, 8), N = 50, hat = 100 + i, nh = { kieu: "cong", px: 0.07, pz: 0.05 };
    const a = May.chay(lt, n, cot, nh, N, hat);
    const g = new Rng(hat), tb = new Array(1 << n).fill(0);
    for (let j = 0; j < N; j++) {
      const s = new State(n);
      for (const c of cot) {
        if (!c.length) continue;
        const cham = [];
        for (const o of c) { s.apply(thamChieu(o)); cham.push(o.q); if (o.g === "cnot") cham.push(o.t); }
        for (const q of cham.sort((x, y) => x - y)) noise(s, g, q, nh.px, nh.pz);
      }
      s.probs().forEach((p, k) => { tb[k] += p / N; });
    }
    tb.forEach((p, k) => assert.ok(Math.abs(p - a.p[k]) <= 1e-12, `mạch ${i} k ${k}: ${p} vs ${a.p[k]}`));
  }
});

test("nhiễu để yên T1/T2 khớp tham chiếu cùng hạt giống", async () => {
  const { lt } = await May.nap(W);
  const r = rng(13), nh = { kieu: "yen", t: 3, T1: 50, T2: 40 };
  const { px, pz } = idle(nh.t, nh.T1, nh.T2);
  assert.ok(Math.abs(lt.idle_px(nh.t, nh.T1, nh.T2) - px) <= 1e-15 && Math.abs(lt.idle_pz(nh.t, nh.T1, nh.T2) - pz) <= 1e-15);
  for (let i = 0; i < 20; i++) {
    const n = 1 + (i % 5), cot = mach(r, n, 6), N = 40, hat = 500 + i;
    const a = May.chay(lt, n, cot, nh, N, hat);
    const g = new Rng(hat), tb = new Array(1 << n).fill(0);
    for (let j = 0; j < N; j++) {
      const s = new State(n);
      for (const c of cot) {
        if (!c.length) continue;
        for (const o of c) s.apply(thamChieu(o));
        for (let q = 0; q < n; q++) noisePauli(s, g, q, px, px, pz);
      }
      s.probs().forEach((p, k) => { tb[k] += p / N; });
    }
    tb.forEach((p, k) => assert.ok(Math.abs(p - a.p[k]) <= 1e-12, `mạch ${i} k ${k}`));
  }
});

test("mã lặp: lỗi logic khi và chỉ khi lật >= 2, tỉ lệ khớp 3p² − 2p³ trong 5 độ lệch chuẩn", async () => {
  const { lt, gm } = await May.nap(W);
  lt.noise_seed(2026);
  for (let i = 0; i < 5000; i++) {
    const r = May.maLapMot(lt, gm, 0.2);
    assert.equal(!r.dung, r.lat.reduce((a, b) => a + b, 0) >= 2);
  }
  for (const p of [0.02, 0.1, 0.25, 0.4]) {
    const N = 20000, r = May.maLap(lt, gm, p, N, 2026), sd = q => Math.sqrt(q * (1 - q) / N);
    assert.ok(Math.abs(r.coMa - r.lyThuyet) <= 5 * sd(r.lyThuyet), `p ${p}: ${r.coMa} vs ${r.lyThuyet}`);
    assert.ok(Math.abs(r.khongMa - p) <= 5 * sd(p), `p ${p} không mã: ${r.khongMa}`);
  }
});

test("bản cố ý hỏng bị bắt: tham chiếu đảo CNOT, quên nhiễu qubit đích CNOT", async () => {
  const { lt } = await May.nap(W);
  const cot = [[{ g: "h", q: 0 }, { g: "x", q: 2 }], [{ g: "cnot", q: 0, t: 1 }], [{ g: "t", q: 1 }, { g: "h", q: 2 }], [{ g: "cnot", q: 2, t: 0 }]];
  const a = May.chay(lt, 3, cot, null), s = new State(3);
  for (const c of cot) for (const o of c) s.apply(o.g === "cnot" ? ["cnot", o.t, o.q] : thamChieu(o));
  assert.ok(s.probs().some((p, k) => Math.abs(p - a.p[k]) > 1e-6), "CNOT đảo phải lệch");
  const nh = { kieu: "cong", px: 0.3, pz: 0.3 }, b = May.chay(lt, 3, cot, nh, 200, 9);
  const g = new Rng(9), tb = new Array(8).fill(0);
  for (let j = 0; j < 200; j++) {
    const s2 = new State(3);
    for (const c of cot) { const cham = []; for (const o of c) { s2.apply(thamChieu(o)); cham.push(o.q); } for (const q of cham.sort((x, y) => x - y)) noise(s2, g, q, nh.px, nh.pz); }
    s2.probs().forEach((p, k) => { tb[k] += p / 200; });
  }
  assert.ok(tb.some((p, k) => Math.abs(p - b.p[k]) > 1e-6), "quên nhiễu đích CNOT phải lệch");
});
