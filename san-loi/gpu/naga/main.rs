// may-naga <vulkan|gles> <thư mục> [từ tệp thứ]: chạy mọi .wgsl qua wgpu (naga), in như dawn.mjs
use wgpu::*;
const N: u64 = 16;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let be = if a[1] == "gles" { Backends::GL } else { Backends::VULKAN };
    let mut id = InstanceDescriptor::new_without_display_handle();
    id.backends = be;
    id.flags = InstanceFlags::empty();
    let inst = Instance::new(id);
    let ad = pollster::block_on(inst.request_adapter(&RequestAdapterOptions::default())).unwrap();
    if std::env::var("NOI").is_ok() { eprintln!("{:?}", ad.get_info()); }
    let (d, q) = pollster::block_on(ad.request_device(&DeviceDescriptor { required_limits: ad.limits(), ..Default::default() })).unwrap();
    d.on_uncaptured_error(std::sync::Arc::new(|_| {}));
    let vao = std::fs::read(format!("{}/vao.bin", a[2])).unwrap();
    let mut fs: Vec<_> = std::fs::read_dir(&a[2]).unwrap().map(|x| x.unwrap().path()).filter(|p| p.extension().is_some_and(|e| e == "wgsl")).collect();
    fs.sort();
    for p in fs.iter().skip(a.get(3).map_or(0, |x| x.parse().unwrap())) {
        let ten = p.file_stem().unwrap().to_str().unwrap().to_string();
        let src = std::fs::read_to_string(p).unwrap();
        let s1 = d.push_error_scope(ErrorFilter::Validation);
        let s2 = d.push_error_scope(ErrorFilter::Internal);
        let m = d.create_shader_module(ShaderModuleDescriptor { label: None, source: ShaderSource::Wgsl(src.into()) });
        let pl = d.create_compute_pipeline(&ComputePipelineDescriptor { label: None, layout: None, module: &m, entry_point: Some("main"), compilation_options: Default::default(), cache: None });
        let e2 = pollster::block_on(s2.pop());
        let e1 = pollster::block_on(s1.pop());
        if let Some(e) = e1.or(e2) { let ci = pollster::block_on(m.get_compilation_info()); if let Some(x) = ci.messages.first() { println!("@@{ten} LOI {}", x.message.split_whitespace().collect::<Vec<_>>().join(" ").chars().take(700).collect::<String>()); continue; } println!("@@{ten} LOI {}", format!("{}", match &e { Error::Validation { description, .. } | Error::Internal { description, .. } => description.clone(), _ => format!("{e:?}") }).split_whitespace().collect::<Vec<_>>().join(" ").chars().take(900).collect::<String>()); continue; }
        let mk = |u| d.create_buffer(&BufferDescriptor { label: None, size: N * 32, usage: u, mapped_at_creation: false });
        let (bv, br, bd) = (mk(BufferUsages::STORAGE | BufferUsages::COPY_DST), mk(BufferUsages::STORAGE | BufferUsages::COPY_SRC), mk(BufferUsages::MAP_READ | BufferUsages::COPY_DST));
        q.write_buffer(&bv, 0, &vao);
        let g = d.create_bind_group(&BindGroupDescriptor { label: None, layout: &pl.get_bind_group_layout(0), entries: &[BindGroupEntry { binding: 0, resource: bv.as_entire_binding() }, BindGroupEntry { binding: 1, resource: br.as_entire_binding() }] });
        let mut e = d.create_command_encoder(&Default::default());
        { let mut c = e.begin_compute_pass(&Default::default()); c.set_pipeline(&pl); c.set_bind_group(0, &g, &[]); c.dispatch_workgroups(N as u32, 1, 1); }
        e.copy_buffer_to_buffer(&br, 0, &bd, 0, N * 32);
        q.submit([e.finish()]);
        bd.slice(..).map_async(MapMode::Read, |_| {});
        d.poll(PollType::wait_indefinitely()).unwrap();
        let v = bd.slice(..).get_mapped_range().unwrap();
        println!("@@{ten} {}", v.chunks(4).map(|c| format!("{:x}", u32::from_le_bytes(c.try_into().unwrap()))).collect::<Vec<_>>().join(" "));
    }
}
