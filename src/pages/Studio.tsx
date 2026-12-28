import { lazy, Suspense, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Bookmark,
  Check,
  Layers,
  Rotate3D,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { usePresets } from "../lib/api";
import { money } from "../lib/types";
import {
  bases,
  cases,
  choicesFromId,
  configure,
  fromPreset,
  initial,
  names,
  palettes,
  studioDescription,
  studioProduct,
  switches,
  switchLabel,
  type Choices,
} from "../lib/studio";
import { useCart } from "../store/cart";
import Fallback, { hasWebGL } from "../components/ui/Fallback";
import { Failure, Loading } from "../components/ui/Feedback";
import "./studio.css";

const Scene = lazy(() => import("../components/three/Scene"));
const storageKey = "keyforge-studio-v1";
function readSaved(): string[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (Array.isArray(raw))
      return raw.filter((id) => typeof id === "string" && choicesFromId(id));
  } catch {
    /* Storage may be disabled. */
  }
  return [];
}

export function Studio() {
  const [params, setParams] = useSearchParams();
  const { data, isPending, error, refetch } = usePresets();
  const selected = params.get("preset");
  const preset = data?.find((p) => p.id === selected);
  const configId = params.get("config");
  const config = useMemo(
    () =>
      configure(
        preset
          ? fromPreset(preset)
          : (choicesFromId(configId ?? "") ?? initial),
      ),
    [preset, configId],
  );
  const product = studioProduct(config);
  const [exploded, setExploded] = useState(false);
  const [saved, setSaved] = useState(readSaved);
  const [storageError, setStorageError] = useState(false);
  const add = useCart((s) => s.add);
  const isSaved = saved.includes(product.id);
  if (selected && isPending)
    return (
      <main className="page">
        <Loading />
      </main>
    );
  function persist(ids: string[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(ids));
      setSaved(ids);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }
  function change(patch: Partial<Choices>) {
    const next = studioProduct(configure({ ...config, ...patch }));
    setParams({ config: next.id }, { replace: true });
  }
  return (
    <main className="studio">
      <div className="st-preview">
        <div className="st-top">
          <h1>
            Studio<span>.</span>
          </h1>
          {hasWebGL() && (
            <button
              className="st-layers"
              aria-pressed={exploded}
              onClick={() => setExploded(!exploded)}
            >
              <Layers size={16} />
              {exploded ? "Lắp lại" : "Tách lớp"}
            </button>
          )}
        </div>
        <div className="st-view" aria-label={product.description}>
          <Fallback config={config}>
            {hasWebGL() && (
              <Suspense
                fallback={<div className="st-wait">Đang dựng bàn phím…</div>}
              >
                <Scene mode="studio" config={config} exploded={exploded} />
              </Suspense>
            )}
          </Fallback>
        </div>
        {hasWebGL() && (
          <p className="st-drag">
            <Rotate3D size={17} /> Kéo để xoay bàn phím
          </p>
        )}
        <div className="st-presets">
          <h2>Cấu hình mẫu</h2>
          {isPending ? (
            <p role="status">Đang tải mẫu…</p>
          ) : error ? (
            <Failure error={error} retry={refetch} />
          ) : (
            <>
              {!data?.length && <p>Chưa có cấu hình mẫu.</p>}
              {selected && !preset && (
                <p>Không tìm thấy mẫu này. Hãy chọn mẫu khác.</p>
              )}
              <div>
                {data?.map((p) => (
                  <button
                    key={p.id}
                    aria-pressed={preset === p}
                    onClick={() =>
                      setParams({ preset: p.id }, { replace: true })
                    }
                  >
                    <i style={{ background: p.color }} />
                    {p.name}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      <section className="st-panel">
        <h2>{preset?.name ?? "Cấu hình của bạn"}</h2>
        <fieldset>
          <legend>Layout</legend>
          <div className="st-grid">
            {names(bases).map((layout) => (
              <button
                key={layout}
                aria-pressed={config.layout === layout}
                onClick={() => change({ layout })}
              >
                {layout}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>
            Màu vỏ <span>{config.caseColor}</span>
          </legend>
          <div className="st-cases">
            {names(cases).map((caseColor) => (
              <button
                key={caseColor}
                aria-label={caseColor}
                title={caseColor}
                aria-pressed={config.caseColor === caseColor}
                onClick={() => change({ caseColor })}
                style={{ background: cases[caseColor] }}
              >
                {config.caseColor === caseColor && (
                  <Check
                    size={17}
                    strokeWidth={3}
                    color={caseColor === "Kem" ? "#141210" : "white"}
                  />
                )}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>
            Bộ keycap <span>{config.keycapColor}</span>
          </legend>
          <div className="st-palettes">
            {names(palettes).map((keycapColor) => (
              <button
                key={keycapColor}
                aria-label={keycapColor}
                title={keycapColor}
                aria-pressed={config.keycapColor === keycapColor}
                onClick={() => change({ keycapColor })}
              >
                {palettes[keycapColor].map((hex) => (
                  <i key={hex} style={{ background: hex }} />
                ))}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Switch</legend>
          <div className="st-grid">
            {names(switches).map((sw) => (
              <button
                key={sw}
                aria-pressed={config.switch === sw}
                onClick={() => change({ switch: sw })}
              >
                {switchLabel[sw]}
              </button>
            ))}
          </div>
          <p>{switches[config.switch]}</p>
        </fieldset>
        <dl aria-live="polite">
          <div>
            <dt>Layout {config.layout}</dt>
            <dd>{money(bases[config.layout])}</dd>
          </div>
          <div>
            <dt>Switch {switchLabel[config.switch]}</dt>
            <dd>+{money(product.price - bases[config.layout])}</dd>
          </div>
          <div>
            <dt>Tổng cộng</dt>
            <dd>{money(product.price)}</dd>
          </div>
        </dl>
        <button
          className="btn"
          onClick={() => add(product, 1, studioDescription(config))}
        >
          <ShoppingBag size={18} />
          Thêm vào giỏ
        </button>
        <button
          className="st-save"
          disabled={isSaved}
          onClick={() => persist([product.id, ...saved])}
        >
          {isSaved ? <Check size={16} /> : <Bookmark size={16} />}
          {isSaved ? "Đã lưu cấu hình" : "Lưu cấu hình"}
        </button>
        {storageError && (
          <p role="alert">Không thể cập nhật bộ nhớ trên thiết bị này.</p>
        )}
        {saved.length > 0 && (
          <div className="st-saved">
            <h3>Cấu hình đã lưu</h3>
            {saved.map((id) => {
              const choice = choicesFromId(id)!;
              return (
                <div key={id}>
                  <button
                    onClick={() => setParams({ config: id }, { replace: true })}
                    aria-pressed={product.id === id}
                  >
                    {studioDescription(choice)}
                  </button>
                  <button
                    aria-label={"Xóa " + studioDescription(choice)}
                    onClick={() => persist(saved.filter((v) => v !== id))}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
