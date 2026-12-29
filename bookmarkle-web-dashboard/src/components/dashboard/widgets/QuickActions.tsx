import { FolderPlus, Plus, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

interface QuickActionsProps {
  onAddBookmark: () => void;
  onAddCollection: () => void;
  loading?: boolean;
}

export function QuickActions({ onAddBookmark, onAddCollection, loading }: QuickActionsProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="flex flex-wrap gap-2 sm:gap-3">
      <form
        role="search"
        className="flex min-w-0 flex-[1_1_280px] items-center rounded-[10px] border border-[var(--rule)] bg-[var(--panel)] focus-within:ring-2 focus-within:ring-[var(--accent)]"
        onSubmit={(event) => {
          event.preventDefault();
          const searchTerm = String(new FormData(event.currentTarget).get("query")).trim();
          navigate("/bookmarks", { state: { collection: "all", searchTerm } });
        }}
      >
        <button type="submit" className="icon-button ml-1" aria-label={t("common.search")}><Search size={18} /></button>
        <input
          type="search" name="query" aria-label={t("dashboard.searchAll")} placeholder={t("dashboard.searchAll")}
          className="h-10 min-w-0 flex-1 bg-transparent px-1 pr-3 text-sm outline-none placeholder:text-[var(--muted)]"
        />
      </form>
      <div className="flex gap-2 max-sm:w-full">
        <button className="tool-button min-h-10 max-sm:flex-1 max-sm:px-2" onClick={onAddCollection} disabled={loading} aria-label={t("dashboard.addCollection")}>
          <FolderPlus size={17} />
          <span className="hidden min-[400px]:inline">{t("dashboard.addCollection")}</span>
        </button>
        <button className="primary-button min-h-10 max-sm:flex-[3] max-sm:px-2" onClick={onAddBookmark}>
          <Plus size={18} />{t("dashboard.addBookmark")}
        </button>
      </div>
    </div>
  );
}
