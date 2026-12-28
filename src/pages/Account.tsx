import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff, LogOut } from "lucide-react";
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
  const login = useMutation({
    mutationFn: signIn,
    onSuccess: (user) => {
      client.setQueryData(["session"], user);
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
  return (
    <main className="page access">
      <div className="access-art">
        <img
          alt=""
          src="https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&w=1100&q=80"
          onError={(e) => (e.currentTarget.hidden = true)}
        />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fields = new FormData(e.currentTarget);
          login.mutate({
            email: String(fields.get("email")).trim(),
            password: String(fields.get("password")),
          });
        }}
      >
        <h1 className="page-title">
          Đăng nhập<span>.</span>
        </h1>
        {location.state?.admin && (
          <p>Đăng nhập bằng tài khoản quản trị để tiếp tục.</p>
        )}
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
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
            required
            type={show ? "text" : "password"}
            autoComplete="current-password"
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
        {login.error && <p role="alert">{login.error.message}</p>}
        <button className="btn w-full mt-6" disabled={login.isPending}>
          {login.isPending ? "Đang đăng nhập…" : "Đăng nhập"}
          <ArrowRight size={18} />
        </button>
        {__KEYFORGE_MOCK__ && (
          <details className="mt-6 text-sm">
            <summary className="cursor-pointer font-semibold">
              Tài khoản dùng thử
            </summary>
            <p>
              Quản trị · admin@keyforge.test
              <br />
              Khách · khach@keyforge.test
              <br />
              Mật khẩu · <code>Demo-KF-2026</code>
            </p>
          </details>
        )}
      </form>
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
