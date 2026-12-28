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
            <Link
              className="cart flex items-center gap-2"
              aria-label="Giỏ hàng, 0 sản phẩm"
              to="/cart"
            >
              <ShoppingBag size={21} /> <span>0</span>
            </Link>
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
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="*"
          element={
            <main className="grid place-content-center text-center">
              <small>{pages[pathname] ?? "KEYFORGE"}</small>
              <h1>
                Đang dựng<span>.</span>
              </h1>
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
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
