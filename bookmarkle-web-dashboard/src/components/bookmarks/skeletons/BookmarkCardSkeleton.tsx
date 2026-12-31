export const BookmarkCardSkeleton = () => (
  <div aria-hidden="true" className="surface space-y-4 p-4">
    <div className="flex items-center gap-3">
      <div className="size-9 rounded-xl bg-[var(--subtle)]" />
      <div className="h-3 w-1/3 rounded bg-[var(--subtle)]" />
    </div>
    <div className="h-4 w-4/5 rounded bg-[var(--rule)]" />
    <div className="h-3 w-2/3 rounded bg-[var(--subtle)]" />
    <div className="border-t border-[var(--rule)] pt-3">
      <div className="h-3 w-1/3 rounded bg-[var(--subtle)]" />
    </div>
  </div>
);
