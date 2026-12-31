export const BookmarkListItemSkeleton = () => (
  <div aria-hidden="true" className="flex items-center gap-3 px-5 py-3 sm:pl-14">
    <div className="size-9 rounded-xl bg-[var(--subtle)]" />
    <div className="min-w-0 flex-1 space-y-2">
      <div className="h-4 w-2/3 rounded bg-[var(--rule)]" />
      <div className="h-3 w-2/5 rounded bg-[var(--subtle)]" />
    </div>
    <div className="hidden h-3 w-1/4 rounded bg-[var(--subtle)] sm:block" />
  </div>
);
