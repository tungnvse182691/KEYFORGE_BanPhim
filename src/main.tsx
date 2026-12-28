import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect } from "react";
import { useCart } from "./store/cart";
import { Shop, ProductDetail } from "./pages/Shop";
import { CartDrawer, Cart, Checkout, OrderPage } from "./pages/Cart";
import { Collections, Studio } from "./pages/Collections";
import { createRoot } from "react-dom/client";
import { useState } from "react";
import {
  BrowserRouter,
  Link,
  NavLink,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import { ShoppingBag, Menu, X, ArrowLeft } from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import Home from "./pages/Home";
const pages: Record<string, string> = {
  "/": "Trang chủ",
  "/shop": "Cửa hàng",
  "/studio": "Studio",
  "/cart": "Giỏ hàng",
};
function App() {
  const [open, toggle] = useState(false);
  const { pathname } = useLocation();
  const count = useCart((s) =>
    s.items.reduce((n, item) => n + item.quantity, 0),
  );
  const openCart = useCart((s) => s.open);
  useEffect(() => {
    window.scrollTo(0, 0);
    toggle(false);
    useCart.getState().close();
  }, [pathname]);
  return (
    <>
      <header>
        <div
          className="bar flex items-center justify-between"
          onClick={(e) => {
            if ((e.target as Element).closest("a")) toggle(false);
          }}
        >
          <Link className="brand flex items-center" to="/">
            <svg
              width="36"
              height="34"
              viewBox="0 0 36 34"
              fill="#e85d1f"
              aria-hidden
            >
              <path d="M0 3h9v28H0zM12 3h9v8l6-8h9L25 17l11 14H25l-4-6v6h-9z" />
            </svg>
            KEYFORGE
          </Link>
          <nav className={open ? "open" : ""}>
            {Object.entries(pages)
              .slice(0, 3)
              .map(([to, label]) => (
                <NavLink key={to} to={to}>
                  {label}
                </NavLink>
              ))}
          </nav>
          <div className="flex items-center gap-5">
            <button
              className="cart flex items-center gap-2"
              aria-label={"Giỏ hàng, " + count + " sản phẩm"}
              onClick={() => {
                toggle(false);
                openCart();
              }}
            >
              <ShoppingBag size={21} />
              <span>{count}</span>
            </button>
            <button
              className="md:hidden"
              aria-label="Danh mục"
              aria-expanded={open}
              onClick={() => toggle(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <CartDrawer />
      <Routes>
        <Route path="/shop" element={<Shop />} />
        <Route path="/shop/:id" element={<ProductDetail />} />
        <Route path="/studio" element={<Studio />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/order/:id" element={<OrderPage />} />
        <Route
          path="/"
          element={
            <>
              <Home />
              <Collections />
            </>
          }
        />
        <Route
          path="*"
          element={
            <main className="grid place-content-center text-center">
              <h1 className="page-title">
                404<span>.</span>
              </h1>
              <p className="mb-6">Không tìm thấy trang này.</p>
              <Link className="flex justify-center gap-2" to="/">
                <ArrowLeft />
                Về trang chủ
              </Link>
            </main>
          }
        />
      </Routes>
      <footer className="flex justify-between items-center">
        <b>© KEYFORGE</b>
        <span>Bàn phím cơ tùy chỉnh</span>
      </footer>
    </>
  );
}
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 60000 } },
});
async function start() {
  const mock = import.meta.env.VITE_MOCK;
  if (mock === "true" || (import.meta.env.DEV && mock !== "false")) {
    const { worker } = await import("./mocks/browser");
    await worker.start();
  }
  createRoot(document.getElementById("root")!).render(
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>,
  );
}
void start().catch(() => {
  document.getElementById("root")!.innerText =
    "Không thể khởi động cửa hàng. Vui lòng tải lại trang.";
});
