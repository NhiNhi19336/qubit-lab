// Copyright 2026 Lê Nguyễn Tuệ Nhi
// SPDX-License-Identifier: Apache-2.0
//
// app.js: giao diện. Phép tính nằm trong may.js -> luong-tu.wasm, giai-ma.wasm.
"use strict";
(async function () {
  const $ = id => document.getElementById(id);
  const SO_COT = 10, CONG = ["h", "x", "y", "z", "s", "t", "rz", "cnot", "xoa"];
  const TEN = { h: "H", x: "X", y: "Y", z: "Z", s: "S", t: "T", rz: "Rz", cnot: "CNOT", xoa: "Xóa" };
  const GOC = { "0.39269908169872414": "π/8", "0.7853981633974483": "π/4", "1.5707963267948966": "π/2", "3.141592653589793": "π", "-1.5707963267948966": "−π/2" };
  const { lt, gm } = await May.nap(WASM);
  $("nguon").textContent = "Mô-đun ghép từ neutral-assembly " + WASM.nguon.slice(0, 7) + ".";

  // Trạng thái: n qubit, cot[i] = danh sách cổng ở bước i.
  let st = { n: 2, cot: [], cong: "h", nhieu: false, kieu: "cong" };
  try { const s = JSON.parse(localStorage.getItem("qubit") || "null"); if (s && s.n >= 1 && s.n <= 5 && Array.isArray(s.cot)) st = Object.assign(st, s); } catch (e) { /* bỏ qua bản lưu hỏng */ }
  while (st.cot.length < SO_COT) st.cot.push([]);
  st.cot.length = SO_COT;
  let cho = null;                                     // ô điều khiển CNOT đang chờ đích / pending CNOT control
  const luu = () => { try { localStorage.setItem("qubit", JSON.stringify({ n: st.n, cot: st.cot, cong: st.cong, nhieu: st.nhieu, kieu: st.kieu })); } catch (e) { /* đầy bộ nhớ */ } };

  // ---- tab ----
  $("tab").onclick = e => {
    const t = e.target.dataset.t; if (!t) return;
    for (const b of $("tab").children) b.classList.toggle("bat", b.dataset.t === t);
    for (const id of ["mach", "sua", "ve"]) $(id).classList.toggle("an", id !== t);
  };

  // ---- số qubit, mẫu, bảng cổng ----
  for (let n = 1; n <= 5; n++) { const b = document.createElement("button"); b.textContent = n; b.dataset.n = n; $("soQ").append(b); }
  $("soQ").onclick = e => {
    const n = +e.target.dataset.n; if (!n) return;
    st.n = n; cho = null;
    st.cot = st.cot.map(c => c.filter(o => o.q < n && (o.g !== "cnot" || o.t < n)));
    ve();
  };
  $("mau").onclick = e => {
    const m = e.target.dataset.m; if (!m) return;
    const rong = () => Array.from({ length: SO_COT }, () => []);
    st.cot = rong(); cho = null;
    if (m === "chong") for (let q = 0; q < st.n; q++) st.cot[0].push({ g: "h", q });
    if (m === "bell") { st.n = Math.max(st.n, 2); st.cot[0].push({ g: "h", q: 0 }); st.cot[1].push({ g: "cnot", q: 0, t: 1 }); }
    if (m === "ghz") { st.n = Math.max(st.n, 3); st.cot[0].push({ g: "h", q: 0 }); for (let q = 1; q < st.n; q++) st.cot[q].push({ g: "cnot", q: q - 1, t: q }); }
    ve();
  };
  for (const g of CONG) { const b = document.createElement("button"); b.className = "cong"; b.textContent = TEN[g]; b.dataset.g = g; $("bangCong").append(b); }
  $("bangCong").onclick = e => { const g = e.target.dataset.g; if (!g) return; st.cong = g; cho = null; ve(); };

  // ---- lưới ----
  const chiem = (c, q) => st.cot[c].find(o => o.q === q || (o.g === "cnot" && o.t === q));
  const giua = (c, q) => st.cot[c].find(o => o.g === "cnot" && q > Math.min(o.q, o.t) && q < Math.max(o.q, o.t));
  $("luoi").onclick = e => {
    const td = e.target.closest("button[data-c]"); if (!td) return;
    const c = +td.dataset.c, q = +td.dataset.q, o = chiem(c, q);
    if (o) { st.cot[c].splice(st.cot[c].indexOf(o), 1); cho = null; return ve(); }
    if (st.cong === "xoa") return;
    if (st.cong === "cnot") {
      if (!cho || cho.c !== c) { cho = { c, q }; return ve(); }
      if (cho.q !== q) {
        const lo = Math.min(cho.q, q), hi = Math.max(cho.q, q);
        for (let k = lo; k <= hi; k++) { const x = chiem(c, k); if (x) st.cot[c].splice(st.cot[c].indexOf(x), 1); }
        st.cot[c].push({ g: "cnot", q: cho.q, t: q });
      }
      cho = null; return ve();
    }
    if (giua(c, q)) return;
    const moi = { g: st.cong, q };
    if (st.cong === "rz") moi.th = +$("goc").value;
    st.cot[c].push(moi); ve();
  };
  function nhanO(c, q) {
    const o = chiem(c, q);
    if (!o) return giua(c, q) ? "│" : "";
    if (o.g === "cnot") return o.q === q ? "●" : "⊕";
    if (o.g === "rz") return "Rz";
    return TEN[o.g];
  }
  function veLuoi() {
    let h = "";
    for (let q = st.n - 1; q >= 0; q--) {
      h += `<tr><th>q${q}</th>`;
      for (let c = 0; c < SO_COT; c++) {
        const o = chiem(c, q), lop = ["o", o ? "co" : "", !o && giua(c, q) ? "noi" : "", cho && cho.c === c && cho.q === q ? "cho" : ""].join(" ");
        const tip = o && o.g === "rz" ? ` title="Rz(${GOC[String(o.th)] || o.th})"` : "";
        h += `<td><button class="${lop}" data-c="${c}" data-q="${q}"${tip}>${nhanO(c, q)}</button></td>`;
      }
      h += "</tr>";
    }
    $("luoi").innerHTML = h;
  }

  // ---- nhiễu ----
  const so = id => +$(id).value;
  function cauHinhNhieu() {
    if (!st.nhieu) return null;
    if (st.kieu === "cong") return { kieu: "cong", px: so("px"), pz: so("pz") };
    let T1 = so("T1"), T2 = so("T2");
    if (T2 > 2 * T1) { T2 = 2 * T1; $("T2").value = T2; }       // luong-tu cần 0 < T2 <= 2·T1
    return { kieu: "yen", t: so("t"), T1, T2 };
  }
  $("batNhieu").onchange = () => { st.nhieu = $("batNhieu").checked; ve(); };
  $("kieuNhieu").onclick = e => { const k = e.target.dataset.k; if (!k) return; st.kieu = k; ve(); };
  for (const id of ["px", "pz", "t", "T1", "T2", "soLan", "hat"]) $(id).oninput = () => tinh();

  // ---- kết quả ----
  const nhan = (k, n) => "|" + k.toString(2).padStart(n, "0") + "⟩";
  const pt = x => (x * 100).toFixed(x >= 0.9995 || x < 0.0005 ? 0 : 1) + "%";
  let hen = 0;
  function tinh() {
    clearTimeout(hen);
    hen = setTimeout(() => {
      const nh = cauHinhNhieu();
      $("vPx").textContent = so("px").toFixed(3); $("vPz").textContent = so("pz").toFixed(3);
      $("vT").textContent = so("t"); $("vT1").textContent = so("T1"); $("vT2").textContent = so("T2");
      const ly = May.chay(lt, st.n, st.cot, null);
      const co = nh ? May.chay(lt, st.n, st.cot, nh, Math.min(5000, Math.max(1, so("soLan") | 0)), so("hat")) : null;
      let h = "";
      for (let k = 0; k < ly.p.length; k++) {
        h += `<div class="dong"><span>${nhan(k, st.n)}</span><div class="cot${co ? " hai" : ""}"><i style="width:${ly.p[k] * 100}%"></i>`;
        if (co) h += `<i class="n" style="width:${co.p[k] * 100}%"></i>`;
        h += `</div><span class="so">${co ? pt(co.p[k]) : pt(ly.p[k])}</span></div>`;
      }
      $("ketQua").innerHTML = h;
      const p1 = Array.from({ length: st.n }, (_, q) => `q${q}: ${pt(lt.prob1(q))}`).join(" · ");
      // lt.prob1 đọc trạng thái lần chạy cuối; khi có nhiễu đó là một lần ngẫu nhiên nên chỉ hiện lúc không nhiễu.
      $("tongP").textContent = co
        ? `Thanh trên: lý tưởng. Thanh dưới và số: có nhiễu, trung bình ${$("soLan").value} lần. Tổng xác suất ${co.tong.toFixed(12)}.`
        : `Xác suất ra 1: ${p1}. Tổng xác suất ${ly.tong.toFixed(12)}.`;
    }, 60);
  }
  function ve() {
    for (const b of $("soQ").children) b.classList.toggle("bat", +b.dataset.n === st.n);
    for (const b of $("bangCong").children) b.classList.toggle("bat", b.dataset.g === st.cong);
    for (const b of $("kieuNhieu").children) b.classList.toggle("bat", b.dataset.k === st.kieu);
    $("dongGoc").classList.toggle("an", st.cong !== "rz");
    $("huong").textContent = st.cong === "cnot" ? (cho ? `Điều khiển q${cho.q}. Chạm ô đích cùng cột.` : "Chạm ô điều khiển, rồi ô đích cùng cột.") : "Chọn cổng rồi chạm ô. Chạm ô đã có cổng để xóa.";
    $("batNhieu").checked = st.nhieu;
    $("khungNhieu").classList.toggle("an", !st.nhieu);
    $("nhieuCong").classList.toggle("an", st.kieu !== "cong");
    $("nhieuYen").classList.toggle("an", st.kieu !== "yen");
    veLuoi(); luu(); tinh();
  }

  // ---- sửa lỗi ----
  const vP = () => { $("vP").textContent = so("p").toFixed(2); };
  $("p").oninput = vP; vP();
  let hatMot = 1;
  $("motLan").onclick = () => {
    lt.noise_seed(Date.now() >>> 0 ^ hatMot++);
    const r = May.maLapMot(lt, gm, so("p"));
    const qb = r.lat.map((b, q) => `<span class="qb${b ? " lat" : ""}">q${q}</span>`).join("");
    const sua = [0, 1, 2].filter(q => (r.sua >> q) & 1);
    $("ketMot").innerHTML = `<p>Lật: ${qb}</p><p>Hội chứng (q4 q3): ${r.s1}${r.s0}</p>` +
      `<p>rep_decode sửa: ${sua.length ? sua.map(q => "q" + q).join(", ") : "không sửa"}</p>` +
      `<p class="${r.dung ? "" : "chu-y"}">${r.dung ? "Qubit logic còn đúng." : "Lỗi logic: lật từ 2 qubit trở lên, giải mã đoán sai."}</p>`;
  };
  $("nhieuLan").onclick = () => {
    const p = so("p"), r = May.maLap(lt, gm, p, 5000, 2026);
    $("ketNhieu").innerHTML = `<table class="bang">
      <tr><td>Một qubit không mã hóa, tỉ lệ lỗi đo được</td><td>${pt(r.khongMa)}</td></tr>
      <tr><td>Mã lặp 3 qubit, tỉ lệ lỗi logic đo được</td><td>${pt(r.coMa)}</td></tr>
      <tr><td>Lý thuyết 3p² − 2p³</td><td>${pt(r.lyThuyet)}</td></tr></table>
      <p class="ghi">${p < 0.5 ? "Mã chỉ có lợi khi p nhỏ hơn 0,5." : "Ở p = 0,5 mã không còn lợi."} Hạt giống 2026, 5 000 lần.</p>`;
  };

  ve();
})().catch(e => { document.body.insertAdjacentHTML("beforeend", `<p style="color:#D49A8A">Không nạp được mô-đun: ${String(e.message || e).replace(/[<>&]/g, "")}</p>`); });
