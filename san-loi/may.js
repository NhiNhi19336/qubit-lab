// Danh sách máy và cách gọi. Mỗi máy: lệnh <thư mục> [từ tệp thứ]. In một dòng cho mỗi tệp. Chết giữa chừng thì ghi CHET rồi chạy tiếp.
"use strict";
const cp = require("child_process"), fs = require("fs");
const G = process.env.SAN || "/tmp/san", J = __dirname + "/may/chay.js", RU = G + "/may/rust/target/release/may-rust", GO = G + "/may/may-go", BUN = G + "/npm/node_modules/@oven/bun-linux-x64/bin/bun";
const MAY = {
  "v8-liftoff": ["node", ["--liftoff-only", J]], "v8-turbofan": ["node", ["--no-liftoff", "--no-wasm-lazy-compilation", J]],
  "v8-156-liftoff": [G + "/nguon/node/node-v27.0.0-alpha.0.5.0-linux-x64/bin/node", ["--liftoff-only", J]], "v8-156-turbofan": [G + "/nguon/node/node-v27.0.0-alpha.0.5.0-linux-x64/bin/node", ["--no-liftoff", "--no-wasm-lazy-compilation", J]],
  "v8-156-arm-liftoff": ["qemu-aarch64", ["-L", "/usr/aarch64-linux-gnu", G + "/nguon/node/node-v27.0.0-alpha.0.5.0-linux-arm64/bin/node", "--liftoff-only", J]], "v8-156-arm-turbofan": ["qemu-aarch64", ["-L", "/usr/aarch64-linux-gnu", G + "/nguon/node/node-v27.0.0-alpha.0.5.0-linux-arm64/bin/node", "--no-liftoff", "--no-wasm-lazy-compilation", J]],
  "sm-base": [G + "/may/may-sm", ["base"]], "sm-ion": [G + "/may/may-sm", ["ion"]],
  graal: ["java", ["-Xss8m", "-cp", G + "/may/graal/lib/*:" + G + "/may/graal", "MayG"], { JAVA_TOOL_OPTIONS: "" }],
  jsc: [BUN, [J]], "jsc-omg": [BUN, [J], { BUN_JSC_thresholdForBBQOptimizeAfterWarmUp: "0", BUN_JSC_thresholdForOMGOptimizeAfterWarmUp: "0", BUN_JSC_thresholdForOMGOptimizeSoon: "0", BUN_JSC_useConcurrentJIT: "0" }],
  "wazero-interp": [GO, ["interp"]], "wazero-compiler": [GO, ["compiler"]],
  "wazero-arm64": ["qemu-aarch64", [G + "/may/may-go-arm64", "compiler"]],
  "wazero-va": [G + "/may/may-go-va", ["compiler"]],
  "wazero-moi": [G + "/may/may-go-moi", ["compiler"]],
  "chicory-interp": ["java", ["-Xss8m", "--add-modules", "jdk.incubator.vector", "-cp", G + "/may/java/lib/*:" + G + "/may/java", "May", "simd"], { JAVA_TOOL_OPTIONS: "" }], "chicory-compiler": ["java", ["-Xss8m", "--add-modules", "jdk.incubator.vector", "-cp", G + "/may/java/lib/*:" + G + "/may/java", "May", "compiler"], { JAVA_TOOL_OPTIONS: "" }],
  "endive-interp": ["java", ["-Xss8m", "-cp", G + "/may/endive/lib/*:" + G + "/may/endive", "May", "interp"], { JAVA_TOOL_OPTIONS: "" }], "endive-compiler": ["java", ["-Xss8m", "-cp", G + "/may/endive/lib/*:" + G + "/may/endive", "May", "compiler"], { JAVA_TOOL_OPTIONS: "" }],
  "endive-moi-interp": ["java", ["-Xss8m", "-cp", G + "/may/endive-moi/lib/*:" + G + "/may/endive-moi", "May", "interp"], { JAVA_TOOL_OPTIONS: "" }], "endive-moi-compiler": ["java", ["-Xss8m", "-cp", G + "/may/endive-moi/lib/*:" + G + "/may/endive-moi", "May", "compiler"], { JAVA_TOOL_OPTIONS: "" }],
  "endive-va-interp": ["java", ["-Xss8m", "-cp", G + "/may/endive-va/lib/*:" + G + "/may/endive-va", "May", "interp"], { JAVA_TOOL_OPTIONS: "" }], "endive-va-compiler": ["java", ["-Xss8m", "-cp", G + "/may/endive-va/lib/*:" + G + "/may/endive-va", "May", "compiler"], { JAVA_TOOL_OPTIONS: "" }],
  edge: [G + "/may/may-edge", []],
  "wamr-41": [G + "/may/b-fast41/may-wamr", []],
  "wamr-fast": [G + "/may/b-fast/may-wamr", []],
};
for (const m of ["bin-chu", "bin-O0", "bin-O1", "bin-O2", "bin-O3", "bin-O4", "wabt-chu", "wabt-interp", "wasm2c", "atx-x64"]) MAY[m] = ["node", [__dirname + "/may/qua.mjs", m]];
for (const [n, q, k] of [["arm", "aarch64", "aarch64"], ["rv", "riscv64", "riscv64gc"], ["s390", "s390x", "s390x"]]) for (const m of ["opt", "none", "winch"]) MAY["wt-" + n + "-" + m] = ["qemu-" + q, ["-cpu", "max", "-L", `/usr/${q}-linux-gnu`, G + `/may/rust-x/target/${k}-unknown-linux-gnu/release/may-rust-x`, "wt-" + m]];
for (const m of ["wt-opt", "wt-none", "wt-winch", "wt-pulley", "wasmi", "wr-single", "wr-cranelift"]) MAY[m] = [RU, [m]];
function chay(may, dir, tmax = 120000, treoMax = 99) {                         // -> Promise<Map tên -> chuỗi kết quả>
  const [c, a, env] = MAY[may], files = fs.readdirSync(dir).filter(x => x.endsWith(".wasm")).map(x => x.slice(0, -5)).sort(), out = new Map();
  return new Promise(res => {
    const tiep = from => {
      const p = cp.spawn(c, [...a, dir, ...(from ? [String(from)] : [])], { env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "ignore"] });
      let s = "", het = false; const h = setTimeout(() => { het = true; p.kill("SIGKILL"); }, tmax);
      p.stdout.on("data", d => s += d);
      p.on("close", (code, sig) => {
        clearTimeout(h); const L = s.split("\n"); L.pop();
        L.forEach(l => { const i = l.indexOf(" "); out.set(l.slice(0, i), l.slice(i + 1)); });
        const n = from + L.length;
        if (n < files.length && !(het && --treoMax < 1)) { out.set(files[n], het ? "TREO" : "CHET " + (sig || code)); tiep(n + 1); }
        else { for (const f of files) if (!out.has(f)) out.set(f, het ? "TREO" : "CHET " + (sig || code)); res(out); }
      });
    };
    tiep(0);
  });
}
module.exports = { MAY, chay };
