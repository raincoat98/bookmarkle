import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, Pin } from "lucide-react";
import type { Collection, CollectionFormData } from "../../types";
import { renderCollectionIcon } from "../../utils/iconRenderer";
import { IconPicker } from "./IconPicker";
import { SettingsSwitch } from "../settings/SettingsSwitch";

interface CollectionFormProps {
  value: CollectionFormData;
  onChange: (next: CollectionFormData) => void;
  loading: boolean;
  error?: string | null;
  showParentSelect: boolean;
  availableParents: Collection[];
  submitLabel: string;
  onSubmit: () => void;
  onCancel: () => void;
  autoFocusName?: boolean;
}

const fieldLabel = "mb-1 block text-xs font-medium text-[var(--muted)]";
const gridHint = "min-h-[1lh] text-xs text-[var(--muted)]";

export function CollectionForm({
  value,
  onChange,
  loading,
  error,
  showParentSelect,
  availableParents,
  submitLabel,
  onSubmit,
  onCancel,
  autoFocusName,
}: CollectionFormProps) {
  const { t } = useTranslation();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [touched, setTouched] = useState(false);

  const nameInvalid = touched && value.name.trim().length === 0;
  const canSubmit = !loading && value.name.trim().length > 0;

  const set = (patch: Partial<CollectionFormData>) =>
    onChange({ ...value, ...patch });

  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          if (!canSubmit) return;
          onSubmit();
        }}
        className="space-y-4"
      >
        <div>
          <label htmlFor="collection-name" className={fieldLabel}>
            {t("collections.collectionName")}
            <span aria-hidden className="text-[var(--accent)]"> *</span>
          </label>
          <input
            id="collection-name"
            type="text"
            className="workspace-input"
            value={value.name}
            onChange={(e) => set({ name: e.target.value })}
            onBlur={() => setTouched(true)}
            placeholder={t("collections.collectionNamePlaceholder")}
            aria-required="true"
            aria-invalid={nameInvalid}
            aria-describedby={nameInvalid ? "collection-name-error" : undefined}
            autoFocus={autoFocusName}
            required
          />
          <div className={gridHint}>
            {nameInvalid ? (
              <span id="collection-name-error" className="text-[var(--danger)]">
                {t("collections.collectionNameRequired")}
              </span>
            ) : null}
          </div>
        </div>

        <div>
          <span className={fieldLabel}>{t("collections.collectionIcon")}</span>
          <button
            type="button"
            className="workspace-input flex items-center justify-between gap-2 text-left"
            onClick={() => setPickerOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={pickerOpen}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="text-[var(--muted)]">
                {renderCollectionIcon(value.icon, "h-4 w-4 shrink-0")}
              </span>
              <span className="truncate text-[var(--ink)]">{value.icon}</span>
            </span>
            <span className="shrink-0 text-xs text-[var(--muted)]">
              {t("collections.selectIcon")}
            </span>
          </button>
        </div>

        <div>
          <label htmlFor="collection-description" className={fieldLabel}>
            {t("collections.collectionDescription")}
          </label>
          <textarea
            id="collection-description"
            className="workspace-input resize-y"
            style={{ minHeight: 84 }}
            rows={3}
            value={value.description ?? ""}
            onChange={(e) => set({ description: e.target.value })}
            placeholder={t("collections.collectionDescriptionPlaceholder")}
          />
        </div>

        {showParentSelect && (
          <div>
            <label htmlFor="collection-parent" className={fieldLabel}>
              {t("collections.parentCollection")}
            </label>
            <div className="relative">
              <select
                id="collection-parent"
                className="workspace-input cursor-pointer appearance-none pr-9"
                value={value.parentId ?? ""}
                onChange={(e) => set({ parentId: e.target.value || null })}
              >
                <option value="">{t("collections.rootCollection")}</option>
                {availableParents.map((parent) => (
                  <option key={parent.id} value={parent.id}>
                    {parent.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                aria-hidden
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--rule)] bg-[var(--subtle)] px-3 py-2.5">
          <span className="flex min-w-0 items-center gap-2.5">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-control)] ${
                value.isPinned ? "bg-[var(--selected)] text-[var(--accent)]" : "text-[var(--muted)]"
              }`}
            >
              <Pin size={14} className={value.isPinned ? "rotate-45" : ""} />
            </span>
            <span className="text-sm font-medium text-[var(--ink)]">
              {t("collections.pinCollection")}
            </span>
          </span>
          <SettingsSwitch
            label={t("collections.pinCollection")}
            checked={!!value.isPinned}
            disabled={loading}
            onChange={() => set({ isPinned: !value.isPinned })}
          />
        </div>

        {error && (
          <p className="rounded-[var(--radius-control)] bg-[color-mix(in_oklch,var(--danger)_12%,transparent)] p-3 text-sm text-[var(--danger)]">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:ml-auto sm:grid sm:w-64 sm:grid-cols-2">
          <button
            type="button"
            className="tool-button button-large whitespace-normal text-center"
            onClick={onCancel}
            disabled={loading}
          >
            {t("common.cancel")}
          </button>
          <button
            type="submit"
            className="primary-button button-large whitespace-normal text-center"
            disabled={!canSubmit}
          >
            {loading ? t("common.processing") : submitLabel}
          </button>
        </div>
      </form>

      {pickerOpen && (
        <IconPicker
          selectedIcon={value.icon}
          onClose={() => setPickerOpen(false)}
          onSelect={(iconName) => {
            set({ icon: iconName });
            setPickerOpen(false);
          }}
        />
      )}
    </>
  );
}

export type { CollectionFormProps };
