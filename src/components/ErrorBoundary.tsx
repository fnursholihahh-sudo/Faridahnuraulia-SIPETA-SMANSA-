import { Component, type ErrorInfo, type ReactNode } from 'react';
import { formatUserFriendlyFirestoreError } from '../lib/firebase.ts';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: formatUserFriendlyFirestoreError(error),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-galaxy flex items-center justify-center p-6 text-[#F5F8FF]">
          <div className="max-w-md w-full rounded-2xl glass-card p-6 text-center space-y-4">
            <h1 className="text-lg font-extrabold text-[#F5F8FF]">Terjadi Kendala Koneksi Data</h1>
            <p className="text-sm text-[#B6CCF0]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-bold btn-electric rounded-xl"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
