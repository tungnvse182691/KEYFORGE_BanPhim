import { Component, lazy, Suspense, useState, type ReactNode } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LogOut,
  ShieldCheck,
  UserRound,
  ArrowUpRight,
} from "lucide-react";
import {
  useSession,
  signIn,
  signOut,
  listOrders,
  updateStatus,
} from "../lib/auth";
import { useProducts } from "../lib/api";
import { statusSchema, money, type Order } from "../lib/types";
import { Failure } from "../components/ui/Feedback";
import "./account.css";

import { Brand } from "../components/ui/Footer";
import { hasWebGL } from "../components/ui/Fallback";
const StageScene = lazy(() => import("../components/three/Scene"));

function StagePhoto() {
  return (
    <img
      className="stage-photo"
      src="https://images.pexels.com/photos/18382824/pexels-photo-18382824.jpeg?auto=compress&cs=tinysrgb&w=1600"
      alt="Bàn phím cơ trên nền tối"
    />
  );
}
class StageBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <StagePhoto /> : this.props.children;
  }
}
function LoginStage() {
  return (
    <section className="login-stage">
      <Brand />
      <div className="stage-copy">
        <h2>
          Gõ là nghiện<span>.</span>
        </h2>
        <p>Tự tay phối phím, tạo chất riêng.</p>
      </div>
      <div className="stage-visual" aria-hidden="true">
        {hasWebGL() ? (
          <StageBoundary>
            <Suspense fallback={<div className="stage-loading" />}>
              <StageScene mode="login" />
            </Suspense>
          </StageBoundary>
        ) : (
          <StagePhoto />
        )}
      </div>
    </section>
  );
}
function Logout() {
  const client = useQueryClient();
  const logout = useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      client.removeQueries({ queryKey: ["admin"] });
      client.removeQueries({ queryKey: ["orders"] });
      client.setQueryData(["session"], null);
    },
  });
  return (
    <div>
      <button
        className="btn secondary"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        <LogOut size={17} />
        Đăng xuất
      </button>
      {logout.error && <p role="alert">{logout.error.message}</p>}
    </div>
  );
}
function SessionWait() {
  const query = useSession();
  return (
    <main className="page">
      {query.error ? (
        <Failure error={query.error} retry={query.refetch} />
      ) : (
        <p role="status">Đang kiểm tra phiên…</p>
      )}
    </main>
  );
}
export function Login() {
  const session = useSession();
  const client = useQueryClient();
  const [show, setShow] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const login = useMutation({
    mutationFn: signIn,
    onSuccess: (user) => {
      client.setQueryData(["session"], user);
      if (user.role === "customer") navigate("/", { replace: true });
    },
  });
  if (session.isPending || session.error) return <SessionWait />;
  if (session.data?.role === "admin") return <Navigate to="/admin" replace />;
  if (session.data)
    return (
      <main className="page">
        <h1 className="page-title">
          Tài khoản<span>.</span>
        </h1>
        <p className="mb-6">{session.data.email}</p>
        {location.state?.admin && (
          <p role="alert">Tài khoản khách không có quyền quản trị.</p>
        )}
        <div className="flex flex-wrap gap-3 mt-5">
          <Link to="/shop" className="btn">
            Tiếp tục mua sắm
          </Link>
          <Logout />
        </div>
      </main>
    );
  function quick(address: string) {
    const password = "Demo-KF-2026";
    setEmail(address);
    setPassword(password);
    setShow(false);
    login.mutate({ email: address, password });
  }
  return (
    <main className="access">
      <LoginStage />
      <div className="access-pane">
        <form
          aria-label="Đăng nhập"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!login.isPending)
              login.mutate({ email: email.trim(), password });
          }}
        >
          <h1>Chào mừng trở lại</h1>
          <p>
            {location.state?.admin
              ? "Đăng nhập bằng tài khoản quản trị để tiếp tục."
              : "Đăng nhập để tiếp tục cùng KEYFORGE."}
          </p>
          <label htmlFor="email">Thư điện tử</label>
          <input
            id="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            required
            autoComplete="username"
            placeholder="ban@example.com"
          />
          <label htmlFor="password">Mật khẩu</label>
          <div className="relative">
            <input
              id="password"
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              type={show ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 px-4"
              aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              onClick={() => setShow(!show)}
            >
              {show ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
          <button
            type="submit"
            className="login-submit"
            disabled={login.isPending}
          >
            {login.isPending ? "Đang đăng nhập…" : "Đăng nhập"}
            <ArrowRight size={20} />
          </button>
          {login.error && (
            <p role="alert">
              {login.error.message.replace("Email", "Thư điện tử")}
            </p>
          )}
          {__KEYFORGE_MOCK__ && (
            <div className="trial">
              <h2>Tài khoản mẫu cho bản dựng thử.</h2>
              <div>
                {[
                  {
                    role: "Quản trị",
                    address: "admin@keyforge.test",
                    Icon: ShieldCheck,
                  },
                  {
                    role: "Khách hàng",
                    address: "khach@keyforge.test",
                    Icon: UserRound,
                  },
                ].map(({ role, address, Icon }) => (
                  <button
                    type="button"
                    disabled={login.isPending}
                    key={address}
                    onClick={() => quick(address)}
                  >
                    <Icon size={21} />
                    <strong>{role}</strong>
                    <span>{address}</span>
                    <b>
                      Bấm để vào ngay <ArrowUpRight size={16} />
                    </b>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>
      </div>
    </main>
  );
}
export function Admin() {
  const session = useSession();
  if (session.isPending || session.error) return <SessionWait />;
  if (session.data?.role !== "admin")
    return <Navigate to="/login" state={{ admin: true }} replace />;
  return <Dashboard />;
}
function Dashboard() {
  const products = useProducts();
  const orders = useQuery({
    queryKey: ["admin", "orders"],
    queryFn: listOrders,
    staleTime: 0,
  });
  const [stock, setStock] = useState(false);
  const [term, setTerm] = useState("");
  const client = useQueryClient();
  const update = useMutation({
    mutationFn: updateStatus,
    onSuccess: (order) => {
      client.setQueryData(["orders", order.id], order);
      client.setQueryData<Order[]>(["admin", "orders"], (old) =>
        old?.map((o) => (o.id === order.id ? order : o)),
      );
    },
  });
  const rows = orders.data ?? [];
  const matches = (s: string) =>
    s.toLowerCase().includes(term.trim().toLowerCase());
  const items = products.data?.filter((p) => matches(p.name)) ?? [];
  const filtered = rows.filter((o) => matches(o.id + " " + o.customer.name));
  const current = stock ? products : orders;
  return (
    <main className="page management">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <h1 className="page-title">
          Quản trị<span>.</span>
        </h1>
        <Logout />
      </div>
      {__KEYFORGE_MOCK__ && (
        <p className="mt-3 text-sm">
          Bản thử nghiệm · Đơn hàng trên trình duyệt này
        </p>
      )}
      <dl>
        {[
          ["Đơn hàng", orders.data?.length],
          [
            "Chờ xử lý",
            orders.data?.filter((o) => o.status === "Đã nhận đơn").length,
          ],
          [
            "Giá trị đơn đã giao",
            orders.data &&
              money(
                rows.reduce(
                  (s, o) => s + (o.status === "Đã giao" ? o.total : 0),
                  0,
                ),
              ),
          ],
          ["Sản phẩm", products.data?.length],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value ?? "—"}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2 items-center mb-6">
        {["Đơn hàng", "Tồn kho"].map((label, i) => (
          <button
            key={label}
            className={"btn " + (stock === !!i ? "" : "secondary")}
            aria-pressed={stock === !!i}
            onClick={() => {
              setStock(!!i);
              setTerm("");
            }}
          >
            {label}
          </button>
        ))}
        <input
          type="search"
          className="md:ml-auto"
          aria-label="Tìm kiếm"
          placeholder={stock ? "Tên sản phẩm" : "Mã đơn hoặc tên khách"}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      </div>
      {update.error && <p role="alert">{update.error.message}</p>}
      {update.isSuccess && (
        <p role="status">
          Đã cập nhật {update.data.id} · {update.data.status}
        </p>
      )}
      {current.error ? (
        <Failure error={current.error} retry={() => current.refetch()} />
      ) : current.isPending ? (
        <p role="status">Đang tải…</p>
      ) : stock ? (
        items.length ? (
          items.map((p) => (
            <div className="manage-row" key={p.id}>
              <Link to={"/shop/" + p.id}>{p.name}</Link>
              <span>{p.layout}</span>
              <span>{money(p.price)}</span>
              <b>{p.stock ? "Còn " + p.stock : "Hết hàng"}</b>
            </div>
          ))
        ) : (
          <p>Không tìm thấy sản phẩm.</p>
        )
      ) : filtered.length ? (
        filtered.map((o) => (
          <div className="manage-row" key={o.id}>
            <Link to={"/order/" + o.id}>{o.id}</Link>
            <span>{o.customer.name}</span>
            <b>{money(o.total)}</b>
            <select
              aria-label={"Trạng thái " + o.id}
              value={o.status}
              disabled={update.isPending}
              onChange={(e) =>
                update.mutate({
                  id: o.id,
                  status: statusSchema.parse(e.target.value),
                })
              }
            >
              {statusSchema.options.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        ))
      ) : (
        <p className="py-10 text-center">
          {term ? "Không tìm thấy đơn phù hợp." : "Chưa có đơn hàng."}
        </p>
      )}
    </main>
  );
}
