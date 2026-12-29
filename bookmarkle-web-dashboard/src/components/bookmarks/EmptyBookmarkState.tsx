import React from "react";
import { useTranslation } from "react-i18next";

interface EmptyBookmarkStateProps {
  searchTerm?: string;
}

export const EmptyBookmarkState: React.FC<EmptyBookmarkStateProps> = ({
  searchTerm,
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center py-16 px-6">
      <img src="/icons/icon.svg" alt="" width="64" height="64" className="mb-6" />
      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">
        {t("bookmarks.noBookmarksFound")}
      </h3>
      <p className="text-slate-500 dark:text-slate-400 text-center max-w-md">
        {searchTerm
          ? t("bookmarks.noSearchResults")
          : t("bookmarks.addFirstBookmark")}
      </p>
    </div>
  );
};
