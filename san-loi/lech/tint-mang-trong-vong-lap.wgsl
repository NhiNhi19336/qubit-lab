@group(0) @binding(0) var<storage, read> vao: array<u32>;
@group(0) @binding(1) var<storage, read_write> ra: array<u32>;
@compute @workgroup_size(1)
fn main(@builtin(global_invocation_id) id: vec3<u32>) {
  let h = id.x * 8u;
  var n = 0u;
  for (var i = 0u; i < 5u; i++) {
    var a: array<u32, 3>;
    if (a[vao[h + 2u] % 3u] >= 40u) { continue; }
    a[vao[h] % 3u] ^= 0xffffu;
    n += 1u;
  }
  ra[h] = n;
}
