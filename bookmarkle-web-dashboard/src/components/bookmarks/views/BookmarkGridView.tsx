import type { ReactNode } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import type { Bookmark } from "../../../types";
import type { SectionOptions } from "./BookmarkSection";

export interface BookmarkDragActions {
  onReorder: (bookmarks: Bookmark[]) => Promise<void>;
  onMoveBookmark: (bookmarkId: string, collectionId: string | null, bookmarks: Bookmark[]) => Promise<void>;
}

interface BookmarkGridViewProps extends BookmarkDragActions {
  bookmarks: Bookmark[];
  canReorder: boolean;
  grouped: boolean;
  layout: SectionOptions["layout"];
  children: ReactNode;
}

export const BookmarkGridView = ({
  bookmarks,
  canReorder,
  grouped,
  layout,
  children,
  onReorder,
  onMoveBookmark,
}: BookmarkGridViewProps) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    if (!canReorder || !over || active.id === over.id) return;
    const from = bookmarks.findIndex((item) => item.id === active.id);
    const to = bookmarks.findIndex((item) => item.id === over.id);
    if (from < 0 || to < 0) return;

    const source = bookmarks[from];
    const target = bookmarks[to];
    const moved = arrayMove(bookmarks, from, to);
    // Group sections are concatenated for hit testing, not for persistence.
    const reordered = grouped
      ? moved.filter((item) => item.id === source.id || item.collection === target.collection)
      : moved;
    if (grouped && source.collection !== target.collection) {
      await onMoveBookmark(source.id, target.collection, reordered);
    } else {
      await onReorder(reordered);
    }
  };

  if (!canReorder) return children;

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext
        items={bookmarks}
        strategy={layout === "list" ? verticalListSortingStrategy : rectSortingStrategy}
      >
        {children}
      </SortableContext>
    </DndContext>
  );
};
