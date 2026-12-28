import { sampleOrders } from "./sampleOrders";
import { http, HttpResponse } from "msw";
import { z } from "zod";
import { orderSchema, statusSchema, type Order } from "../lib/types";

const sessionKey = "keyforge:demo-session";
const accounts = [
  { email: "admin@keyforge.test", role: "admin" },
  { email: "khach@keyforge.test", role: "customer" },
];
const session = () =>
  accounts.find((a) => a.email === sessionStorage.getItem(sessionKey)) ?? null;
const denied = () =>
  HttpResponse.json({ message: "Bạn cần quyền quản trị." }, { status: 403 });
export const storageKey = (id: string) => "keyforge:order:" + id;
function readOrder(key: string) {
  try {
    const parsed = orderSchema.safeParse(
      JSON.parse(localStorage.getItem(key) ?? "null"),
    );
    if (parsed.success && storageKey(parsed.data.id) === key)
      return parsed.data;
  } catch {
    return undefined;
  }
}
export const accountHandlers = [
  http.get("/api/session", () => HttpResponse.json(session())),
  http.post("/api/session", async ({ request }) => {
    const input = z
      .object({ email: z.email(), password: z.string() })
      .safeParse(await request.json().catch(() => null));
    const account =
      input.success &&
      accounts.find((a) => a.email === input.data.email.toLowerCase());
    if (!input.success || !account || input.data.password !== "Demo-KF-2026")
      return HttpResponse.json(
        { message: "Email hoặc mật khẩu chưa đúng." },
        { status: 401 },
      );
    sessionStorage.setItem(sessionKey, account.email);
    return HttpResponse.json(account);
  }),
  http.delete("/api/session", () => {
    sessionStorage.removeItem(sessionKey);
    return HttpResponse.json(null);
  }),
  http.get("/api/admin/orders", () => {
    if (session()?.role !== "admin") return denied();
    const orders: Order[] = [];
    const samples = sampleOrders();
    const byId = new Map(samples.map((o) => [o.id, o]));
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(storageKey(""))) continue;
      const order = readOrder(key);
      if (!order) continue;
      const sample = byId.get(order.id);
      if (sample) sample.status = order.status;
      else orders.push(order);
    }
    return HttpResponse.json(
      orders.sort((a, b) => b.id.localeCompare(a.id)).concat(samples),
    );
  }),
  http.patch("/api/admin/orders/:id", async ({ params, request }) => {
    if (session()?.role !== "admin") return denied();
    const input = z
      .object({ status: statusSchema })
      .safeParse(await request.json().catch(() => null));
    if (!input.success)
      return HttpResponse.json(
        { message: "Trạng thái không hợp lệ." },
        { status: 400 },
      );
    const key = storageKey(String(params.id));
    const order =
      readOrder(key) ?? sampleOrders().find((o) => o.id === params.id);
    if (!order)
      return HttpResponse.json(
        { message: "Không tìm thấy đơn hàng." },
        { status: 404 },
      );
    order.status = input.data.status;
    try {
      localStorage.setItem(key, JSON.stringify(order));
    } catch {
      return HttpResponse.json(
        { message: "Không lưu được đơn hàng." },
        { status: 503 },
      );
    }
    return HttpResponse.json(order);
  }),
];
