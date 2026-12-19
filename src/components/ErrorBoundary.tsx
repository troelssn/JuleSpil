import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode; onRecover: () => void };
type State = { error: Error | null };

/**
 * If a screen crashes, show a friendly message instead of a blank page.
 * Teams, games and results stay saved; "Tilbage" just goes back to the game list.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("JuleSpil crashed:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <section className="panel" role="alert">
        <h2>Ups – noget gik galt 🎅</h2>
        <p>
          Bare rolig: holdene, spillene og stillingen er gemt. Tryk på knappen
          for at komme tilbage.
        </p>
        <button
          className="btn btn-red wide"
          onClick={() => {
            this.setState({ error: null });
            this.props.onRecover();
          }}
        >
          Tilbage til spillene
        </button>
        <p className="hint small">Fejl: {this.state.error.message}</p>
      </section>
    );
  }
}
