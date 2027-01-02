import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erro inesperado na aplicação:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-dvh items-center justify-center bg-[#030E1A] p-6 text-slate-100">
          <div className="w-full max-w-sm rounded-3xl border border-sky-300/20 bg-[#081F36] p-6 text-center shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
            <h1 className="text-lg font-bold text-white">Maré Maragogi</h1>
            <p className="mt-2 text-sm text-sky-200/75">
              Algo deu errado ao carregar o aplicativo.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-full border border-cyan-300/40 bg-cyan-400/20 px-5 py-2 text-sm font-semibold text-cyan-100 transition active:scale-95"
            >
              Recarregar
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
