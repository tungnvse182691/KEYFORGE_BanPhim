import { useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  ShoppingBag,
  Clock3,
  Wallet,
  Package,
  Search,
  CalendarDays,
} from "lucide-react";
import { useProducts } from "../lib/api";
import { listOrders, updateStatus } from "../lib/auth";
import { money, statusSchema, type Order, type Product } from "../lib/types";
import { Failure } from "../components/ui/Feedback";
import { Preview } from "./Gallery";
import "./dashboard.css";

const labels: Record<Order["status"], string> = {
  "Đã nhận đơn": "Chờ xử lý",
  "Đang chuẩn bị": "Đang chuẩn bị",
  "Đang giao": "Đang giao",
  "Đã giao": "Hoàn thành",
  "Đã hủy": "Đã hủy",
};
const placed = (o: Order) => new Date(o.placedAt ?? Number(o.id.slice(3)));
const dayLabel = (date: Date) =>
  date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
const sum = (orders: Order[]) =>
  orders.reduce((total, o) => total + o.total, 0);
const normalize = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
function lastWeek(rows: Order[]) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() + i - 6);
    const day = rows.filter(
      (o) => placed(o).toDateString() === date.toDateString(),
    );
    return {
      date: dayLabel(date),
      count: day.length,
      total: sum(day.filter((o) => o.status === "Đã giao")),
    };
  });
}
function Chart({ days }: { days: ReturnType<typeof lastWeek> }) {
  const max = Math.max(1, ...days.map((d) => d.total));
  return (
    <section className="revenue-panel">
      <div className="chart-heading">
        <h2>Doanh thu 7 ngày</h2>
        <span>
          <CalendarDays size={16} />
          {days[0].date} – {days[6].date}
        </span>
      </div>
      <p>Đơn hoàn thành theo ngày đặt</p>
      <div className="revenue-bars">
        {days.map((d) => (
          <div
            key={d.date}
            tabIndex={0}
            aria-label={d.date + " · " + money(d.total)}
          >
            <div className="bar-space">
              <div
                className="revenue-bar"
                style={{ height: (100 * d.total) / max + "%" }}
              >
                <span>{money(d.total)}</span>
              </div>
            </div>
            <time>{d.date}</time>
          </div>
        ))}
      </div>
    </section>
  );
}
function Inventory({ items, max }: { items: Product[]; max: number }) {
  return (
    <table className="inventory">
      <thead>
        <tr>
          {["Sản phẩm", "Bố cục", "Giá bán", "Tồn kho"].map((t) => (
            <th key={t}>{t}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {items.map((p) => (
          <tr key={p.id}>
            <td>
              <Link to={"/shop/" + p.id}>
                <Preview product={p} />
                {p.name}
              </Link>
            </td>
            <td>{p.layout}</td>
            <td>{money(p.price)}</td>
            <td>
              <div className="stock-level">
                <b>{p.stock}</b>
                <meter
                  min={0}
                  max={max}
                  value={p.stock}
                  aria-label={"Tồn kho " + p.name}
                />
                {p.stock < 5 && <span>Sắp hết</span>}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export function Dashboard({ logout }: { logout: ReactNode }) {
  const products = useProducts();
  const orders = useQuery({
    queryKey: ["admin", "orders"],
    queryFn: listOrders,
    staleTime: 0,
  });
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
  const [view, setView] = useState("all");
  const [term, setTerm] = useState("");
  const panel = useRef<HTMLElement>(null);
  const stock = view === "stock";
  const rows = orders.data ?? [],
    productsList = products.data ?? [];
  const days = lastWeek(rows);
  const pending = rows.filter((o) => o.status === "Đã nhận đơn"),
    done = rows.filter((o) => o.status === "Đã giao");
  const cards = [
    {
      id: "all",
      title: "Đơn hàng",
      value: rows.length,
      note: days.reduce((n, d) => n + d.count, 0) + " đơn trong 7 ngày",
      Icon: ShoppingBag,
    },
    {
      id: "pending",
      title: "Chờ xử lý",
      value: pending.length,
      note:
        rows.filter((o) => o.status === "Đang giao").length + " đơn đang giao",
      Icon: Clock3,
    },
    {
      id: "done",
      title: "Giá trị đơn đã giao",
      value: money(sum(done)),
      note: done.length + " đơn hoàn thành",
      Icon: Wallet,
    },
    {
      id: "stock",
      title: "Sản phẩm",
      value: productsList.length,
      note: productsList.filter((p) => p.stock < 5).length + " mẫu sắp hết",
      Icon: Package,
    },
  ];
  const matches = (s: string) => normalize(s).includes(normalize(term.trim()));
  const filtered = (
    view === "pending" ? pending : view === "done" ? done : rows
  ).filter((o) => matches(o.id + " " + o.customer.name));
  const items = productsList.filter((p) => matches(p.name));
  function open(id: string, scroll = false) {
    setView(id);
    setTerm("");
    update.reset();
    if (scroll)
      requestAnimationFrame(() =>
        panel.current?.scrollIntoView({
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        }),
      );
  }
  const error = orders.error || products.error;
  return (
    <main className="page management">
      <div className="admin-title">
        <div>
          <h1>
            Quản trị<span>.</span>
          </h1>
          {__KEYFORGE_MOCK__ && <p>Dữ liệu mẫu phục vụ bản dựng thử.</p>}
        </div>
        {logout}
      </div>
      {error ? (
        <Failure
          error={error}
          retry={() => {
            orders.refetch();
            products.refetch();
          }}
        />
      ) : orders.isPending || products.isPending ? (
        <p role="status">Đang tải dữ liệu…</p>
      ) : (
        <>
          <div className="metrics">
            {cards.map(({ id, title, value, note, Icon }) => (
              <button
                key={id}
                className={"metric " + id}
                aria-pressed={view === id}
                onClick={() => open(id, true)}
              >
                <span>
                  <Icon size={19} />
                  {title}
                  <ArrowUpRight size={16} />
                </span>
                <strong>{value}</strong>
                <small>{note}</small>
              </button>
            ))}
          </div>
          <Chart days={days} />
          <section className="admin-panel" ref={panel}>
            <div className="admin-tools">
              <div>
                {["Đơn hàng", "Tồn kho"].map((label, i) => (
                  <button
                    key={label}
                    aria-pressed={stock === !!i}
                    onClick={() => open(i ? "stock" : "all")}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label>
                <Search size={17} />
                <input
                  type="search"
                  aria-label="Tìm kiếm"
                  placeholder={stock ? "Tên sản phẩm" : "Mã đơn hoặc tên khách"}
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                />
              </label>
            </div>
            {(view === "pending" || view === "done") && (
              <button className="filter-chip" onClick={() => open("all")}>
                {view === "pending" ? "Chờ xử lý" : "Hoàn thành"} · Bỏ lọc ×
              </button>
            )}
            {update.error && <p role="alert">{update.error.message}</p>}
            {update.isSuccess && (
              <p role="status">
                Đã cập nhật {update.data.id} · {labels[update.data.status]}
              </p>
            )}
            {!(stock ? items : filtered).length ? (
              <div className="admin-empty">
                Không tìm thấy kết quả.{" "}
                <button onClick={() => (term ? setTerm("") : open("all"))}>
                  {term ? "Xóa tìm kiếm" : "Xem tất cả đơn"}
                </button>
              </div>
            ) : (
              <div className="admin-scroll">
                {stock ? (
                  <Inventory
                    items={items}
                    max={Math.max(1, ...productsList.map((p) => p.stock))}
                  />
                ) : (
                  <table className="order-grid">
                    <thead>
                      <tr>
                        {[
                          "Mã đơn",
                          "Khách hàng",
                          "Sản phẩm",
                          "Ngày đặt",
                          "Tổng tiền",
                          "Trạng thái",
                        ].map((t) => (
                          <th key={t}>{t}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((o) => (
                        <tr key={o.id}>
                          <td>
                            <Link to={"/order/" + o.id}>{o.id}</Link>
                          </td>
                          <td>{o.customer.name}</td>
                          <td>
                            {o.items
                              .map(
                                (i) =>
                                  i.product.name +
                                  (i.quantity > 1 ? " × " + i.quantity : ""),
                              )
                              .join(", ")}
                          </td>
                          <td>{placed(o).toLocaleDateString("vi-VN")}</td>
                          <td>
                            <b>{money(o.total)}</b>
                          </td>
                          <td>
                            <select
                              aria-label={"Trạng thái " + o.id}
                              data-status={o.status}
                              disabled={update.isPending}
                              value={o.status}
                              onChange={(e) =>
                                update.mutate({
                                  id: o.id,
                                  status: statusSchema.parse(e.target.value),
                                })
                              }
                            >
                              {statusSchema.options.map((s) => (
                                <option key={s} value={s}>
                                  {labels[s]}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
