import { Eye, EyeOff } from "lucide-react";
import { useTranslation } from "react-i18next";

interface SubCollectionToggleProps {
  showSubCollections: boolean;
  onToggle: () => void;
}

export function SubCollectionToggle({ showSubCollections, onToggle }: SubCollectionToggleProps) {
  const { t } = useTranslation();
  const Icon = showSubCollections ? EyeOff : Eye;
  const label = t(showSubCollections ? "bookmarks.hideSubCollections" : "bookmarks.showSubCollections");
  return (
    <button type="button" onClick={onToggle} className="tool-button max-xl:min-w-[var(--control-size)] max-xl:px-0" title={label} aria-label={label}>
      <Icon size={16} /><span className="hidden xl:inline">{label}</span>
    </button>
  );
}
