import { products } from "./data";
import { totals, type Order } from "../lib/types";

const examples: [number, string, string, Order["status"], number][] = [
  [0, "Nguyễn Minh Anh", "nhom", "Đã nhận đơn", 1],
  [0, "Trần Gia Huy", "bien", "Đang giao", 1],
  [0, "Lê Thảo Vy", "gach", "Đã giao", 1],
  [1, "Phạm Đức Long", "soi", "Đã nhận đơn", 1],
  [1, "Võ Ngọc Mai", "dao", "Đã giao", 1],
  [2, "Bùi Tuấn Kiệt", "than", "Đã giao", 1],
  [2, "Đỗ Hải Yến", "cat", "Đã hủy", 1],
  [3, "Đặng Quốc Bảo", "reu", "Đã giao", 1],
  [3, "Hồ Khánh Linh", "dao", "Đã nhận đơn", 1],
  [4, "Phan Anh Tú", "bien", "Đã giao", 2],
  [5, "Trương Hà My", "cat", "Đã giao", 1],
  [6, "Vũ Hoàng Nam", "nhom", "Đã giao", 2],
];
export function sampleOrders(): Order[] {
  return examples.map(([days, name, model, status, quantity], i) => {
    const date = new Date();
    date.setDate(date.getDate() - days);
    const items = [
      { product: products.find((p) => p.id === model)!, quantity },
    ];
    return {
      id: "KF-" + (1042 - i),
      placedAt: date.getTime(),
      status,
      customer: {
        name,
        email: "mau" + i + "@keyforge.test",
        phone: "09000000" + String(i).padStart(2, "0"),
        address: "Địa chỉ giao hàng mẫu",
        note: "",
      },
      items,
      ...totals(items),
    };
  });
}
