import type { Product } from "../lib/types";
type Info = {
  text: [string, string];
  caps: string;
  connection: string;
  battery: string;
  size: string;
  weight: string;
  warranty: string;
};
const wired = { connection: "USB-C", battery: "Không dùng pin" };
const details: Record<string, Info> = {
  nhom: {
    text: [
      "Phím đỏ đi xuống đều, không có khấc giữa hành trình. Khi gõ nhanh, hai lớp đệm làm dịu tiếng chạm đáy, còn thân nhôm giữ bàn phím nằm chắc trên mặt bàn.",
      "Nếu bạn thường chỉnh âm lượng trong lúc dựng phim, núm xoay ở góc phải giúp bạn thao tác bằng một tay. Hàng phím F vẫn nằm ngay trên dãy số để gọi nhanh các lệnh quen thuộc.",
    ],
    caps: "PBT hai lớp",
    ...wired,
    size: "330 × 140 × 35 mm",
    weight: "1,45 kg",
    warranty: "24 tháng",
  },
  soi: {
    text: [
      "Một khấc nhẹ dưới đầu ngón tay báo hiệu phím đã nhận lệnh. Bề mặt PBT nhám tạo độ bám khi bạn chuyển ngón giữa các hàng chữ.",
      "Bản Gỗ Sồi hợp với người viết trên bàn hẹp. Bốn phím mũi tên vẫn có chỗ riêng để rà từng dòng, còn mép vỏ phủ dầu để lộ đường vân gỗ.",
    ],
    caps: "PBT nhám",
    ...wired,
    size: "318 × 112 × 34 mm",
    weight: "890 g",
    warranty: "12 tháng",
  },
  reu: {
    text: [
      "Cụm phím điều hướng tách khỏi vùng chữ nên bạn có thể tìm phím Home và End bằng cảm giác. Phím Trà xanh có khấc vừa phải, dễ nhận ra khi gõ từng ký tự.",
      "Người thường xuyên sửa tài liệu dài có thể chọn một trong hai góc nghiêng. Khi muốn đổi lực nhấn ở vài phím hay dùng, bạn có thể thay từng switch mà không cần hàn.",
    ],
    caps: "PBT in chuyển nhiệt",
    ...wired,
    size: "360 × 137 × 36 mm",
    weight: "980 g",
    warranty: "18 tháng",
  },
  dao: {
    text: [
      "Đệm giảm ồn trong phím Hồng êm làm dịu cả tiếng nhấn xuống và tiếng bật lên. Cảm giác chạm cuối hành trình mềm, phù hợp khi ghi chú trong phòng họp.",
      "Vỏ nhựa nhẹ và bố cục 65% giúp bạn mang bàn phím từ nhà đến văn phòng. Kết nối Bluetooth giữ mặt bàn gọn khi làm việc với máy tính bảng.",
    ],
    caps: "ABS hai lớp",
    connection: "USB-C, Bluetooth",
    battery: "2.000 mAh",
    size: "312 × 107 × 31 mm",
    weight: "590 g",
    warranty: "12 tháng",
  },
  bien: {
    text: [
      "Khấc phản hồi của phím Xanh giúp bạn nhận biết từng lần nhấn khi nhập lệnh. Đèn nền trắng làm nổi hàng chữ trên bộ phím xanh và trắng vào buổi tối.",
      "Bản Biển hợp với góc làm việc có cả máy bàn và máy tính xách tay. Bạn có thể dùng đầu thu cho máy bàn, Bluetooth khi đổi máy hoặc cắm dây để vừa dùng vừa sạc.",
    ],
    caps: "PBT xuyên sáng",
    connection: "USB-C, Bluetooth, 2,4 GHz",
    battery: "4.000 mAh",
    size: "328 × 143 × 37 mm",
    weight: "1,58 kg",
    warranty: "24 tháng",
  },
  than: {
    text: [
      "Phím Đen có lực cản rõ ngay từ đầu và đi xuống liền mạch. Tấm định vị nhôm tạo cảm giác chắc khi nhấn sâu, lớp đệm đáy giúp giảm tiếng vang trong vỏ.",
      "Tạ đồng khiến bản Than hợp với bàn làm việc cố định. Người quen tì tay mạnh có thể đặt ngón lên phím khi nghỉ mà ít vô tình nhập thêm ký tự.",
    ],
    caps: "PBT hai lớp dày",
    ...wired,
    size: "365 × 140 × 39 mm",
    weight: "2,15 kg",
    warranty: "24 tháng",
  },
  cat: {
    text: [
      "Thân thấp và hành trình ngắn tạo cảm giác gần với bàn phím máy tính xách tay. Phím Đỏ êm trượt nhẹ, thuận tiện khi cần ghi nhanh nhiều ý trong một cuộc họp.",
      "Bản Cát vừa với ngăn túi nhỏ và dùng chung dây USB-C với nhiều thiết bị. Tông kem nhạt trên nền be phù hợp với góc đọc sách có mặt bàn gỗ sáng.",
    ],
    caps: "PBT dáng thấp",
    connection: "USB-C, Bluetooth",
    battery: "2.500 mAh",
    size: "310 × 110 × 24 mm",
    weight: "640 g",
    warranty: "12 tháng",
  },
  gach: {
    text: [
      "Phím Nâu tạo một khấc ngắn trước khi chạm đáy. Lớp sơn đỏ gạch phủ đều trên thân nhôm, còn núm đồng có bề mặt khác hẳn dãy phím kem bên cạnh.",
      "Nếu bạn thường chuyển giữa phần mềm vẽ và chỉnh ảnh, hãy gán các lệnh hay dùng vào hàng phím F. Núm xoay ở góc trên giúp điều chỉnh từng nấc mà không cần rời tay khỏi chuột.",
    ],
    caps: "PBT in chuyển nhiệt",
    connection: "USB-C, Bluetooth",
    battery: "3.500 mAh",
    size: "333 × 145 × 38 mm",
    weight: "1,72 kg",
    warranty: "24 tháng",
  },
};
export function ProductNotes({ product: p }: { product: Product }) {
  const info = details[p.id];
  return (
    <section className="product-notes">
      <div>
        <h2>Mô tả chi tiết</h2>
        {(info?.text ?? [p.description]).map((text) => (
          <p key={text}>{text}</p>
        ))}
        <h2>Điểm nổi bật</h2>
        <ul>
          {p.features.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      {info && (
        <div>
          <h2>Thông số kỹ thuật</h2>
          <table>
            <tbody>
              {Object.entries({
                "Bố cục phím": p.layout,
                "Loại switch": p.switch,
                "Chất liệu keycap": info.caps,
                "Kết nối": info.connection,
                Pin: info.battery,
                "Kích thước": info.size,
                "Trọng lượng": info.weight,
                "Bảo hành": info.warranty,
              }).map(([k, v]) => (
                <tr key={k}>
                  <th scope="row">{k}</th>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <small>Thông số của mẫu dựng thử, chỉ dùng để tham khảo.</small>
        </div>
      )}
    </section>
  );
}
