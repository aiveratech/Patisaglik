import React, { ReactNode } from 'react';
import { PawPrint } from 'lucide-react';
import { logError } from '../lib/errorLogger';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public state: State;

  constructor(props: Props) {
    super(props);
    // eslint-disable-next-line
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    logError(error, { 
      type: 'react_error_boundary', 
      componentStack: errorInfo.componentStack 
    }).catch(console.error);
  }

  render() {
    // eslint-disable-next-line
    if (this.state.hasError) {
      // eslint-disable-next-line
      if (this.props.fallback) {
        // eslint-disable-next-line
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
          <div className="bg-white p-10 md:p-12 rounded-[40px] shadow-2xl max-w-md w-full text-center border border-slate-100 flex flex-col items-center">
            <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mb-6 shadow-xl shadow-rose-100">
              <PawPrint className="w-8 h-8 text-rose-500" />
            </div>
            
            <h2 className="text-2xl font-black text-slate-900 mb-3 tracking-tight">Bir şeyler ters gitti</h2>
            <p className="text-slate-500 font-medium leading-relaxed mb-8">
              PatiSağlık sistemlerinde beklenmeyen bir hata oluştu. Lütfen sayfayı yenileyiniz veya ana sayfaya dönünüz.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-3 w-full">
              <button 
                onClick={() => window.location.reload()}
                className="flex-1 py-4 bg-slate-900 text-white rounded-2xl font-bold transition-all hover:bg-slate-800 shadow-lg"
              >
                Sayfayı Yenile
              </button>
              <button 
                onClick={() => window.location.href = '/'}
                className="flex-1 py-4 border-2 border-slate-200 text-slate-700 rounded-2xl font-bold transition-all hover:bg-slate-50"
              >
                Ana Sayfaya Dön
              </button>
            </div>
          </div>
        </div>
      );
    }

    // eslint-disable-next-line
    return this.props.children;
  }
}
