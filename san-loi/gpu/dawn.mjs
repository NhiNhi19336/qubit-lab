// node dawn.mjs <vulkan|opengles> <thư mục> [từ tệp thứ]: chạy mọi .wgsl qua Dawn (Tint), in 8 x 16 số u32 đầu ra
import fs from "node:fs";
const { create, globals } = await import((process.env.SAN || "/tmp/san") + "/gpu/npm/node_modules/webgpu/index.js");
Object.assign(globalThis, globals);
const [be, dir, tu = "0"] = process.argv.slice(2), g = create(["backend=" + be]), N = 16;
const a = await g.requestAdapter({ featureLevel: be === "opengles" ? "compatibility" : "core" }), d = await a.requestDevice();
const vao = new Uint32Array(Uint8Array.from(fs.readFileSync(dir + "/vao.bin")).buffer);
d.addEventListener("uncapturederror", () => {});
for (const f of fs.readdirSync(dir).filter(x => x.endsWith(".wgsl")).sort().slice(+tu)) {

  let o;
  try {
    d.pushErrorScope("validation"); d.pushErrorScope("internal");
    const m = d.createShaderModule({ code: fs.readFileSync(dir + "/" + f, "utf8") });
    const loi = (await m.getCompilationInfo()).messages.find(x => x.type === "error"); if (loi) throw Error(loi.lineNum + ": " + loi.message);
    const p = d.createComputePipeline({ layout: "auto", compute: { module: m, entryPoint: "main" } });
    const U = GPUBufferUsage, bv = d.createBuffer({ size: vao.byteLength, usage: U.STORAGE | U.COPY_DST }), br = d.createBuffer({ size: N * 32, usage: U.STORAGE | U.COPY_SRC }), bd = d.createBuffer({ size: N * 32, usage: U.MAP_READ | U.COPY_DST });
    d.queue.writeBuffer(bv, 0, vao);
    const gr = d.createBindGroup({ layout: p.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: bv } }, { binding: 1, resource: { buffer: br } }] });
    const e = d.createCommandEncoder(), c = e.beginComputePass(); c.setPipeline(p); c.setBindGroup(0, gr); c.dispatchWorkgroups(N); c.end(); e.copyBufferToBuffer(br, 0, bd, 0, N * 32); d.queue.submit([e.finish()]);
    const e1 = await d.popErrorScope(), e2 = await d.popErrorScope(); if (e1 || e2) throw Error((e1 || e2).message);
    await bd.mapAsync(GPUMapMode.READ); o = [...new Uint32Array(bd.getMappedRange())].map(x => x.toString(16)).join(" ");
    for (const b of [bv, br, bd]) b.destroy();
  } catch (e) { o = "LOI " + String(e.message).replace(/\s+/g, " ").slice(0, 600); }
  fs.writeSync(1, "\n@@" + f.slice(0, -5) + " " + o + "\n");
}
process.exit(0);
