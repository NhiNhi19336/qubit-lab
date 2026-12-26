// Copyright 2026 Lê Nguyễn Tuệ Nhi
// SPDX-License-Identifier: Apache-2.0
//
// may.js: chạy mạch trên luong-tu.wasm và giải mã trên giai-ma.wasm (cả hai ghép từ @_x).
// Mọi phép tính lượng tử nằm trong .wasm; tệp này chỉ gọi hàm và cộng dồn kết quả.
// Đây là mô phỏng bằng số thực trên máy thường, không phải máy lượng tử thật.
(function (g) {
  "use strict";
  const giaiB64 = s => {
    if (typeof atob === "function") { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
    return new Uint8Array(Buffer.from(s, "base64"));
  };
  async function nap(W) {
    const [a, b] = await Promise.all([WebAssembly.instantiate(giaiB64(W.luongTu)), WebAssembly.instantiate(giaiB64(W.giaiMa))]);
    return { lt: a.instance.exports, gm: b.instance.exports };
  }

  // Một cổng: { g: "h"|"x"|"y"|"z"|"s"|"t"|"rz"|"cnot", q, t (đích CNOT), th (góc Rz) }
  function apCong(lt, o) {
    if (o.g === "cnot") lt.cnot(o.q, o.t);
    else if (o.g === "rz") lt.rz(o.q, o.th);
    else lt[o.g](o.q);
  }
  // nhieu: null | { kieu: "cong", px, pz } (sau mỗi cổng, lên qubit cổng chạm) | { kieu: "yen", t, T1, T2 } (mỗi bước, mọi qubit)
  function chayMot(lt, n, cot, nhieu) {
    if (lt.q_init(n) !== 0) throw new Error("số qubit ngoài 1..20");
    for (const c of cot) {
      if (!c.length) continue;
      const cham = [];
      for (const o of c) { apCong(lt, o); cham.push(o.q); if (o.g === "cnot") cham.push(o.t); }
      if (!nhieu) continue;
      if (nhieu.kieu === "cong") for (const q of cham.sort((a, b) => a - b)) lt.noise(q, nhieu.px, nhieu.pz);
      else for (let q = 0; q < n; q++) lt.noise_idle(q, nhieu.t, nhieu.T1, nhieu.T2);
    }
  }
  const xacSuat = (lt, n) => Array.from({ length: 1 << n }, (_, k) => lt.prob(k));
  // Không nhiễu: chạy một lần. Có nhiễu: chạy N lần cùng hạt giống, lấy trung bình xác suất.
  function chay(lt, n, cot, nhieu, N, hat) {
    if (!nhieu) { chayMot(lt, n, cot, null); return { p: xacSuat(lt, n), tong: lt.total_prob() }; }
    lt.noise_seed(hat >>> 0);
    const p = new Array(1 << n).fill(0);
    for (let i = 0; i < N; i++) { chayMot(lt, n, cot, nhieu); for (let k = 0; k < p.length; k++) p[k] += lt.prob(k); }
    return { p: p.map(x => x / N), tong: p.reduce((a, b) => a + b, 0) / N };
  }

  // Mã lặp 3 qubit (như bài thử của luong-tu): qubit 0 chuẩn bị H rồi T, mã hóa sang 0,1,2,
  // lật bit từng qubit với xác suất p, đo hội chứng vào qubit 3, 4, giải mã bằng rep_decode, sửa.
  function maLapMot(lt, gm, p) {
    lt.q_init(5); lt.h(0); lt.t(0);
    const f = new Float64Array(lt.memory.buffer, 0, 4), goc = [f[0], f[1], f[2], f[3]];
    lt.cnot(0, 1); lt.cnot(0, 2);
    const lat = [0, 1, 2].map(q => lt.noise(q, p, 0) & 1);
    lt.cnot(0, 3); lt.cnot(1, 3); lt.cnot(1, 4); lt.cnot(2, 4);
    const s0 = Math.round(lt.prob1(3)), s1 = Math.round(lt.prob1(4));
    const sua = Number(gm.rep_decode(3, BigInt(s0 | (s1 << 1))));
    for (let q = 0; q < 3; q++) if ((sua >> q) & 1) lt.x(q);
    const st = new Float64Array(lt.memory.buffer, 0, 64), k = (s0 | (s1 << 1)) << 3;
    const lech = (i, j) => Math.max(Math.abs(st[2 * i] - goc[0]), Math.abs(st[2 * i + 1] - goc[1]), Math.abs(st[2 * j] - goc[2]), Math.abs(st[2 * j + 1] - goc[3]));
    return { lat, s0, s1, sua, dung: lech(k, k | 7) <= 1e-12 };
  }
  function maLap(lt, gm, p, N, hat) {
    lt.noise_seed(hat >>> 0);
    let loi = 0;
    for (let i = 0; i < N; i++) loi += !maLapMot(lt, gm, p).dung;
    let tran = 0;                                         // một qubit không mã hóa / one unprotected qubit
    for (let i = 0; i < N; i++) { lt.q_init(1); tran += lt.noise(0, p, 0) & 1; }
    return { coMa: loi / N, khongMa: tran / N, lyThuyet: 3 * p * p - 2 * p ** 3 };
  }

  const API = { nap, chay, chayMot, apCong, xacSuat, maLapMot, maLap };
  if (typeof module !== "undefined") module.exports = API; else g.May = API;
})(typeof window !== "undefined" ? window : globalThis);
