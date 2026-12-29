// node so.js <hạt> <số bài> <máy,máy>: so bộ dịch WGSL với bản tham chiếu @_x (chạy bằng V8)
"use strict";
const fs = require("fs"), cp = require("child_process"), S = require("./sinh.js");
const G = (process.env.SAN || "/tmp/san") + "/gpu", { assemble } = require((process.env.ATX || "/tmp/neutral-assembly") + "/src/ghep.js");
const MAY = { "dawn-vk": ["node", [__dirname + "/dawn.mjs", "vulkan"]], "dawn-gl": ["node", [__dirname + "/dawn.mjs", "opengles"]], "naga-vk": [G + "/naga/target/release/may-naga", ["vulkan"]], "naga-gl": [G + "/naga/target/release/may-naga", ["gles"]] };
const env = { ...process.env, LD_LIBRARY_PATH: G + "/lib", LIBGL_ALWAYS_SOFTWARE: "1", EGL_PLATFORM: "surfaceless", LP_NUM_THREADS: "1", MESA_SHADER_CACHE_DISABLE: "true", VK_ICD_FILENAMES: "/usr/share/vulkan/icd.d/lvp_icd.json" };
function chay(m, dir, tmax = 100000) {
  const files = fs.readdirSync(dir).filter(x => x.endsWith(".wgsl")).map(x => x.slice(0, -5)).sort(), out = new Map(), [c, a] = MAY[m];
  return new Promise(res => { const tiep = from => {
    const p = cp.spawn(c, [...a, dir, String(from)], { env, cwd: "/tmp/none", stdio: ["ignore", "pipe", "ignore"] }); let s = "", het = 0; const h = setTimeout(() => { het = 1; p.kill("SIGKILL"); }, tmax);
    p.stdout.on("data", d => s += d); p.on("close", (code, sig) => { clearTimeout(h); const L = s.split("\n"); L.pop(); L.splice(0, L.length, ...L.filter(l => l.startsWith("@@")).map(l => l.slice(2))); L.forEach(l => { const i = l.indexOf(" "); out.set(l.slice(0, i), l.slice(i + 1)); }); const n = from + L.length;
      if (n < files.length && !het) { out.set(files[n], "CHET " + (sig || code)); tiep(n + 1); } else { for (const f of files) if (!out.has(f)) out.set(f, "TREO"); res(out); } });
  }; tiep(0); });
}
function mau(B, v) { // tham chiếu
  const x = new WebAssembly.Instance(new WebAssembly.Module(ghep(S.lenh(B)))).exports;
  const M = new Uint32Array(x.nho.buffer); M.set(v); for (let i = 0; i < S.N; i++) x.chay(i);
  return [...M.slice(S.OUT / 4, S.OUT / 4 + S.N * 8)].map(y => y.toString(16)).join(" ");
}
const ghep = s => { const x = assemble(s); return x.bytes || x.wasm || x; };
const loai = (m, x) => x === m ? "" : /^(LOI|CHET|TREO)/.test(x) ? x.replace(/\d+/g, "N").slice(0, 160) : "SAI-SO";
async function soBo(Bs, ms, dir, v = S.vao()) { // Bs: [[tên, cây]] -> [[tên, máy, loại]]
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(dir + "/vao.bin", Buffer.from(v.buffer));
  const M = new Map(); for (const [t, B] of Bs) { try { M.set(t, mau(B, v)); } catch (e) { M.set(t, "MAU " + e.message); continue; } fs.writeFileSync(`${dir}/${t}.wgsl`, S.wgsl(B)); }
  const R = await Promise.all(ms.map(m => chay(m, dir))), kq = [];
  for (const [t] of Bs) { const g = M.get(t); if (g.startsWith("MAU")) { kq.push([t, "mau", g.slice(0, 200)]); continue; } ms.forEach((m, i) => { const l = loai(g, R[i].get(t)); if (l) kq.push([t, m, l]); }); }
  return kq;
}
module.exports = { soBo, mau, chay, loai };
if (require.main === module) (async () => {
  const [h, k, ms = "dawn-vk,naga-vk"] = process.argv.slice(2), t0 = Date.now(), Bs = Array.from({ length: +k }, (_, i) => [String(+h + i).padStart(8, "0"), S.sinh(+h + i)]);
  const kq = await soBo(Bs, ms.split(","), (process.env.SAN || "/tmp/san") + "/gpu/dot-" + h), g = {}; for (const [t, m, l] of kq) (g[m + " | " + l] ||= []).push(+t);
  console.log(`${k} bài x ${ms}, ${Math.round((Date.now() - t0) / 1000)} s`); for (const x of Object.keys(g).sort()) console.log(g[x].length, x, g[x].slice(0, 5).join(","));
})();
