// Chạy một bài trên GPU, trả "" nếu khớp / runs one shader, returns "" when it matches
async function motBai(d, bai, vao) {
  const N = 16, U = GPUBufferUsage, bufs = [], buf = (n, u) => { const b = d.createBuffer({ size: n, usage: u }); bufs.push(b); return b; };
  d.pushErrorScope("validation"); d.pushErrorScope("internal"); d.pushErrorScope("out-of-memory");
  let loi = "", o;
  try {
    const m = d.createShaderModule({ code: bai.w }), p = await d.createComputePipelineAsync({ layout: "auto", compute: { module: m, entryPoint: "main" } }).catch(e => { loi = "KHÔNG DỊCH ĐƯỢC " + e.message.replace(/\s+/g, " ").slice(0, 300); });
    if (p) {
      const v = buf(N * 32, U.STORAGE | U.COPY_DST), r = buf(N * 32, U.STORAGE | U.COPY_SRC), c = buf(N * 32, U.MAP_READ | U.COPY_DST); d.queue.writeBuffer(v, 0, vao);
      const g = d.createBindGroup({ layout: p.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: v } }, { binding: 1, resource: { buffer: r } }] }), e = d.createCommandEncoder(), q = e.beginComputePass();
      q.setPipeline(p); q.setBindGroup(0, g); q.dispatchWorkgroups(N); q.end(); e.copyBufferToBuffer(r, 0, c, 0, N * 32); d.queue.submit([e.finish()]);
      await c.mapAsync(GPUMapMode.READ); o = new Uint32Array(c.getMappedRange()).slice();
    }
  } catch (e) { loi ||= "LỖI " + e.message.slice(0, 200); }
  for (let i = 0; i < 3; i++) { const e = await d.popErrorScope(); if (e) loi ||= "LỖI " + e.message.replace(/\s+/g, " ").slice(0, 300); }
  for (const b of bufs) b.destroy();
  if (loi) return loi;
  const i = o.findIndex((x, j) => x !== bai.k[j]); return i < 0 ? "" : `RA SỐ SAI ở ô ${i}: đúng ${bai.k[i].toString(16)}, GPU ra ${o[i].toString(16)}`;
}
