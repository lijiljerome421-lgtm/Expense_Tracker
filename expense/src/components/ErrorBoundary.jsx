import React, { Component } from 'react'
import { Button } from '@/components/ui/button'

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Something went wrong. Please try again.',
    }
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught error:', error, info)
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-md mx-auto my-8 bg-zinc-950 border border-red-900/80 rounded-lg p-6 text-white flex flex-col gap-3">
          <p className="text-red-400 font-semibold text-base">
            Something went wrong. Please try again.
          </p>
          <p className="text-xs text-neutral-400">{this.state.errorMessage}</p>
          <Button
            type="button"
            size="sm"
            onClick={this.handleReset}
            className="w-fit bg-white hover:bg-neutral-200 text-neutral-950 font-bold"
          >
            Try Again
          </Button>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
