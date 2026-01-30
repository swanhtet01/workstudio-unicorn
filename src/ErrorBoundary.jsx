import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    if (typeof console !== 'undefined') {
      console.error('App error:', error, errorInfo);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white font-sans p-6">
          <div className="max-w-md w-full bg-white/10 border border-white/10 rounded-2xl p-6">
            <h1 className="text-2xl font-bold mb-2">Something went wrong</h1>
            <p className="text-sm text-white/70 mb-4">The app hit an unexpected error. Refresh the page to try again.</p>
            <pre className="text-xs bg-black/30 p-3 rounded-lg overflow-auto">{String(this.state.error?.message || 'Unknown error')}</pre>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
