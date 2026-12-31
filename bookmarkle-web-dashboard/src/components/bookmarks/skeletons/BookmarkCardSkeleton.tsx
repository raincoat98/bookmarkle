export const BookmarkCardSkeleton = () => (
  <div
    aria-hidden="true"
    className="surface flex min-w-0 flex-col gap-3 px-4 pb-3 pt-4 motion-safe:animate-pulse"
  >
    <div className="-mr-2 flex items-start gap-2">
      <div className="flex min-h-[var(--control-size-compact)] min-w-0 flex-1 items-start gap-3">
        <div className="size-9 shrink-0 rounded-[10px] border border-[var(--rule)] bg-[var(--subtle)]" />
        <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
          <div className="h-4 w-4/5 rounded bg-[var(--rule)]" />
          <div className="h-3 w-1/2 rounded bg-[var(--subtle)]" />
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1 pr-1 pt-0.5">
        <div className="size-8 rounded-lg bg-[var(--subtle)]" />
        <div className="size-8 rounded-lg bg-[var(--subtle)]" />
      </div>
    </div>
    <div className="space-y-1.5">
      <div className="h-3 w-full rounded bg-[var(--subtle)]" />
      <div className="h-3 w-2/3 rounded bg-[var(--subtle)]" />
    </div>
    <div className="mt-auto space-y-2">
      <div className="flex items-center gap-2">
        <div className="h-3 w-12 rounded bg-[var(--subtle)]" />
        <div className="h-3 w-14 rounded bg-[var(--subtle)]" />
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-[var(--rule)] pt-2">
        <div className="h-3 w-1/3 rounded bg-[var(--subtle)]" />
        <div className="h-3 w-16 rounded bg-[var(--subtle)]" />
      </div>
    </div>
  </div>
);
