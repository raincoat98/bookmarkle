import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { LogOut, Pencil, Check, Shield, UserRound } from "lucide-react";
import type { User } from "firebase/auth";
import { isAdminUser } from "../../firebase";
import { PrivacySettings } from "./PrivacySettings";

interface AccountSettingsProps {
  user: User | null;
  onLogout: () => Promise<void>;
  onDeleteAccount: () => void;
  onUpdateProfile: (displayName: string) => Promise<void>;
  deletionStatus: {
    isScheduled: boolean;
    deletionDate: Date | null;
  } | null;
  onCancelDeletion: () => Promise<void>;
}

export const AccountSettings: React.FC<AccountSettingsProps> = ({
  user,
  onLogout,
  onDeleteAccount,
  onUpdateProfile,
  deletionStatus,
  onCancelDeletion,
}) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(user?.displayName || "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    if (user) isAdminUser(user).then((allowed) => { if (current) setIsAdmin(allowed); });
    return () => { current = false; };
  }, [user]);

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await onLogout();
      navigate("/", { replace: true });
    } catch {
      setIsLoggingOut(false);
    }
  };

  const handleSaveName = async () => {
    const trimmed = editName.trim();
    if (!trimmed || trimmed === user?.displayName) {
      setIsEditing(false);
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await onUpdateProfile(trimmed);
      setIsEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("settings.settingsSaveError"));
    } finally {
      setIsSaving(false);
    }
  };


  const dateLocale = i18n.language === "ko" ? "ko-KR" : i18n.language === "ja" ? "ja-JP" : "en-US";

  return (
    <div className="space-y-4">
      <section className="surface p-4 sm:p-5">
        <h2 className="settings-heading"><UserRound size={18} />{t("settings.accountInfo")}</h2>
        <div className="flex items-center gap-3 py-5">
          {user?.photoURL ? (
            <img src={user.photoURL} alt="" className="size-11 shrink-0 rounded-full" referrerPolicy="no-referrer" />
          ) : (
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--selected)] text-lg font-semibold text-[var(--accent)]">
              {(user?.displayName || user?.email || "U")[0].toUpperCase()}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user?.displayName || t("settings.user")}</p>
            <p className="mt-0.5 truncate text-[13px] text-[var(--muted)]" title={user?.email ?? undefined}>{user?.email}</p>
          </div>
          {!isEditing && (
            <button onClick={() => { setEditName(user?.displayName ?? ""); setIsEditing(true); }} className="tool-button">
              <Pencil size={15} />{t("common.edit")}
            </button>
          )}
        </div>
        {isEditing && (
          <form className="space-y-3 pb-4" onSubmit={(event) => { event.preventDefault(); void handleSaveName(); }}>
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              aria-label={t("auth.name")}
              disabled={isSaving}
              className="workspace-input"
              autoFocus
            />
            {error && <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" disabled={isSaving} onClick={() => { setIsEditing(false); setError(null); }} className="tool-button">
                {t("common.cancel")}
              </button>
              <button type="submit" disabled={isSaving || !editName.trim()} className="primary-button">
                <span className="grid">
                  <span className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-2 ${isSaving ? "invisible" : ""}`}>
                    <Check size={15} />{t("common.save")}
                  </span>
                  <span className={`col-start-1 row-start-1 ${isSaving ? "" : "invisible"}`}>{t("common.processing")}</span>
                </span>
              </button>
            </div>
          </form>
        )}
        <div className="flex flex-wrap items-center gap-3 border-t border-[var(--rule)] pt-4">
          {isAdmin && (
            <button onClick={() => navigate("/admin")} className="tool-button"><Shield size={16} />{t("admin.title")}</button>
          )}
          <button onClick={handleLogout} disabled={isLoggingOut} className="tool-button">
            <LogOut size={16} />
            <span className="grid">
              <span className={`col-start-1 row-start-1 ${isLoggingOut ? "invisible" : ""}`}>{t("auth.logout")}</span>
              <span className={`col-start-1 row-start-1 ${isLoggingOut ? "" : "invisible"}`}>{t("auth.loggingOut")}</span>
            </span>
          </button>
          {deletionStatus?.isScheduled && deletionStatus.deletionDate ? (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm text-[var(--muted)]">
                {t("settings.accountDeletionScheduledDescription", {
                  date: deletionStatus.deletionDate.toLocaleDateString(dateLocale, { year: "numeric", month: "long", day: "numeric" }),
                })}
              </p>
              <button onClick={onCancelDeletion} className="tool-button max-w-full whitespace-normal">{t("settings.cancelDeletion")}</button>
            </div>
          ) : (
            <button onClick={onDeleteAccount} className="control-target ml-auto min-h-[var(--control-size)] px-1 text-sm text-[var(--muted)] hover:text-[var(--danger)]">
              {t("settings.deleteAccount")}
            </button>
          )}
        </div>
      </section>
      <PrivacySettings />
    </div>
  );
};
