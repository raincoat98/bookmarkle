export const BookmarkListItemSkeleton = () => (
  <div
    aria-hidden="true"
    className="flex min-w-0 items-center gap-1 rounded-[10px] px-1 py-2.5 motion-safe:animate-pulse sm:gap-3 sm:px-2"
  >
    <div className="flex min-h-[var(--control-size-compact)] min-w-0 flex-1 items-center gap-2 pl-1 sm:gap-3">
      <div className="size-9 shrink-0 rounded-[10px] border border-[var(--rule)] bg-[var(--subtle)]" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="h-4 w-3/5 rounded bg-[var(--rule)]" />
        <div className="h-3 w-2/5 rounded bg-[var(--subtle)]" />
      </div>
    </div>
    <div className="hidden w-1/3 min-w-0 max-w-sm space-y-1.5 sm:block">
      <div className="flex items-center justify-between gap-3">
        <div className="h-3 w-1/2 rounded bg-[var(--subtle)]" />
        <div className="h-3 w-14 rounded bg-[var(--subtle)]" />
      </div>
      <div className="h-3 w-1/3 rounded bg-[var(--subtle)]" />
    </div>
    <div className="flex shrink-0 items-center gap-1">
      <div className="size-8 rounded-lg bg-[var(--subtle)]" />
      <div className="size-8 rounded-lg bg-[var(--subtle)]" />
    </div>
  </div>
);
