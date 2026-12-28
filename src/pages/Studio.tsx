import { layouts } from "../lib/layouts";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ChevronsLeftRight,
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
  materials,
  rests,
  profiles,
  displays,
  breakdown,
  cases,
  choicesFromId,
  controls,
  controlPrice,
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
import { Keyboard } from "../components/ui/Keyboard";
import "./studio.css";

const steps = ["Bố cục", "Vỏ", "Keycap", "Switch", "Điều khiển", "Phụ kiện"];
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

const tips = {
  "40%": "Mang đi, gõ văn bản ngắn",
  "60%": "Chơi game, rộng chỗ rê chuột",
  "65%": "Làm việc với phím mũi tên",
  "75%": "Lập trình với hàng phím F",
  TKL: "Soạn thảo, điều hướng riêng",
  "96%": "Nhập số trên bàn nhỏ",
  "100%": "Kế toán, nhập liệu liên tục",
};
function pick<T extends object>(options: T) {
  const keys = names(options);
  return keys[Math.floor(Math.random() * keys.length)];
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
  const [volume, setVolume] = useState(60);
  const [muted, setMuted] = useState(false);
  const tap = useRef({ time: 0, x: 0, start: 0, volume: 60, muted: false });
  function slide(el: HTMLDivElement, x: number) {
    const r = el.getBoundingClientRect();
    setVolume(
      Math.max(
        0,
        Math.min(100, Math.round(((x - r.left - 8) * 100) / (r.width - 16))),
      ),
    );
    setMuted(false);
  }
  const [exploded, setExploded] = useState(false);
  const [saved, setSaved] = useState(readSaved);
  const [storageError, setStorageError] = useState(false);
  const add = useCart((s) => s.add);
  const isSaved = saved.includes(product.id);
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const bar = scroller.current?.previousElementSibling;
    const tab = bar?.children[active] as HTMLElement | undefined;
    if (bar && tab)
      bar.scrollTo({
        left: tab.offsetLeft - (bar.clientWidth - tab.clientWidth) / 2,
      });
  }, [active]);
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
  function options<K extends "material" | "display" | "rest" | "profile">(
    field: K,
    title: string,
    labels: Record<Choices[K], string>,
    hint?: string,
  ) {
    return (
      <fieldset
        data-step={field === "material" || field === "display" ? "" : undefined}
      >
        <legend>
          {title}
          <span>{labels[config[field]]}</span>
        </legend>
        <div
          className="st-grid st-extra"
          style={{
            gridTemplateColumns:
              "repeat(" + Object.keys(labels).length + ",1fr)",
          }}
        >
          {names(labels).map((value) => (
            <button
              key={value}
              aria-pressed={config[field] === value}
              onClick={() => change({ [field]: value })}
            >
              {labels[value]}
            </button>
          ))}
        </div>
        {hint && <p>{hint}</p>}
      </fieldset>
    );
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
                <Scene
                  volume={muted ? 0 : volume}
                  mode="studio"
                  config={config}
                  exploded={exploded}
                />
              </Suspense>
            )}
          </Fallback>
        </div>
        {hasWebGL() && (
          <p className="st-drag">
            <Rotate3D size={17} /> Kéo để xoay bàn phím
          </p>
        )}
        {config.control === "touch" && (
          <div className="st-touch">
            <label htmlFor="volume">
              Thử dải cảm ứng, trượt để chỉnh âm lượng.
            </label>
            <output htmlFor="volume">{muted ? 0 : volume}%</output>
            <div className="st-slider">
              <input
                type="range"
                id="volume"
                min="0"
                max="100"
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setMuted(false);
                  setVolume(e.target.valueAsNumber);
                }}
              />{" "}
              <div
                aria-hidden="true"
                onPointerMove={(e) => {
                  if (
                    e.currentTarget.hasPointerCapture(e.pointerId) &&
                    tap.current.start !== Infinity
                  )
                    slide(e.currentTarget, e.clientX);
                }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const t = tap.current;
                  t.start = e.clientX;
                  if (
                    t.time > 0 &&
                    e.timeStamp - t.time < 360 &&
                    Math.abs(t.x - e.clientX) < 24
                  ) {
                    e.preventDefault();
                    setVolume(t.volume);
                    setMuted(!t.muted);
                    t.time = 0;
                    t.start = Infinity;
                  } else {
                    t.volume = volume;
                    t.muted = muted;
                    slide(e.currentTarget, e.clientX);
                    t.time = 0;
                  }
                }}
                onPointerUp={(e) => {
                  const t = tap.current;
                  if (Math.abs(e.clientX - t.start) < 7) {
                    t.time = e.timeStamp;
                    t.x = e.clientX;
                  }
                }}
              />
            </div>
            <button onClick={() => setMuted(!muted)}>
              {muted ? "Mở tiếng" : "Tắt tiếng"}
            </button>
            <small>Chạm hai lần để tắt hoặc mở tiếng.</small>
          </div>
        )}
      </div>
      <section className="st-panel" aria-label="Cấu hình bàn phím">
        <div className="st-tabs" role="group" aria-label="Nhóm lựa chọn">
          {steps.map((name, i) => (
            <button
              key={name}
              aria-current={active === i ? "location" : undefined}
              onClick={() => {
                const panel = scroller.current!;
                panel.scrollTo({
                  top:
                    panel.querySelectorAll<HTMLElement>("[data-step]")[i]
                      .offsetTop - 16,
                });
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div
          className="st-scroll"
          ref={scroller}
          onScroll={(event) => {
            const panel = event.currentTarget;
            const groups = panel.querySelectorAll<HTMLElement>("[data-step]");
            let index = 0;
            groups.forEach((group, i) => {
              if (group.offsetTop <= panel.scrollTop + 20) index = i;
            });
            setActive(index);
          }}
        >
          <div className="st-presets">
            <div className="st-actions">
              <h2>Cấu hình mẫu</h2>{" "}
              <div className="st-tools">
                <button
                  onClick={() =>
                    change({
                      layout: pick(bases),
                      material: pick(materials),
                      caseColor: pick(cases),
                      keycapColor: pick(palettes),
                      switch: pick(switches),
                      control: pick(controls),
                      rest: pick(rests),
                      display: pick(displays),
                      profile: pick(profiles),
                    })
                  }
                >
                  Ngẫu nhiên
                </button>
                <button
                  onClick={() => {
                    setParams({}, { replace: true });
                    setVolume(60);
                    setMuted(false);
                    setExploded(false);
                  }}
                >
                  Đặt lại
                </button>
              </div>
            </div>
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
          </div>{" "}
          <fieldset data-step="">
            <legend>
              Bố cục
              <span>
                {config.layout} · {layouts[config.layout].keys.length} phím
              </span>
            </legend>
            <div className="st-layouts">
              {names(bases).map((layout) => (
                <button
                  key={layout}
                  aria-pressed={config.layout === layout}
                  onClick={() => change({ layout })}
                >
                  <b>{layout}</b>
                  <span>{layouts[layout].keys.length} phím</span>
                  <small>{tips[layout]}</small>
                </button>
              ))}
            </div>
          </fieldset>
          {options(
            "material",
            "Chất liệu vỏ",
            materials,
            "Nhựa giảm 400.000₫ · Gỗ thêm 600.000₫",
          )}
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
          <fieldset data-step="">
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
            <CompareKeys config={config} />
          </fieldset>
          <fieldset data-step="">
            <legend>
              Switch<span>{switchLabel[config.switch]}</span>
            </legend>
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
          <fieldset data-step="">
            <legend>
              Điều khiển<span>{controls[config.control]}</span>
            </legend>
            <div className="st-grid st-controls">
              {names(controls).map((control) => (
                <button
                  key={control}
                  aria-pressed={control === config.control}
                  onClick={() => change({ control })}
                >
                  {controls[control]}
                  <small>
                    {control === "dial"
                      ? "Tiêu chuẩn"
                      : (control === "touch" ? "+" : "") +
                        money(controlPrice[control])}
                  </small>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="st-accessories">
            {options(
              "display",
              "Màn hình nhỏ",
              displays,
              "Thêm màn hình +500.000₫",
            )}
            {options("rest", "Kê tay", rests, "Gỗ +350.000₫ · Da +450.000₫")}
            {options(
              "profile",
              "Độ cao keycap",
              profiles,
              "Các độ cao có cùng giá.",
            )}
            <dl aria-label="Chi tiết giá">
              {breakdown(config).map(([label, price], i) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>
                    {i > 0 && price > 0 ? "+" : ""}
                    {money(price)}
                  </dd>
                </div>
              ))}
            </dl>
            {saved.length > 0 && (
              <div className="st-saved">
                <h3>Cấu hình đã lưu</h3>
                {saved.map((id) => {
                  const choice = choicesFromId(id)!;
                  return (
                    <div key={id}>
                      <button
                        onClick={() =>
                          setParams({ config: id }, { replace: true })
                        }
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
          </div>
        </div>
        <div className="st-summary">
          <div>
            <strong aria-live="polite">
              <span className="sr-only">Tổng cộng </span>
              {money(product.price)}
            </strong>
            <span>
              {config.layout} · {materials[config.material]} ·{" "}
              {config.caseColor} · {switchLabel[config.switch]}
            </span>
          </div>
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
            <span>{isSaved ? "Đã lưu cấu hình" : "Lưu cấu hình"}</span>
          </button>
          {storageError && (
            <p role="alert">Không thể cập nhật bộ nhớ trên thiết bị này.</p>
          )}
        </div>{" "}
      </section>
    </main>
  );
}

function CompareKeys({ config }: { config: ReturnType<typeof configure> }) {
  const [other, setOther] = useState<Choices["keycapColor"]>("Đen và trắng");
  const [split, setSplit] = useState(50);
  const alternatives = names(palettes).filter(
    (name) => name !== config.keycapColor,
  );
  const right = other === config.keycapColor ? alternatives[0] : other;
  function slide(event: React.PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    setSplit(
      Math.max(
        0,
        Math.min(
          100,
          Math.round(((event.clientX - box.left) * 100) / box.width),
        ),
      ),
    );
  }
  return (
    <div className="compare">
      <div className="compare-labels">
        <span>{config.keycapColor}</span>
        <select
          aria-label="Chọn bộ keycap để so sánh"
          value={right}
          onChange={(e) => setOther(e.target.value as Choices["keycapColor"])}
        >
          {alternatives.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      <div
        className="compare-track"
        role="slider"
        aria-label="So sánh hai bộ keycap"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={split}
        aria-valuetext={
          split +
          "% " +
          config.keycapColor +
          ", " +
          (100 - split) +
          "% " +
          right
        }
        tabIndex={0}
        onKeyDown={(e) => {
          const positions: Record<string, number> = {
            ArrowLeft: split - 1,
            ArrowDown: split - 1,
            ArrowRight: split + 1,
            ArrowUp: split + 1,
            Home: 0,
            End: 100,
          };
          if (!Object.hasOwn(positions, e.key)) return;
          e.preventDefault();
          setSplit(Math.max(0, Math.min(100, positions[e.key])));
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          if (e.pointerType !== "touch") slide(e);
        }}
        onPointerMove={(e) => {
          if (e.isPrimary && e.currentTarget.hasPointerCapture(e.pointerId))
            slide(e);
        }}
        onPointerUp={(e) => {
          if (e.isPrimary && e.currentTarget.hasPointerCapture(e.pointerId))
            slide(e);
        }}
      >
        <Keyboard product={config} />
        <div style={{ clipPath: "inset(0 0 0 " + split + "%)" }}>
          <Keyboard product={{ ...config, keycapColor: right }} />
        </div>
        <i style={{ left: split + "%" }}>
          <ChevronsLeftRight size={20} />
        </i>
      </div>
      <small>Kéo thanh chia để so sánh hai bộ keycap</small>
    </div>
  );
}
