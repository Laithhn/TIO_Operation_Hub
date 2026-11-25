import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button, Typography } from '@/shared/ui'
import { reportError } from '@/shared/lib'
import i18n from '@/shared/i18n'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportError(error, { componentStack: info.componentStack })
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
          <Typography variant="headline">
            {i18n.t('common.somethingWentWrong', 'Something went wrong.')}
          </Typography>
          <Typography variant="hint">{this.state.error.message}</Typography>
          <Button onClick={() => window.location.reload()}>
            {i18n.t('common.reload', 'Reload')}
          </Button>
        </div>
      )
    }

    return this.props.children
  }
}
