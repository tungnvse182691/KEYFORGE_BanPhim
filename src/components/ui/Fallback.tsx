import { Component, type ReactNode } from "react";
export default class Fallback extends Component<{ children?: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return !this.state.failed && this.props.children ? (
      this.props.children
    ) : (
      <div className="still">
        <div>
          {Array.from({ length: 75 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
        KEYFORGE · Layout 75%
      </div>
    );
  }
}
