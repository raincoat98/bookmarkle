export const MobileIconSkeleton = () => (
  <div
    aria-hidden="true"
    className="surface flex flex-col gap-2 px-1.5 py-2.5 motion-safe:animate-pulse min-[360px]:px-2.5"
  >
    <div className="flex items-center justify-between gap-1">
      <div className="size-9 shrink-0 rounded-[10px] border border-[var(--rule)] bg-[var(--subtle)]" />
      <div className="flex shrink-0 items-center gap-1">
        <div className="size-7 rounded-lg bg-[var(--subtle)]" />
        <div className="size-7 rounded-lg bg-[var(--subtle)]" />
      </div>
    </div>
    <div className="min-h-[var(--control-size-compact)] space-y-1.5 pt-0.5">
      <div className="h-3.5 w-4/5 rounded bg-[var(--rule)]" />
      <div className="h-3 w-3/5 rounded bg-[var(--subtle)]" />
    </div>
  </div>
);
