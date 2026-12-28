import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CircleCheck,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { Keyboard } from "../components/ui/Keyboard";
import { Loading, Failure } from "../components/ui/Feedback";
import { useOrder, useCreateOrder } from "../lib/api";
import {
  customerSchema,
  money,
  totals,
  type CartItem,
  type Customer,
} from "../lib/types";
import { studioDescription } from "../lib/studio";
import { remaining, useCart } from "../store/cart";
import "./cart.css";

function Empty() {
  return (
    <div className="bag-empty">
      <ShoppingBag size={46} strokeWidth={1.3} />
      <h2>Giỏ hàng đang trống</h2>
      <Link className="btn" to="/shop">
        Đến cửa hàng <ArrowRight size={18} />
      </Link>
    </div>
  );
}

function Lines({
  items,
  editable = false,
}: {
  items: CartItem[];
  editable?: boolean;
}) {
  const { change, remove } = useCart();
  return (
    <ul className={editable ? "bag-lines" : "bag-lines compact"}>
      {items.map((item) => {
        const { product, quantity, configuration } = item;
        const full = remaining(items, product) <= 0;
        return (
          <li key={JSON.stringify([product.id, configuration])}>
            <div className="bag-image">
              <Keyboard product={product} />
            </div>
            <div className="bag-copy">
              <Link
                to={
                  product.id.startsWith("studio-")
                    ? "/studio?config=" + encodeURIComponent(product.id)
                    : "/shop/" + product.id
                }
              >
                {product.name}
              </Link>
              <div>
                {product.id.startsWith("studio-")
                  ? "Studio · " + studioDescription(product)
                  : configuration
                    ? configuration
                    : product.layout + " · " + product.switch}
              </div>
              {editable ? (
                <>
                  <div className="bag-tools">
                    <div className="bag-counter">
                      <button
                        aria-label={"Giảm số lượng " + product.name}
                        disabled={quantity <= 1}
                        onClick={() => change(item, quantity - 1)}
                      >
                        <Minus size={15} />
                      </button>
                      <output aria-label={"Số lượng " + product.name}>
                        {quantity}
                      </output>
                      <button
                        aria-label={"Tăng số lượng " + product.name}
                        disabled={full}
                        onClick={() => change(item, quantity + 1)}
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                    <button
                      onClick={() => remove(item)}
                      aria-label={"Xóa " + product.name}
                    >
                      <Trash2 size={17} /> Xóa
                    </button>
                  </div>
                  {full && <div>Đã đạt số lượng tối đa trong kho.</div>}
                </>
              ) : (
                <div>Số lượng × {quantity}</div>
              )}
            </div>
            <strong>{money(product.price * quantity)}</strong>
          </li>
        );
      })}
    </ul>
  );
}

function Costs({ amounts }: { amounts: ReturnType<typeof totals> }) {
  return (
    <dl className="bag-costs">
      <div>
        <dt>Tạm tính</dt>
        <dd>{money(amounts.subtotal)}</dd>
      </div>
      <div>
        <dt>Phí vận chuyển</dt>
        <dd>{amounts.shipping ? money(amounts.shipping) : "Miễn phí"}</dd>
      </div>
      <div>
        <dt>Tổng cộng</dt>
        <dd>{money(amounts.total)}</dd>
      </div>
    </dl>
  );
}
function Summary({
  items,
  children,
  preview = false,
}: {
  items: CartItem[];
  children: ReactNode;
  preview?: boolean;
}) {
  const amounts = totals(items);
  return (
    <aside className="bag-summary">
      <h2>Tóm tắt đơn hàng</h2>
      {preview && <Lines items={items} />}
      <Costs amounts={amounts} />
      {!preview && (
        <div className="bag-shipping">
          <Truck size={20} />
          {amounts.shipping
            ? "Mua thêm " +
              money(2000000 - amounts.subtotal) +
              " để được miễn phí vận chuyển."
            : "Đơn hàng được miễn phí vận chuyển."}
        </div>
      )}
      {children}
    </aside>
  );
}
function Pay() {
  return (
    <Link className="btn" to="/checkout">
      Thanh toán <ArrowRight size={18} />
    </Link>
  );
}
export function CartDrawer() {
  const ref = useRef<HTMLDialogElement>(null);
  const { visible, close, items } = useCart();

  useEffect(() => {
    const dialog = ref.current!;
    if (!visible) return;
    dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previous;
    };
  }, [visible]);
  if (!visible) return null;
  return (
    <dialog
      className="bag-drawer"
      ref={ref}
      aria-label="Giỏ hàng"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget || (e.target as Element).closest("a"))
          close();
      }}
    >
      <div className="bag-panel">
        <div className="bag-head">
          <h2>Giỏ hàng</h2>
          <button aria-label="Đóng giỏ hàng" onClick={close}>
            <X />
          </button>
        </div>
        {items.length ? (
          <>
            <div
              className="bag-scroll"
              tabIndex={0}
              role="region"
              aria-label="Sản phẩm trong giỏ"
            >
              <Lines items={items} editable />
            </div>
            <Costs amounts={totals(items)} />
            <Pay />
            <Link className="bag-view" to="/cart">
              Xem giỏ hàng
            </Link>
          </>
        ) : (
          <Empty />
        )}
      </div>
    </dialog>
  );
}

