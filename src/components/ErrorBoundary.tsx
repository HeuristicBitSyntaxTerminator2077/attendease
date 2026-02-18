import { Component, type ReactNode, type ErrorInfo } from 'react'
import { Frown } from 'lucide-react'

interface ErrorBoundaryProps { children: ReactNode; fallback?: ReactNode }
interface ErrorBoundaryState { hasError: boolean }

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) { super(props); this.state = { hasError: false } }
  static getDerivedStateFromError(_: Error): ErrorBoundaryState { return { hasError: true } }
  componentDidCatch(error: Error, _errorInfo: ErrorInfo) { console.error('Error caught by boundary:', error) }
  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center p-8">
            <Frown className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Something went wrong</h1>
            <p className="text-gray-600 mb-6">An unexpected error occurred. Please try refreshing the page.</p>
            <button onClick={() => window.location.reload()} className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors">Refresh Page</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
