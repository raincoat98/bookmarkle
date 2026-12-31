import { BookmarkForm } from "./BookmarkForm";
import type { Bookmark, BookmarkFormData, Collection } from "../../../types";

interface EditBookmarkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (id: string, bookmarkData: BookmarkFormData, allowDuplicate: boolean) => Promise<Bookmark | void>;
  bookmark: Bookmark | null;
  collections: Collection[];
}

export function EditBookmarkModal({ isOpen, onClose, onUpdate, bookmark, collections }: EditBookmarkModalProps) {
  if (!isOpen || !bookmark) return null;
  return (
    <BookmarkForm
      key={bookmark.id}
      bookmark={bookmark}
      collections={collections}
      onClose={onClose}
      onSubmit={(data, allowDuplicate) => onUpdate(bookmark.id, data, allowDuplicate)}
    />
  );
}
