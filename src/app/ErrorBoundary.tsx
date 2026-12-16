import { Component, type ErrorInfo, type ReactNode } from "react";
import { saveNow } from "../services/notesDb";

type Props = { children: ReactNode };
type State = { failed: boolean };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Unhandled UI error:", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <main className="welcome" role="alert">
        <h1>Something went wrong</h1>
        <p>Nexonith Editor could not display this screen.</p>
        <button type="button" onClick={() => void saveNow().then(() => window.location.reload())}>
          Reload
        </button>
      </main>
    );
  }
}
