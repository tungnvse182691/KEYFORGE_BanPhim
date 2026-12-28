# KEYFORGE

React 19, TypeScript strict, Vite 8.4.6 (npm view, Node 22.15.1), Tailwind 4, Three r188, Fiber 9.8, Drei 10.7. Phiên bản khóa sau khi cài được ghi bên dưới.

- src/components/three chứa mô hình và ánh sáng. src/components/ui chứa điều hướng và hình thay thế. src/pages chứa các trang. src/lib, src/mocks và src/store dành cho tiện ích, dữ liệu mẫu và trạng thái.
- 0 — Dựng trang chủ, kiểm tra mô hình ở 1440 và 390 px, kiểm tra kiểu và đóng gói.
- 1 — Mô phỏng API bằng MSW, làm cửa hàng, giỏ hàng và thanh toán.
- 2 — Tách lớp khi cuộn bằng GSAP, nối lựa chọn trong Studio với vật liệu.
- 3 — Tối ưu tải, kiểm tra thiết bị, bàn phím và khả năng tiếp cận.

Giảm tải GPU bằng cách dùng chung hình học và bản đồ chữ, giới hạn DPR, giảm độ phân giải khi khung hình chậm và bỏ hậu kỳ trên điện thoại. Tải riêng cảnh 3D, dự phòng CSS khi thiếu WebGL. Chuyển HDRI sang máy chủ riêng trước khi phát hành.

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
