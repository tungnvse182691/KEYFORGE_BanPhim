import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { request } from "./api";
import { orderSchema, type Order } from "./types";

const userSchema = z.object({
  email: z.email(),
  role: z.enum(["admin", "customer"]),
});
export const useSession = () =>
  useQuery({
    queryKey: ["session"],
    queryFn: () => request("session", userSchema.nullable()),
    staleTime: 0,
  });
function json(method: string, data: unknown) {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  };
}
export const signIn = (input: { email: string; password: string }) =>
  request("session", userSchema, json("POST", input));
export const signOut = () => request("session", z.null(), { method: "DELETE" });
export const listOrders = () => request("admin/orders", orderSchema.array());
export const updateStatus = ({ id, status }: Pick<Order, "id" | "status">) =>
  request("admin/orders/" + id, orderSchema, json("PATCH", { status }));
