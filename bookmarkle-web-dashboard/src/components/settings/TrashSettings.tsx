import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuthStore, useBookmarkStore } from "../../stores";
import { toast } from "react-hot-toast";
import { Trash2, RotateCcw, X, Clock } from "lucide-react";
import { BookmarkIcon } from "../bookmarks/items/BookmarkItem";
import { auth } from "../../firebase";
import { WorkspaceDialog } from "../common/WorkspaceDialog";

const AUTO_DELETE_DAYS = 30;

export const TrashSettings: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { user } = useAuthStore();
  const {
    trashBookmarks,
    trashLoading,
    subscribeToTrash,
    restoreBookmark,
    permanentlyDeleteBookmark,
    emptyTrash,
  } = useBookmarkStore();

  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [emptying, setEmptying] = useState(false);
  const [showEmptyConfirm, setShowEmptyConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.uid) return;
    const currentUser = auth.currentUser;
    if (!currentUser || currentUser.uid !== user.uid) return;
    return subscribeToTrash(user.uid);
  }, [user?.uid, subscribeToTrash]);

  const handleRestore = async (bookmarkId: string) => {
    setRestoringId(bookmarkId);
    try {
      await restoreBookmark(bookmarkId);
      toast.success(t("settings.restoreSuccess"));
      setShowRestoreConfirm(null);
    } catch {
      toast.error(t("settings.restoreError"));
    } finally {
      setRestoringId(null);
    }
  };

  const handlePermanentlyDelete = async (bookmarkId: string) => {
    setDeletingId(bookmarkId);
    try {
      await permanentlyDeleteBookmark(bookmarkId);
      toast.success(t("settings.permanentlyDeleteSuccess"));
      setShowDeleteConfirm(null);
    } catch {
      toast.error(t("settings.permanentlyDeleteError"));
    } finally {
      setDeletingId(null);
    }
  };

  const handleEmptyTrash = async () => {
    if (!user?.uid) return;
    setEmptying(true);
    try {
      await emptyTrash(user.uid);
      toast.success(t("settings.emptyTrashSuccess"));
      setShowEmptyConfirm(false);
    } catch {
      toast.error(t("settings.emptyTrashError"));
    } finally {
      setEmptying(false);
    }
  };

  const getDaysLeft = (deletedAt: Date | null | undefined) => {
    if (!deletedAt) return 0;
    const diffTime =
      deletedAt.getTime() + AUTO_DELETE_DAYS * 24 * 60 * 60 * 1000 - Date.now();
    return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  };

  const formatDate = (date: Date | null | undefined) => {
    if (!date) return "";
    return new Intl.DateTimeFormat(i18n.language, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  return (
    <div className="space-y-4">
      {trashLoading ? (
        <section className="surface p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Trash2 className="w-[18px] h-[18px] text-[var(--muted)]" strokeWidth={1.75} />
            <h2 className="text-base font-semibold text-[var(--ink)]">
              {t("settings.trashTitle")}
            </h2>
          </div>
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-5 w-5 border-2 border-[var(--rule)] border-t-[var(--accent)]" />
          </div>
        </section>
      ) : (
        <section className="surface p-4 sm:p-5">
          {/* 헤더 */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-[1_1_15rem]">
              <div className="flex items-center gap-2">
                <Trash2 className="w-[18px] h-[18px] text-[var(--muted)]" strokeWidth={1.75} />
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  {t("settings.trashTitle")}
                </h2>
              </div>
              <p className="text-sm text-[var(--muted)] mt-1">
                {t("settings.trashDescription")}
              </p>
            </div>
            {trashBookmarks.length > 0 && (
              <button
                type="button"
                onClick={() => setShowEmptyConfirm(true)}
                className="tool-button text-[var(--danger)]"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                {t("settings.emptyTrash")}
              </button>
            )}
          </div>

          {trashBookmarks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Trash2 className="w-5 h-5 text-[var(--muted)] mb-2" strokeWidth={1.75} />
              <p className="text-sm font-medium text-[var(--ink)]">
                {t("settings.trashEmpty")}
              </p>
              <p className="text-[13px] text-[var(--muted)] mt-1">
                {t("settings.trashEmptyDescription")}
              </p>
            </div>
          ) : (
              <ul className="mt-3 divide-y divide-[var(--rule)]">
                {trashBookmarks.map((bookmark) => {
                  const daysLeft = getDaysLeft(bookmark.deletedAt);
                  const expiring = daysLeft > 0 && daysLeft <= 3;
                  return (
                    <li
                      key={bookmark.id}
                      className="flex items-start gap-2 py-4 sm:gap-3"
                    >
                      <BookmarkIcon bookmark={bookmark} faviconLoading={false} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[var(--ink)] truncate">
                          {bookmark.title}
                        </p>
                        <p className="text-[13px] text-[var(--muted)] truncate mt-0.5">
                          {bookmark.url}
                        </p>
                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                          <span className="hidden items-center gap-1 text-xs text-[var(--muted)] sm:flex">
                            <Clock className="w-3 h-3" strokeWidth={1.75} />
                            {formatDate(bookmark.deletedAt)}
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              expiring ? "text-[var(--danger)]" : "text-[var(--muted)]"
                            }`}
                          >
                            {daysLeft > 0
                              ? t("settings.daysUntilPermanentDelete", { days: daysLeft })
                              : t("settings.autoDeleteSoon")}
                          </span>
                        </div>
                      </div>

                      {/* 액션 버튼 */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowRestoreConfirm(bookmark.id)}
                          disabled={restoringId === bookmark.id}
                          className="icon-button"
                          aria-label={t("settings.restore")}
                          title={t("settings.restore")}
                        >
                          <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowDeleteConfirm(bookmark.id)}
                          disabled={deletingId === bookmark.id}
                          className="icon-button !text-[var(--danger)]"
                          aria-label={t("settings.permanentlyDelete")}
                          title={t("settings.permanentlyDelete")}
                        >
                          <X className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
          )}
        </section>
      )}

      {/* 복원 확인 다이얼로그 */}
      {showRestoreConfirm && (
        <WorkspaceDialog
          title={t("settings.restoreBookmark")}
          onClose={() => setShowRestoreConfirm(null)}
          busy={restoringId === showRestoreConfirm}
          compact
        >
          <p className="text-sm text-[var(--muted)]">
            {t("settings.restoreBookmarkConfirm")}
          </p>
          <div className="flex gap-2 mt-5">
            <button
              type="button"
              onClick={() => setShowRestoreConfirm(null)}
              disabled={restoringId === showRestoreConfirm}
              className="tool-button flex-1"
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              onClick={() => handleRestore(showRestoreConfirm)}
              disabled={restoringId === showRestoreConfirm}
              className="primary-button flex-1"
            >
              {restoringId === showRestoreConfirm
                ? t("common.processing")
                : t("settings.restore")}
            </button>
          </div>
        </WorkspaceDialog>
      )}

      {/* 완전 삭제 확인 다이얼로그 */}
      {showDeleteConfirm && (
        <WorkspaceDialog
          title={t("settings.permanentlyDeleteBookmark")}
          onClose={() => setShowDeleteConfirm(null)}
          busy={deletingId === showDeleteConfirm}
          compact
        >
          <p className="text-sm text-[var(--muted)]">
            {t("settings.permanentlyDeleteBookmarkConfirm")}
          </p>
          <div className="flex gap-2 mt-5">
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(null)}
              disabled={deletingId === showDeleteConfirm}
              className="tool-button flex-1"
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              onClick={() => handlePermanentlyDelete(showDeleteConfirm)}
              disabled={deletingId === showDeleteConfirm}
              className="danger-button flex-1"
            >
              {deletingId === showDeleteConfirm
                ? t("common.processing")
                : t("settings.permanentlyDelete")}
            </button>
          </div>
        </WorkspaceDialog>
      )}

      {/* 휴지통 비우기 확인 다이얼로그 */}
      {showEmptyConfirm && (
        <WorkspaceDialog
          title={t("settings.emptyTrash")}
          onClose={() => setShowEmptyConfirm(false)}
          busy={emptying}
          compact
        >
          <p className="text-sm text-[var(--muted)]">
            {t("settings.emptyTrashConfirm")}
          </p>
          <div className="flex gap-2 mt-5">
            <button
              type="button"
              onClick={() => setShowEmptyConfirm(false)}
              disabled={emptying}
              className="tool-button flex-1"
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              onClick={handleEmptyTrash}
              disabled={emptying}
              className="danger-button flex-1"
            >
              {emptying ? t("common.processing") : t("settings.emptyTrash")}
            </button>
          </div>
        </WorkspaceDialog>
      )}
    </div>
  );
};
