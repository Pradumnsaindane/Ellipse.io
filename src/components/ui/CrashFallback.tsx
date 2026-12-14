export function CrashFallback() {
  return (
    <div className="grid min-h-screen place-items-center bg-white px-6 text-center">
      <div className="max-w-md space-y-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-subtle">Ellipse</p>
        <h1 className="text-2xl font-semibold text-ink">Something went wrong</h1>
        <p className="text-sm leading-relaxed text-muted">
          The error was reported. Reload the page to keep going.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          Reload
        </button>
      </div>
    </div>
  )
}
