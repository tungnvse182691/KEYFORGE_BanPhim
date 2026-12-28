# KEYFORGE

Cửa hàng bàn phím cơ với Studio 3D, viết bằng React, TypeScript và Vite.

## Chạy tại máy

Cài Node.js 22.12 trở lên rồi chạy `npm ci` và `npm run dev`. Mở http://localhost:5173.
Chạy `npm run typecheck` để kiểm tra kiểu và `npm run build` để tạo thư mục dist.

## Dữ liệu dùng thử

Khi phát triển, MSW mô phỏng API. Đơn hàng nằm trong localStorage của trình duyệt.
Chỉ nhập dữ liệu giả. Ảnh tham khảo tải trực tiếp từ Unsplash.

Ở /login, dùng admin@keyforge.test hoặc khach@keyforge.test với mật khẩu
`Demo-KF-2026`. Phiên thử lưu trong sessionStorage theo tab. Tạo đơn qua
/checkout trên cùng trình duyệt, sau đó vào /admin để xử lý đơn và xem tồn kho.

## Triển khai

Bản build mặc định cần máy chủ API cùng nguồn. Đặt VITE_MOCK=false để thử
máy chủ thật khi phát triển. Không bật VITE_MOCK=true trên website thật.
Máy chủ phải xác thực phiên, kiểm tra quyền từng đơn và từng yêu cầu quản trị.
Các tài khoản mẫu và chặn tuyến phía trình duyệt chỉ phục vụ demo.
Xem hợp đồng API trong src/lib/api.ts và src/lib/auth.ts.
