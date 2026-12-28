import { Component, type ReactNode } from "react";
import type { StudioConfig } from "../../lib/studio";
import { Keyboard } from "./Keyboard";

let supported: boolean | undefined;
export function hasWebGL() {
  if (supported === undefined) {
    try {
      const context = document.createElement("canvas").getContext("webgl2");
      supported = Boolean(context);
      context?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      supported = false;
    }
  }
  return supported;
}

export default class Fallback extends Component<{
  children?: ReactNode;
  config?: StudioConfig;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed && this.props.children && hasWebGL())
      return this.props.children;
    const product = this.props.config ?? {
      layout: "75%" as const,
      color: "#c6bca9",
      keycapColor: "Kem và cam",
    };
    return (
      <div
        style={{
          position: "absolute",
          inset: "5% 9%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: 20,
          cursor: "default",
        }}
      >
        <Keyboard product={product} />
        <span style={{ fontSize: 14, fontWeight: 600 }}>
          Hình minh họa 2D · Layout {product.layout}
        </span>
      </div>
    );
  }
}
