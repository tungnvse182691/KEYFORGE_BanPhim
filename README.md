# KEYFORGE

Cửa hàng bàn phím cơ với Studio 3D, viết bằng React, TypeScript và Vite.

## Chạy tại máy

Cài Node.js 22.12 trở lên rồi chạy `npm ci` và `npm run dev`. Mở http://localhost:5173.
Chạy `npm run typecheck` để kiểm tra kiểu và `npm run build` để tạo thư mục dist.

## Dữ liệu dùng thử

MSW mặc định mô phỏng API cả khi phát triển và khi triển khai bản dùng thử. Đơn hàng nằm trong localStorage của trình duyệt.
Chỉ nhập dữ liệu giả. Ảnh tham khảo tải trực tiếp từ Unsplash.

Ở /login, dùng admin@keyforge.test hoặc khach@keyforge.test với mật khẩu
`Demo-KF-2026`. Phiên thử lưu trong sessionStorage theo tab. Tạo đơn qua
/checkout trên cùng trình duyệt, sau đó vào /admin để xử lý đơn và xem tồn kho.

## Triển khai

Bản dùng thử trên Vercel chạy qua HTTPS và dùng `public/mockServiceWorker.js`.
Để kiểm tra tại máy, chạy `npm run build` rồi `npx vite preview`.
Khi kết nối máy chủ API thật cùng nguồn, đặt `VITE_MOCK=false` trước khi
dựng lại ứng dụng và bảo đảm các đường dẫn `/api/` được chuyển tới máy chủ.
Máy chủ phải xác thực phiên, kiểm tra quyền từng đơn và từng yêu cầu quản trị.
Các tài khoản mẫu và chặn tuyến phía trình duyệt chỉ phục vụ demo.
Xem hợp đồng API trong src/lib/api.ts và src/lib/auth.ts.

## Tính năng chính

- Trang chủ giới thiệu bàn phím 3D, cấu tạo từng lớp và các cấu hình mẫu.
- Cửa hàng hỗ trợ tìm kiếm, lọc và xem chi tiết từng mẫu. Ảnh minh họa lấy từ Pexels và Unsplash bằng URL ngoài.
- Studio cho phép chọn bố cục, phối màu, đổi switch và xem trước bàn phím.
- Giỏ hàng và thanh toán hỗ trợ cập nhật số lượng, nhập thông tin giao hàng và xem lại đơn.
- Trang quản trị cho phép tìm đơn, cập nhật trạng thái, xem giá trị đơn đã giao và tra cứu tồn kho.

## Công nghệ

- React 19, TypeScript, Vite, Tailwind CSS v4 và React Router cho giao diện và điều hướng.
- three (Three.js), React Three Fiber, drei và GSAP cho mô hình 3D và chuyển động.
- MSW mô phỏng API, TanStack Query quản lý truy vấn, Zustand lưu trạng thái giỏ hàng và Zod kiểm tra dữ liệu.

## Cấu trúc thư mục

| Đường dẫn | Nội dung |
| --- | --- |
| `public/` | Biểu tượng trang và tệp chạy MSW |
| `src/main.tsx` | Khởi tạo ứng dụng và khai báo tuyến |
| `src/pages/` | Các trang và kiểu trình bày riêng |
| `src/components/ui/` | Logo, chân trang, ảnh và thành phần dùng chung |
| `src/components/three/` | Cảnh và mô hình bàn phím 3D |
| `src/lib/` | Kiểu dữ liệu, truy vấn API, phiên đăng nhập và cấu hình |
| `src/mocks/` | Dữ liệu mẫu và bộ xử lý yêu cầu mô phỏng |
| `src/store/` | Trạng thái giỏ hàng |
| `screenshots/` | Ảnh chụp giao diện trên máy tính và điện thoại |

## Kết xuất lại chuỗi tách lớp trang chủ

Cài các phụ thuộc theo hướng dẫn ở trên và bảo đảm máy có Google Chrome. Từ thư mục gốc, chạy `node scripts/render-cinema.mjs`. Tập lệnh tự mở máy chủ Vite cục bộ và dùng Chrome để kết xuất mô hình Keyboard3D của dự án. Không cần chạy trang web trước.

Để đổi màu, sửa `config.keys` (phím chính, phím phụ, phím nhấn) hoặc `config.color` (vỏ) trong `scripts/cinema.jsx` rồi chạy lại lệnh. Kiểm tra đủ 97 tệp WebP 1440 × 1080 từ `public/cinema/000.webp` đến `096.webp` trước khi đưa lên web. Khung đầu dùng cho đầu trang, khung cuối cho chế độ giảm chuyển động. Điện thoại tải cách ba khung, chế độ tiết kiệm dữ liệu tải cách bốn khung. Studio và trang sản phẩm vẫn dùng mô hình 3D tương tác.
