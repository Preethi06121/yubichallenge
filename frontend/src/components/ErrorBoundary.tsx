import { Component, type ReactNode } from "react";
import { ServerErrorView } from "@/pages/ErrorPages";

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.error(e); }
  render() { return this.state.failed ? <ServerErrorView /> : this.props.children; }
}
