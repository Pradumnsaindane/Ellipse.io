import { Component, type ErrorInfo, type ReactNode } from 'react'
import { captureException } from '@/lib/monitoring'
import { CrashFallback } from './CrashFallback'

interface CrashBoundaryState {
  crashed: boolean
}

export class CrashBoundary extends Component<{ children: ReactNode }, CrashBoundaryState> {
  state: CrashBoundaryState = { crashed: false }

  static getDerivedStateFromError(): CrashBoundaryState {
    return { crashed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    captureException(error, { componentStack: info.componentStack })
  }

  render() {
    return this.state.crashed ? <CrashFallback /> : this.props.children
  }
}
