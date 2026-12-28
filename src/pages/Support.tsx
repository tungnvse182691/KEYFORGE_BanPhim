import {
  Keyboard,
  ShieldCheck,
  RefreshCcw,
  Truck,
  MessageCircleQuestion,
  Plus,
} from "lucide-react";
import { Link } from "react-router-dom";
import { topics } from "../lib/support";
import "./support.css";

const questions = [
  [
    "Tôi nên chọn bố cục nào để làm việc?",
    "Nếu thường nhập số, hãy chọn 96% hoặc 100%. Nếu muốn có hàng phím chức năng mà vẫn rộng chỗ rê chuột, hãy thử 75%.",
  ],
  [
    "Tôi có thể xem trước bàn phím tự chọn không?",
    "Trong Studio, chọn bố cục, màu vỏ và bộ keycap rồi kéo để xoay mô hình 3D. Tổng giá cập nhật khi bạn thay đổi lựa chọn.",
  ],
  [
    "Cấu hình đã lưu nằm ở đâu?",
    "Cuộn đến cuối cột lựa chọn trong Studio trên cùng trình duyệt và thiết bị. Nếu xóa dữ liệu trang, bạn có thể mất các cấu hình đã lưu.",
  ],
  [
    "Làm sao biết bộ keycap có vừa bàn phím?",
    "Đối chiếu kiểu chân switch, chiều dài phím cách và kích thước các phím ở hàng dưới với bộ keycap định mua.",
  ],
  [
    "Tôi cần làm gì khi nhận sai sản phẩm?",
    "Giữ lại hộp và phụ kiện, chụp ảnh sản phẩm cùng nhãn kiện hàng rồi liên hệ KEYFORGE kèm mã đơn để được đổi đúng mẫu.",
  ],
  [
    "Tôi có thể sửa địa chỉ giao hàng không?",
    "Gọi cho KEYFORGE ngay khi phát hiện sai địa chỉ và đọc mã đơn. Nếu kiện hàng đã rời cửa hàng, chúng tôi sẽ kiểm tra với đơn vị vận chuyển.",
  ],
];
const sections = [
  <>
    <p>
      <b>Tuyến tính</b> có hành trình mượt, không có khấc. Chọn loại này nếu bạn
      thích nhấn phím liên tục khi chơi trò chơi.
    </p>
    <p>
      <b>Xúc giác</b> cho cảm giác phản hồi ở đầu ngón tay, giúp bạn nhận ra lúc
      phím nhận lệnh khi gõ văn bản.
    </p>
    <p>
      <b>Có tiếng nhấp</b> tạo tiếng tách rõ mỗi lần nhấn. Loại này hợp với góc
      làm việc riêng, ít phù hợp với phòng chung.
    </p>
    <Link to="/studio">Chọn switch trong Studio →</Link>
  </>,
  <p>
    KEYFORGE bảo hành <b>12 tháng</b> kể từ ngày nhận hàng cho lỗi do nhà sản
    xuất, như phím không nhận hoặc cổng kết nối chập chờn. Hãy chuẩn bị mã đơn
    và mô tả lỗi khi liên hệ. Hư hỏng do rơi vỡ, vào nước hoặc tự sửa sai cách
    nằm ngoài phạm vi bảo hành.
  </p>,
  <p>
    Bạn có thể yêu cầu đổi trả trong <b>7 ngày</b> kể từ khi nhận hàng nếu sản
    phẩm còn nguyên trạng, đủ hộp và phụ kiện. Hãy liên hệ kèm mã đơn trước khi
    gửi lại. KEYFORGE chịu phí gửi lại nếu giao sai mẫu hoặc sản phẩm bị lỗi.
  </p>,
  <p>
    KEYFORGE giao hàng <b>toàn quốc</b>. Bạn có thể xem phí vận chuyển trong giỏ
    hàng trước khi đặt mua. Khi nhận hàng, hãy kiểm tra bao bì và chụp lại nếu
    kiện hàng bị móp, rách hoặc ướt để cửa hàng hỗ trợ xử lý.
  </p>,
  <div>
    {questions.map(([question, answer]) => (
      <details key={question}>
        <summary>
          {question}
          <Plus size={18} aria-hidden />
        </summary>
        <p>{answer}</p>
      </details>
    ))}
  </div>,
];
const icons = [Keyboard, ShieldCheck, RefreshCcw, Truck, MessageCircleQuestion];
export function Support() {
  return (
    <main className="page support">
      <aside>
        <h1 className="page-title">
          Hỗ trợ<span>.</span>
        </h1>
        <div>
          {topics.map(([id, label], i) => (
            <Link key={id} to={"#" + id}>
              <span>0{i + 1}</span>
              {label}
            </Link>
          ))}
        </div>
      </aside>
      <div>
        {topics.map(([id, title], i) => {
          const Icon = icons[i];
          return (
            <section key={id} id={id}>
              <h2>
                <Icon aria-hidden size={26} />
                {title}
              </h2>
              {sections[i]}
            </section>
          );
        })}
      </div>
    </main>
  );
}
