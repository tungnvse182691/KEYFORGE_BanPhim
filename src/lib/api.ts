import { useMutation, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { orderSchema, presetSchema, productSchema, type Order } from "./types";

export async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  options?: RequestInit,
) {
  const response = await fetch("/api/" + path, options).catch(() => {
    throw new Error("Không thể kết nối máy chủ.");
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = z.object({ message: z.string() }).safeParse(body);
    throw new Error(
      error.success ? error.data.message : "Không thể xử lý yêu cầu.",
    );
  }
  const result = schema.safeParse(body);
  if (!result.success) throw new Error("Dữ liệu trả về không hợp lệ.");
  return result.data;
}

export const useProducts = () =>
  useQuery({
    queryKey: ["products"],
    queryFn: () => request("products", productSchema.array()),
  });
export const useProduct = (id: string) =>
  useQuery({
    queryKey: ["products", id],
    queryFn: () => request("products/" + encodeURIComponent(id), productSchema),
    enabled: !!id,
  });
export const usePresets = () =>
  useQuery({
    queryKey: ["presets"],
    queryFn: () => request("presets", presetSchema.array()),
  });
export const useOrder = (id: string) =>
  useQuery({
    queryKey: ["orders", id],
    queryFn: () => request("orders/" + encodeURIComponent(id), orderSchema),
    enabled: !!id,
  });
export const useCreateOrder = () =>
  useMutation({
    mutationFn: (input: Pick<Order, "customer" | "items">) =>
      request("orders", orderSchema, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }),
  });
