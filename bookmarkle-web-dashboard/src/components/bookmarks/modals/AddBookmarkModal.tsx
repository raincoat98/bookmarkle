import { BookmarkForm } from "./BookmarkForm";
import type { Bookmark, BookmarkFormData, Collection } from "../../../types";

interface AddBookmarkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (bookmark: BookmarkFormData, allowDuplicate: boolean) => Promise<Bookmark | void>;
  collections: Collection[];
  initialCollection?: string;
  initialUrl?: string;
}

export function AddBookmarkModal({ isOpen, onClose, onAdd, collections, initialCollection, initialUrl }: AddBookmarkModalProps) {
  if (!isOpen) return null;
  return (
    <BookmarkForm
      collections={collections}
      initialCollection={initialCollection}
      initialUrl={initialUrl}
      onClose={onClose}
      onSubmit={onAdd}
    />
  );
}
