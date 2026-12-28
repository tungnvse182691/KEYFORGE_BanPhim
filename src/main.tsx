import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, lazy, Suspense, useRef } from "react";
import { useCart } from "./store/cart";
import { Shop, ProductDetail } from "./pages/Shop";
import { CartDrawer, Cart, Checkout, OrderPage } from "./pages/Cart";
import { Collections } from "./pages/Collections";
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
import { ShoppingBag, Menu, X, ArrowLeft, UserRound } from "lucide-react";
import { useSession } from "./lib/auth";
import { Login, Admin } from "./pages/Account";
import "@fontsource-variable/inter";
import "./style.css";
const Home = lazy(() => import("./pages/Home"));
const Studio = lazy(() =>
  import("./pages/Studio").then((m) => ({ default: m.Studio })),
);
const pages: Record<string, string> = {
  "/": "Trang chủ",
  "/shop": "Cửa hàng",
  "/studio": "Studio",
  "/cart": "Giỏ hàng",
  "/login": "Đăng nhập",
  "/admin": "Quản trị",
};
function App() {
  const { data: user } = useSession();
  const account = user?.role === "admin" ? "/admin" : "/login";
  const accountLabel = user
    ? user.role === "admin"
      ? "Quản trị"
      : "Tài khoản"
    : "Đăng nhập";
  const [open, toggle] = useState(false);
  const { pathname } = useLocation();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const desktop = matchMedia("(min-width:768px)");
    const close = () => toggle(false);
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
        trigger.current?.focus();
      }
    };
    menu.current?.querySelector("a")?.focus();
    desktop.addEventListener("change", close);
    document.addEventListener("keydown", escape);
    return () => {
      desktop.removeEventListener("change", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const count = useCart((s) =>
    s.items.reduce((n, item) => n + item.quantity, 0),
  );
  const openCart = useCart((s) => s.open);
  useEffect(() => {
    const title =
      pages[pathname] ??
      (pathname.startsWith("/shop/")
        ? "Chi tiết sản phẩm"
        : pathname === "/checkout"
          ? "Thanh toán"
          : pathname.startsWith("/order/")
            ? "Chi tiết đơn hàng"
            : "Không tìm thấy trang");
    document.title = title + " — KEYFORGE";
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
          <nav
            ref={menu}
            aria-label="Điều hướng chính"
            id="navigation"
            className={open ? "open" : ""}
          >
            {Object.entries(pages)
              .slice(0, 3)
              .map(([to, label]) => (
                <NavLink key={to} to={to}>
                  {label}
                </NavLink>
              ))}
          </nav>
          <div className="flex items-center gap-1 md:gap-3">
            <Link
              to={account}
              aria-label={accountLabel}
              className="flex min-h-11 min-w-11 items-center justify-center gap-2 text-sm font-semibold"
            >
              <UserRound size={21} />
              <span className="hidden lg:inline">{accountLabel}</span>
            </Link>
            <button
              className="cart flex items-center gap-2"
              aria-current={pathname === "/cart" ? "page" : undefined}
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
              ref={trigger}
              aria-controls="navigation"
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
      <div inert={open}>
        <Suspense
          fallback={
            <main className="page" role="status">
              Đang tải trang…
            </main>
          }
        >
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/admin" element={<Admin />} />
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
        </Suspense>
        <footer>
          <div>
            <Link to="/" className="inline-flex items-center gap-1">
              <img src="/k.svg" width="28" height="28" alt="" />
              <b>KEYFORGE</b>
            </Link>
            <p>Khám phá bàn phím cơ và tự phối màu cho từng bộ phím.</p>
          </div>
          <div className="foot-links">
            {Object.entries(pages)
              .slice(0, 4)
              .map(([url, label]) => (
                <Link key={url} to={url}>
                  {label}
                </Link>
              ))}
            <Link to={account}>{accountLabel}</Link>
          </div>
          <p>Dữ liệu sản phẩm là dữ liệu mẫu phục vụ bản dựng thử</p>
        </footer>
      </div>
    </>
  );
}
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 60000 } },
});
async function start() {
  if (__KEYFORGE_MOCK__) {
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
