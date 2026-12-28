export function Loading({
  variant = "card",
  count = 4,
}: {
  variant?: "card" | "preset" | "detail" | "order";
  count?: number;
}) {
  const status = { role: "status", "aria-label": "Đang tải dữ liệu" };
  if (variant === "order") {
    return (
      <div {...status} className="animate-pulse">
        <div className="mb-9 h-20 w-3/4 rounded-xl bg-black/10" />
        <div className="bag-columns">
          <div className="h-80 rounded-2xl bg-black/5" />
          <div className="h-72 rounded-2xl bg-black/5" />
        </div>
      </div>
    );
  }
  if (variant === "detail") {
    return (
      <div {...status} className="board-detail animate-pulse">
        <div className="board-preview bg-black/5" />
        <div className="grid min-h-[540px] content-start gap-6">
          <div className="h-14 w-4/5 rounded-lg bg-black/10" />
          <div className="h-7 w-1/3 rounded bg-black/10" />
          <div className="h-48 rounded-xl bg-black/5" />
          <div className="h-24 w-3/4 rounded-lg bg-black/5" />
          <div className="h-12 rounded-full bg-black/10" />
        </div>
      </div>
    );
  }
  return (
    <div className="product-grid" {...status}>
      {Array.from({ length: count }, (_, i) => (
        <div className="animate-pulse" key={i}>
          {variant === "preset" ? (
            <div className="min-h-64 rounded-2xl bg-black/5" />
          ) : (
            <>
              <div className="aspect-[1.4] rounded-2xl bg-black/5" />
              <div className="mt-4 mb-2 h-6 w-4/5 rounded bg-black/10" />
              <div className="h-5 w-1/2 rounded bg-black/5" />
              <div className="mt-4 h-10 rounded-full bg-black/5" />
            </>
          )}
        </div>
      ))}
    </div>
  );
}
export function Failure({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <div role="alert" className="py-12 text-center">
      <p className="mb-5">
        {error instanceof Error && /[À-ỹ]/.test(error.message)
          ? error.message
          : "Không thể tải dữ liệu. Vui lòng kiểm tra kết nối."}
      </p>
      <button className="btn secondary" onClick={() => retry()}>
        Thử lại
      </button>
    </div>
  );
}
