export function Loading() {
  return (
    <div className="product-grid" role="status" aria-label="Đang tải">
      {[1, 2, 3, 4].map((i) => (
        <div className="animate-pulse" key={i}>
          <div className="aspect-[1.4] rounded-2xl bg-black/5" />
          <div className="my-4 h-5 w-4/5 rounded bg-black/10" />
          <div className="h-4 w-1/2 rounded bg-black/5" />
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
