import {Component, type ErrorInfo, type ReactNode, StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if (import.meta.env.DEV && typeof window !== 'undefined') {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        registrations.forEach((registration) => {
          void registration.unregister();
        });
      })
      .catch(() => {});
  }
  if ('caches' in window) {
    window.caches
      .keys()
      .then((keys) => {
        keys.forEach((key) => {
          void window.caches.delete(key);
        });
      })
      .catch(() => {});
  }
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{children: ReactNode}, ErrorBoundaryState> {
  state: ErrorBoundaryState = {hasError: false};

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App render error:', error, info);
  }

  private handleResetAndReload = () => {
    try {
      localStorage.removeItem('poupee_fitness_db_v5');
      localStorage.removeItem('poupee_fitness_db_v4');
    } catch {
      // Ignore storage access errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#f6eef4] px-6 text-center text-[#7E5C4E]">
          <h1 className="text-[18px] font-semibold">页面加载出现异常</h1>
          <p className="mt-2 max-w-[320px] text-[13px] text-[#6d5d67]">
            可能是本地缓存数据版本不一致，点击下方按钮恢复默认数据并重新打开。
          </p>
          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg border border-[#d6c2cc] bg-white px-4 py-2 text-[13px] font-medium text-[#7E5C4E]"
            >
              重新加载
            </button>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="rounded-lg bg-[#e93d82] px-4 py-2 text-[13px] font-medium text-white"
            >
              重置缓存并加载
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
);
