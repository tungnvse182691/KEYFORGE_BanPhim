import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem, Product } from "../lib/types";

interface CartState {
  items: CartItem[];
  visible: boolean;
  open: () => void;
  close: () => void;
  add: (product: Product, quantity?: number, configuration?: string) => void;
  change: (item: CartItem, quantity: number) => void;
  remove: (item: CartItem) => void;
  clear: () => void;
}

export function remaining(items: CartItem[], product: Product) {
  return (
    product.stock -
    items.reduce(
      (count, item) =>
        item.product.id === product.id ? count + item.quantity : count,
      0,
    )
  );
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      visible: false,
      open: () => set({ visible: true }),
      close: () => set({ visible: false }),
      add: (product, quantity = 1, configuration) =>
        set(({ items }) => {
          const amount = Math.min(
            remaining(items, product),
            Math.floor(quantity),
          );
          if (!(amount > 0)) return { visible: true };
          const found = items.find(
            (item) =>
              item.product.id === product.id &&
              item.configuration === configuration,
          );
          return {
            visible: true,
            items: found
              ? items.map((item) =>
                  item === found
                    ? { ...item, quantity: item.quantity + amount }
                    : item,
                )
              : [...items, { product, quantity: amount, configuration }],
          };
        }),
      change: (target, quantity) =>
        set(({ items }) => ({
          items: items.map((item) =>
            item === target && Number.isInteger(quantity)
              ? {
                  ...item,
                  quantity: Math.max(
                    1,
                    Math.min(
                      quantity,
                      item.quantity + remaining(items, item.product),
                    ),
                  ),
                }
              : item,
          ),
        })),
      remove: (target) =>
        set(({ items }) => ({
          items: items.filter((item) => item !== target),
        })),
      clear: () => set({ items: [], visible: false }),
    }),
    { name: "keyforge-cart-v1", partialize: ({ items }) => ({ items }) },
  ),
);
