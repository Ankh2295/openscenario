import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('OpenScenario could not render.', error, info.componentStack);
  }
  render() {
    return this.state.failed ? (
      <main className="error-screen">
        <h1>A little interruption in the story.</h1>
        <p>Your existing save has not been removed. Reload to try again.</p>
        <button className="button primary" onClick={() => location.reload()}>
          Reload the café
        </button>
      </main>
    ) : (
      this.props.children
    );
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
