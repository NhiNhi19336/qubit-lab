// Máy "đi vòng": cho tệp qua một công cụ (tối ưu, đổi ra chữ rồi ghép lại, dịch ra C) rồi mới chạy. In như chay.js.
// node qua.mjs <kiểu> <thư mục> [từ tệp thứ]
import fs from "node:fs"; import cp from "node:child_process"; import os from "node:os"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), ATX = process.env.ATX || "/tmp/neutral-assembly";
const [kieu, dir, tu = "0"] = process.argv.slice(2), G = process.env.SAN || "/tmp/san", W = G + "/nguon/wabt", NAMES = ["k0", "k1", "k2", "k3", "k4", "k5", "k6", "k7", "m"];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "qua-")), sh = (c, a) => { const r = cp.spawnSync(c, a, { maxBuffer: 1 << 28 }); if (r.status !== 0) throw Error((r.signal || "") + " " + r.stderr.toString().slice(0, 300)); return r.stdout; };
const v8 = b => { const x = new WebAssembly.Instance(new WebAssembly.Module(b)).exports; return NAMES.map(n => { if (!x[n]) return "-"; try { return BigInt.asUintN(64, x[n]()).toString(16); } catch { return "T"; } }); };
const B = kieu.startsWith("bin") ? (await import(G + "/npm/node_modules/binaryen/index.js")).default : null;
const F2 = B && (B.Features.MutableGlobals | B.Features.NontrappingFPToInt | B.Features.SIMD128 | B.Features.BulkMemory | B.Features.BulkMemoryOpt | B.Features.SignExt | B.Features.ReferenceTypes | B.Features.Multivalue);
const doc = b => B.readBinary(b, F2);
const K = {
  "bin-chu": b => { const m = doc(b), t = m.emitText(); m.dispose(); const n = B.parseText(t, F2); const o = n.emitBinary(); n.dispose(); return v8(o); },
  "wabt-chu": (b, f) => { sh(W + "/bin/wasm2wat", [f, "-o", tmp + "/a.wat"]); sh(W + "/bin/wat2wasm", [tmp + "/a.wat", "-o", tmp + "/a.wasm"]); return v8(fs.readFileSync(tmp + "/a.wasm")); },
  "wabt-interp": (b, f) => { const r = sh(W + "/bin/wasm-interp", ["--run-all-exports", f]).toString(), o = {}; for (const l of r.split("\n")) { const m = l.match(/^(\w+)\(\) => (?:i64:(\d+)|(error.*))/); if (m) o[m[1]] = m[2] ? BigInt(m[2]).toString(16) : "T"; } return NAMES.map(n => o[n] ?? "-"); },
  wasm2c: (b, f) => {
    const ex = WebAssembly.Module.exports(new WebAssembly.Module(b)).map(e => e.name);
    sh(W + "/bin/wasm2c", [f, "-n", "x", "-o", tmp + "/x.c"]);
    // khai sẵn kiểu v128 cho mã C do wasm2c sinh ra
    fs.writeFileSync(tmp + "/v.h", "#ifndef __ASSEMBLER__\n#include <simde/wasm/simd128.h>\n#define WASM_RT_SIMD_TYPE_DEFINED\ntypedef simde_v128_t v128;\n#endif\n");
    fs.writeFileSync(tmp + "/main.c", `#include "wasm-rt.h"\n#include "wasm-rt-exceptions.h"\n#include "wasm-rt-impl.h"\n#include "x.h"\n#include <stdio.h>\nstatic w2c_x x;\n#define R(n) { if (wasm_rt_impl_try()) printf("T "); else printf("%llx ", (unsigned long long)w2c_x_##n(&x)); }\nint main(void){ wasm_rt_init(); if (wasm_rt_impl_try()) { puts("LOI"); return 0; } wasm2c_x_instantiate(&x); ${NAMES.map(n => ex.includes(n) ? `R(${n})` : 'printf("- ");').join(" ")} return 0; }`);
    sh(process.env.CC || "clang", [process.env.OPT || "-O1", "-w", "-msse4.1", "-I" + tmp, "-include", tmp + "/v.h", "-I" + W + "/wasm2c", "-I" + W + "/third_party/simde", "-DSIMDE_ENABLE_NATIVE_ALIASES", tmp + "/x.c", tmp + "/main.c", ...["", "-mem", "-exceptions"].map(s => `${W}/wasm2c/wasm-rt${s}-impl.c`), "-lm", "-o", tmp + "/x"]);
    return sh(tmp + "/x", []).toString().trim().split(" ");
  },
};
// bộ dịch x86-64 của chính @_x. Tệp chạy dừng ở bẫy đầu tiên, nên các lệnh gọi sau bẫy ghi "?" (không so).
K["atx-x64"] = b => {
  const X = require(ATX + "/src/x64.js").compile(b), ex = NAMES.filter(n => X.funcs.some(f => f.name === n)); fs.writeFileSync(tmp + "/p.s", X.asm);
  sh("clang", ["--target=x86_64-linux-gnu", "-c", tmp + "/p.s", "-o", tmp + "/p.o"]); sh("ld.lld", ["-static", "-e", "_start", tmp + "/p.o", "-o", tmp + "/p"]);
  const S = X.wide ? 16 : 8, inp = Buffer.alloc(8 * ex.length); ex.forEach((n, i) => inp.writeBigUInt64LE(BigInt(X.funcs.find(f => f.name === n).index), 8 * i));
  const r = cp.spawnSync(tmp + "/p", [], { input: inp, maxBuffer: 1 << 26 }); if (r.signal) throw Error("chết " + r.signal);
  return NAMES.map(n => { const i = ex.indexOf(n), at = i * (8 + S) + 8; return i < 0 ? "-" : at + S <= r.stdout.length ? r.stdout.readBigUInt64LE(at).toString(16) : at - 8 === r.stdout.length ? "T" : "?"; });
};
for (const l of [0, 1, 2, 3, 4]) K["bin-O" + l] = b => { const m = doc(b); B.setOptimizeLevel(l); B.setShrinkLevel(l === 1 ? 2 : 0); m.optimize(); const o = m.emitBinary(); m.dispose(); return v8(o); };
for (const f of fs.readdirSync(dir).filter(x => x.endsWith(".wasm")).sort().slice(+tu)) {
  process.stdout.write(f.slice(0, -5)); let o;
  try { o = K[kieu](fs.readFileSync(dir + "/" + f), dir + "/" + f); } catch (e) { o = ["LOI", String(e.message || e).replace(/\s+/g, " ").slice(0, 200)]; }
  console.log(" " + o.join(" "));
}
fs.rmSync(tmp, { recursive: true, force: true });