export function Cart() {
  const items = useCart((s) => s.items);
  return (
    <main className="page bag-page">
      <h1 className="page-title">
        Giỏ hàng<span>.</span>
      </h1>
      {!items.length ? (
        <Empty />
      ) : (
        <div className="bag-columns">
          <div>
            <Lines items={items} editable />
            <Link className="bag-back" to="/shop">
              <ArrowLeft size={17} />
              Tiếp tục mua sắm
            </Link>
          </div>
          <Summary items={items}>
            <Pay />
          </Summary>
        </div>
      )}
    </main>
  );
}

const fields = [
  ["name", "Họ và tên", "text", "name", "Nguyễn Minh Anh"],
  ["phone", "Số điện thoại", "tel", "tel", "0912345678"],
  ["email", "Thư điện tử", "email", "email", "anh@example.com"],
  [
    "address",
    "Địa chỉ giao hàng",
    "text",
    "street-address",
    "Số nhà, đường, phường/xã, tỉnh/thành phố",
  ],
  [
    "note",
    "Ghi chú (không bắt buộc)",
    "textarea",
    "off",
    "Lời nhắn cho người giao hàng",
  ],
] as const;

export function Checkout() {
  const { items, clear } = useCart();
  const mutation = useCreateOrder();
  const navigate = useNavigate();
  const [errors, setErrors] = useState<Partial<Record<keyof Customer, string>>>(
    {},
  );
  const submitting = useRef(false);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting.current) return;
    const form = e.currentTarget;
    const result = customerSchema.safeParse(
      Object.fromEntries(new FormData(form)),
    );
    if (!result.success) {
      const messages: typeof errors = {};
      for (const issue of result.error.issues)
        messages[issue.path[0] as keyof Customer] ??= issue.message;
      setErrors(messages);
      form
        .querySelector<HTMLElement>('[name="' + Object.keys(messages)[0] + '"]')
        ?.focus();
      return;
    }
    setErrors({});
    submitting.current = true;
    mutation.mutate(
      { customer: result.data, items },
      {
        onSuccess(order) {
          clear();
          navigate("/order/" + order.id, { replace: true });
        },
        onError() {
          submitting.current = false;
        },
      },
    );
  }
  return (
    <main className="page bag-page">
      <h1 className="page-title">
        Thanh toán<span>.</span>
      </h1>
      {!items.length ? (
        <Empty />
      ) : (
        <div className="bag-columns">
          <form id="checkout" noValidate onSubmit={submit}>
            <h2>Thông tin nhận hàng</h2>
            <p className="bag-notice">
              Đây là bản dựng thử. Vui lòng dùng thông tin mẫu.
            </p>
            <fieldset disabled={mutation.isPending} className="bag-fields">
              {fields.map(([name, label, type, autoComplete, placeholder]) => {
                const attrs = {
                  name,
                  autoComplete,
                  placeholder,
                  required: name !== "note",
                  "aria-invalid": !!errors[name],
                  "aria-describedby": errors[name]
                    ? name + "-error"
                    : undefined,
                  onChange: () => {
                    if (errors[name])
                      setErrors({ ...errors, [name]: undefined });
                  },
                };
                return (
                  <label key={name} className={"field-" + name}>
                    {label}
                    {type === "textarea" ? (
                      <textarea {...attrs} rows={3} />
                    ) : (
                      <input {...attrs} type={type} />
                    )}
                    {errors[name] && (
                      <span role="alert" id={name + "-error"}>
                        {errors[name]}
                      </span>
                    )}
                  </label>
                );
              })}
            </fieldset>
          </form>
          <Summary items={items} preview>
            {mutation.isError && (
              <div role="alert">{mutation.error.message}</div>
            )}
            <button
              type="submit"
              className="btn"
              form="checkout"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Đang đặt hàng…" : "Đặt hàng"}
              <ArrowRight size={18} />
            </button>
            <Link className="bag-view" to="/cart">
              Quay lại giỏ hàng
            </Link>
          </Summary>
        </div>
      )}
    </main>
  );
}

export function OrderPage() {
  const { id = "" } = useParams();
  const { data, error, refetch } = useOrder(id);
  if (error)
    return (
      <main className="page">
        <Failure error={error} retry={refetch} />
      </main>
    );
  if (!data)
    return (
      <main className="page">
        <Loading variant="order" />
      </main>
    );
  const { customer, items, status } = data;
  return (
    <main className="page bag-page">
      <div className="bag-status">
        <CircleCheck size={21} />
        {status}
      </div>
      <h1 className="page-title">Đơn hàng {data.id}</h1>
      <div className="bag-columns">
        <div>
          <h2>Chi tiết đơn hàng</h2>
          <Lines items={items} />
          <Costs amounts={data} />
        </div>
        <aside className="bag-summary">
          <h2>Thông tin người nhận</h2>
          <address>
            <strong>{customer.name}</strong>
            <div>{customer.phone}</div>
            <div>{customer.email}</div>
            <div>{customer.address}</div>
            {customer.note && <div>Ghi chú — {customer.note}</div>}
          </address>
          <Link className="btn" to="/shop">
            Tiếp tục mua sắm <ArrowRight size={18} />
          </Link>
        </aside>
      </div>
    </main>
  );
}
