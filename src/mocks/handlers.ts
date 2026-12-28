import { http, delay, HttpResponse } from "msw";
import { z } from "zod";
import {
  orderSchema,
  cartItemSchema,
  totals,
  type Order,
  type CartItem,
} from "../lib/types";
import { products, presets } from "./data";

import { studioFromId, studioDescription } from "../lib/studio";
const orders = new Map<string, Order>();
const storageKey = (id: string) => "keyforge:order:" + id;
const wait = () => delay(300 + Math.floor(Math.random() * 401));
const error = (message: string, status = 400) =>
  HttpResponse.json({ message }, { status });
const inputSchema = orderSchema.pick({ customer: true }).extend({
  items: z
    .array(
      cartItemSchema.extend({
        product: cartItemSchema.shape.product.pick({ id: true }),
      }),
    )
    .min(1),
});

export const handlers = [
  http.get("/api/products", async () => {
    await wait();
    return HttpResponse.json(products);
  }),
  http.get("/api/products/:id", async ({ params }) => {
    await wait();
    const item = products.find((p) => p.id === params.id);
    return item
      ? HttpResponse.json(item)
      : error("Không tìm thấy sản phẩm.", 404);
  }),
  http.get("/api/presets", async () => {
    await wait();
    return HttpResponse.json(presets);
  }),
  http.post("/api/orders", async ({ request }) => {
    await wait();
    const parsed = inputSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success)
      return error("Thông tin người nhận hoặc giỏ hàng không hợp lệ.");
    const { customer } = parsed.data;
    const counts = new Map<string, number>();
    const items: CartItem[] = [];
    for (const item of parsed.data.items) {
      const studio = studioFromId(item.product.id);
      const product = studio ?? products.find((p) => p.id === item.product.id);
      if (!product) return error("Sản phẩm không còn trong cửa hàng.");
      const quantity = (counts.get(product.id) ?? 0) + item.quantity;
      if (quantity > product.stock)
        return error(product.name + " không đủ hàng.");
      counts.set(product.id, quantity);
      items.push({
        ...item,
        product,
        configuration: studio ? studioDescription(studio) : item.configuration,
      });
    }
    const id = "KF-" + Date.now();
    const order: Order = {
      id,
      status: "Đã nhận đơn",
      customer,
      items,
      ...totals(items),
    };
    try {
      localStorage.setItem(storageKey(id), JSON.stringify(order));
    } catch {
      return error("Không thể lưu đơn hàng trên thiết bị này.", 503);
    }
    orders.set(id, order);
    return HttpResponse.json(order, { status: 201 });
  }),
  http.get("/api/orders/:id", async ({ params }) => {
    await wait();
    const id = String(params.id);
    const cached = orders.get(id);
    if (cached) return HttpResponse.json(cached);
    try {
      const result = orderSchema.safeParse(
        JSON.parse(localStorage.getItem(storageKey(id)) ?? "null"),
      );
      if (result.success && result.data.id === id) {
        orders.set(id, result.data);
        return HttpResponse.json(result.data);
      }
    } catch {
      return error("Không thể đọc đơn hàng đã lưu.", 500);
    }
    return error("Không tìm thấy đơn hàng.", 404);
  }),
];
