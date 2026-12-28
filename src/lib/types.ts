import { z } from "zod";

const price = z.int().nonnegative();
export const presetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  layout: z.enum(["40%", "60%", "65%", "75%", "TKL", "96%", "100%"]),
  switch: z.string(),
  caseColor: z.string(),
  keycapColor: z.string(),
  color: z.string().regex(/^#[a-f0-9]{6}$/i),
  price,
});
export const productSchema = presetSchema.extend({
  material: z.enum(["aluminum", "plastic", "wood"]).optional(),
  rest: z.enum(["off", "wood", "leather"]).optional(),
  display: z.enum(["off", "on"]).optional(),
  profile: z.enum(["low", "medium", "high"]).optional(),
  control: z.enum(["dial", "touch", "none"]).optional(),
  description: z.string(),
  features: z.array(z.string()).length(3),
  stock: z.int().nonnegative(),
  rating: z.number().min(0).max(5),
  reviews: z.int().nonnegative(),
});
export const customerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nhập họ tên có ít nhất 2 ký tự.")
    .max(100, "Họ tên tối đa 100 ký tự."),
  phone: z
    .string()
    .trim()
    .regex(
      /^(?:0|\+84)[35789]\d{8}$/,
      "Nhập số di động Việt Nam, ví dụ 0912345678.",
    ),
  email: z.string().trim().pipe(z.email("Nhập địa chỉ email hợp lệ.")),
  address: z
    .string()
    .trim()
    .min(5, "Nhập địa chỉ giao hàng có ít nhất 5 ký tự.")
    .max(300, "Địa chỉ tối đa 300 ký tự."),
  note: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự.").default(""),
});
export const cartItemSchema = z.object({
  product: productSchema,
  quantity: z.int().positive(),
  configuration: z.string().trim().min(1).max(500).optional(),
});
export const statusSchema = z.enum([
  "Đã nhận đơn",
  "Đang chuẩn bị",
  "Đang giao",
  "Đã giao",
  "Đã hủy",
]);
export const orderSchema = z.object({
  id: z.string().regex(/^KF-\d+$/),
  status: statusSchema,
  placedAt: z.number().optional(),
  customer: customerSchema,
  items: z.array(cartItemSchema).min(1),
  subtotal: price,
  shipping: price,
  total: price,
});
export type Product = z.infer<typeof productSchema>;
export type Preset = z.infer<typeof presetSchema>;
export type CartItem = z.infer<typeof cartItemSchema>;
export type Customer = z.infer<typeof customerSchema>;
export type Order = z.infer<typeof orderSchema>;

export function totals(items: CartItem[]) {
  const subtotal = items.reduce(
    (sum, { product, quantity }) => sum + product.price * quantity,
    0,
  );
  const shipping = subtotal > 0 && subtotal < 2000000 ? 30000 : 0;
  return { subtotal, shipping, total: subtotal + shipping };
}
export const money = (amount: number) => amount.toLocaleString("vi-VN") + "₫";
