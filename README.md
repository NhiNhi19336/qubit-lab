# Qubit Bỏ Túi

Phòng thí nghiệm mạch lượng tử nhỏ (1 tới 5 qubit) chạy ngoại tuyến, giao diện tiếng Việt.
Mọi phép tính lượng tử nằm trong hai mô-đun WebAssembly ghép từ ngôn ngữ @_x
([neutral-assembly](https://github.com/NhiNhi19336/neutral-assembly), commit `66b30ca`):
`luong-tu` (vectơ trạng thái, cổng, nhiễu) và `giai-ma` (giải mã sửa lỗi). Lõi @_x không đổi.

**Đây là mô phỏng bằng số thực trên máy thường, không phải máy lượng tử thật.**

## Làm được gì

- Đặt cổng H, X, Y, Z, S, T, Rz, CNOT lên lưới 10 bước; mẫu Chồng chập, Bell, GHZ.
- Xem xác suất từng trạng thái, xác suất từng qubit ra 1, tổng xác suất.
- Bật nhiễu: lật bit / lật pha sau mỗi cổng, hoặc để yên theo T1, T2. App chạy mạch nhiều lần cùng hạt giống và lấy trung bình.
- Mã lặp 3 qubit: xem từng lần lật, hội chứng, `rep_decode` sửa gì; chạy 5 000 lần so với lý thuyết 3p² − 2p³.

Giới hạn: chỉ tính xác suất, không đo ngẫu nhiên làm sụp trạng thái. Nhiễu T1/T2 là xấp xỉ Pauli: đúng tốc độ mất pha, chưa đúng chiều rơi 1 → 0.

## Tệp

- `www/index.html`, `www/app.js`: giao diện. `www/may.js`: gọi hàm .wasm, cộng dồn kết quả.
- `www/wasm.js`: hai .wasm dạng base64, **sinh bởi** `node tools/tao-wasm.js <bản clone neutral-assembly>` (bản clone phải ở đúng commit ghim).
- `tests/khop.test.js`: so với mô hình tham chiếu JS độc lập của neutral-assembly.

```
NA=<bản clone neutral-assembly ở 66b30ca> node --test tests/
```

Không dùng thư viện ngoài. Bản Android bọc `www/` bằng Capacitor qua workflow build riêng.

## Giấy phép

Apache-2.0. © 2026 Lê Nguyễn Tuệ Nhi.

---

<p align="center"><img src="anh/ruou-vang.svg" alt="Ký họa mực nâu trên giấy cũ: ly rượu, bình, chùm nho và máy ép nho" width="100%"></p>

<div align="justify">Tranh vẽ mới theo nét ký họa của Leonardo da Vinci do tui là fan ổng, không phải tranh của ông.</div>
