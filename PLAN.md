# KEYFORGE

React 19, TypeScript strict, Vite 8.4.6 (npm view, Node 22.15.1), Tailwind 4, Three r188, Fiber 9.8, Drei 10.7. Phiên bản khóa sau khi cài được ghi bên dưới.

- src/components/three chứa mô hình và ánh sáng. src/components/ui chứa điều hướng và hình thay thế. src/pages chứa các trang. src/lib, src/mocks và src/store dành cho tiện ích, dữ liệu mẫu và trạng thái.
- 0 — Hoàn thành. Dựng trang chủ, kiểm tra mô hình ở 1440 và 390 px, kiểm tra kiểu và đóng gói.
- 1 — Hoàn thành. Mô phỏng API bằng MSW, làm cửa hàng, giỏ hàng và thanh toán.
- 2 — Hoàn thành. Tách lớp khi cuộn bằng GSAP, nối lựa chọn trong Studio với vật liệu.
- 3 — Hoàn thành. Tối ưu tải, kiểm tra thiết bị, bàn phím và khả năng tiếp cận.

Giảm tải GPU bằng cách dùng chung hình học và bản đồ chữ, giới hạn DPR, giảm độ phân giải khi khung hình chậm và bỏ hậu kỳ trên điện thoại. Tải riêng cảnh 3D, dự phòng SVG khi thiếu WebGL. Ánh sáng được dựng cục bộ bằng Lightformer.

## Phiên bản đã cài

- @fontsource-variable/inter 6.0.1
- @react-three/drei 10.7.9
- @react-three/fiber 9.8.2
- @react-three/postprocessing 3.2.2
- @tailwindcss/vite 4.3.5
- @tanstack/react-query 5.109.0
- @types/react-dom 19.3.0
- @types/react 19.3.4
- @types/three 0.188.0
- @vitejs/plugin-react 6.4.0
- gsap 3.15.1
- lucide-react 1.96.0
- msw 3.0.13
- playwright 1.66.1
- prettier 3.10.3
- react-dom 19.3.1
- react-router-dom 7.18.8
- react 19.3.1
- tailwindcss 4.3.5
- three 0.188.0
- typescript 7.1.2
- vite 8.4.6
- zod 4.6.7
- zustand 5.1.1
- postprocessing 6.39.6

## Giai đoạn 1 — Cửa hàng

Chạy `npm run dev` tại thư mục dự án và mở http://localhost:5173. MSW khởi động trước React khi chạy dev. Đặt VITE_MOCK=false trong .env.local rồi khởi động lại để tắt và dùng máy chủ thật cùng nguồn tại /api. Bản build mặc định tắt mock. Đặt VITE_MOCK=true trước khi build để xem thử với dữ liệu mẫu. Khi triển khai cần chuyển hướng các đường dẫn giao diện về index.html.

MSW tạo độ trễ 300–700 ms. Giá và tồn kho được kiểm tra lại khi đặt hàng. Giỏ hàng và đơn mẫu lưu trong localStorage của trình duyệt theo từng nguồn, bao gồm thông tin người nhận. Chỉ nhập dữ liệu thử nghiệm. Xóa dữ liệu trang để đặt lại. Chưa có thanh toán thật hay đồng bộ giữa thiết bị.

## Giai đoạn 2 — Cấu tạo và Studio

Trang chủ dùng ScrollTrigger trong vùng cao 460svh. Hero và phần tách lớp dùng chung mô hình với Studio. Mỗi Canvas ngừng vẽ khi ra khỏi màn hình. Chế độ giảm chuyển động hiển thị cả năm mục cùng mô hình tĩnh.

Studio nhận /studio?preset=... hoặc /studio?config=... và lưu danh sách lựa chọn dưới khóa keyforge-studio-v1. Giá tính theo layout và switch. Mẫu Trà xanh được xếp vào nhóm Xúc giác. API đơn hàng mẫu dựng lại sản phẩm từ mã cấu hình để kiểm tra giá.

Khi máy chủ dev đang chạy ở cổng 5173, chạy node check-stage2.mjs với Chrome đã cài để chụp ảnh và kiểm tra tương tác. Có thể truyền riêng scroll, studio hoặc mobile.

## Giai đoạn 3 — Hoàn thiện và kiểm thử

Chạy `npm run dev` tại D:\KEYFORGE và mở http://localhost:5173. Cổng 5173 cố định. Để tắt API mẫu, đặt `VITE_MOCK=false` trong `.env.local` và khởi động lại. Khi đó cần máy chủ cung cấp /api.

Trang chủ, Studio và cảnh Three.js tải riêng. Cửa hàng dùng chung thẻ sản phẩm với trang chủ. Cảnh chỉ khởi tạo khi xuất hiện trong màn hình. DPR giới hạn từ 1 đến 1,75. Thiết bị cảm ứng, màn hình hẹp hoặc máy yếu bỏ hậu kỳ. Khi giảm chuyển động, trang chủ hiển thị đủ năm lớp dưới dạng tĩnh và Studio dừng tự xoay.

Với Chrome đã cài và máy chủ dev đang chạy ở chế độ mẫu, chạy `node check-stage3.mjs` để kiểm tra điều hướng, cuộn hai chiều, giỏ, cấu hình và đặt hàng. Ảnh lưu tại `screenshots/stage3-*.png`. Kiểm tra mã bằng `npm run typecheck` và `npm run build`. Playwright dùng SwiftShader, nên kết quả không đại diện cho tốc độ GPU trên điện thoại thật.
