# Săn lỗi máy chạy WebAssembly bằng @_x

Bộ đồ nghề riêng, không dính gì tới Qubit Bỏ Túi.

Sinh chương trình ngẫu nhiên viết bằng @_x, ghép bằng trình ghép của repo, chạy trên nhiều máy rồi so. Chỗ nào lệch thì rút gọn.

- `sinh.js`: bộ sinh. Cùng hạt ra cùng byte. `--v1` là bản sinh cũ, giữ để chạy lại hạt cũ.
- `so.js`: so chéo. `node so.js 1 1000 v8-liftoff,wt-opt,wasmi --khong-simd`
- `rut.js`: rút gọn. `node rut.js <hạt> <máy> --khong-simd`
- `may.js`, `may/`: danh sách máy và chương trình chủ cho từng máy. `thu.js`: chạy vài tệp .lenh viết tay.
- `lech/`: chương trình nhỏ nhất của từng lỗi, chỉ gồm lỗi đã báo công khai, đã có người báo hoặc đã được sửa.

Cần `ATX` trỏ tới bản clone [neutral-assembly](https://github.com/NhiNhi19336/neutral-assembly) và `SAN` trỏ tới thư mục làm việc chứa các máy đã dựng (mặc định `/tmp/neutral-assembly`, `/tmp/san`).

Tùy chọn để né lỗi đã biết: `--tranh-mv` (WAMR 5120), `--bo=i32x4.trunc_sat_f32x4_u` (SIMDe 1458).

## Phiên bản đã thử (28 và 29/12/2026)

V8 trong Node 22.24.0 (Liftoff, TurboFan); JavaScriptCore trong Bun 1.5.0; wasmtime 52.0.1 (Cranelift hai mức, Winch, Pulley); wasmer 7.6.0 (Singlepass, Cranelift); wasmi 2.0.6; wazero 1.12.0 và main 403749f (diễn giải, amd64, arm64 qua qemu); WAMR main e2666d7 (fast-interp); wabt main 4fdb5de (wasm-interp, wasm2c, đổi ra chữ rồi ghép lại); Binaryen 134 (O1 tới O4, đổi ra chữ); bộ dịch x86-64 của @_x (main abcf99a); Endive 1.3.1 và main 4bceb31 (diễn giải, bộ dịch); Chicory 1.7.5; WasmEdge 658e70f (diễn giải).

Nguồn: crates.io, npm, Go proxy, GitHub chính chủ, ghim phiên bản hoặc mã commit. `may/rust/Cargo.lock`, `may/go/go.sum` giữ tổng kiểm.

## Vòng hai (29/12/2026)

- Endive: lỗi ra số sai (`lech/endive-br-cuoi-ham.lenh`, issue 373), gốc đã xác nhận bằng bản vá thử ở máy, sau vá 4.500 chương trình không lệch.
- Chicory: 2 lỗi, đã được Endive (bản kế tục) sửa, không báo.
- WasmEdge: 2.000 chương trình, không lệch.

## Vòng ba (29/12/2026)

- V8 15.6 (Node 27.0.0-alpha.0.5.0): x86-64 23.000 chương trình, ARM64 qua qemu 5.120 chương trình, không lệch.
- SpiderMonkey 153.9.0 (Firefox, dựng từ mã nguồn qua gói mozjs 0.29.2 của Servo): 23.000 chương trình, không lệch.
- wasmtime 52.0.1 qua qemu: ARM64 và RISC-V 2.700 chương trình, s390x 1.500, không lệch.
- GraalWasm 25.6.5.1: 1 lỗi ra số sai, 6 phép dịch i8x16/i16x8 với số dịch âm (`lech/graalwasm-dich-am.wat`). Bỏ 6 phép đó thì 4.000 chương trình không lệch.

## Vòng bốn (29/12/2026): bộ dịch mã card đồ họa

`gpu/`: sinh shader WGSL số nguyên kèm bản tham chiếu viết bằng @_x (chạy bằng V8), so với Dawn/Tint (Google, gói `webgpu` 0.6.2) và wgpu/naga 31.0.1 (Mozilla dùng cho Firefox), trên GPU giả lập Mesa 25.2.8. `node so.js <hạt> <số bài> dawn-vk,naga-vk`, `node rut.js <hạt> <máy> [máy gốc]`. `node trang.js 70000 400 soi-card.html`: đóng gói bài thử thành một trang chạy trong Chrome trên card thật.

- Khoảng 3.500 bài đường Vulkan. Tint: quên đặt mảng về 0 ở mỗi vòng lặp (`lech/tint-mang-trong-vong-lap.wgsl`); Google đã sửa ngày 24/11/2026 (a61a46bb), không báo.
- naga: từ chối nhầm số chia, số dịch trong vectơ (đã có người báo, wgpu 11586); chia cho 0 trên OpenGL (11469), phép | của vectơ bool trên OpenGL (4468). Không báo.
