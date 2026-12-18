import { Component, type ReactNode, type ErrorInfo } from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Une erreur inattendue est survenue.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E5E7EB] rounded-xl p-8 flex flex-col gap-4 text-center">
            <h1 className="font-headline text-[28px] leading-[36px] font-semibold text-[#111827]">
              Une erreur est survenue
            </h1>
            <p className="font-body text-[15px] leading-6 text-[#4B5563]">
              L'affichage de cette section a été interrompu. Rechargez la page
              pour continuer.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 bg-[#0B1F3A] text-white px-5 py-2.5 rounded font-label text-[14px] font-semibold hover:bg-[#143159] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Recharger la page</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
