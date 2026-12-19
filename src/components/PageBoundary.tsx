import { Component, type ReactNode } from 'react'

/**
 * Catches a page that fails to render, most often because its code could not download (a flaky connection, or a tab
 * left open across a deploy, whose old file names are gone). The navigation and citations stay; Retry reloads.
 */
export class PageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="inline-panel" role="alert">
        <p>This page could not load. Check the connection and try again.</p>
        <button type="button" className="btn" onClick={() => location.reload()}>Retry</button>
      </div>
    )
  }
}
