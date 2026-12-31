import { useNavigate } from "react-router-dom";
import { BookmarksTopBar } from "../../bookmarks/headers/BookmarksTopBar";

interface QuickActionsProps {
  onAddBookmark: () => void;
  onAddCollection: () => void;
  loading?: boolean;
}

export function QuickActions(props: QuickActionsProps) {
  const navigate = useNavigate();
  return <BookmarksTopBar {...props} onSearch={(searchTerm) => navigate("/bookmarks", { state: { collection: "all", searchTerm } })} />;
}
