import React, { memo, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { X, ArrowRight } from "lucide-react";
import { useFeatureFlagsStore } from "../../stores";
import { announcementStorage } from "../../utils/announcementStorage";

interface Props {
  // 관리자 미리보기 등에서 강제 표시
  forceShow?: boolean;
  onClose?: () => void;
}

// 정식 오픈 안내 상단 가로 배너
// - !flags.beta && flags.showAnnouncementBanner 일 때 자동 표시
// - 닫으면 localStorage에 저장되어 다시 안 뜸 (관리자에서 reset 가능)
const SubscriptionAnnouncementBannerInner: React.FC<Props> = ({
  forceShow = false,
  onClose,
}) => {
  const { t } = useTranslation();
  // primitive 단위 선택자로 불필요한 재렌더 방지
  const beta = useFeatureFlagsStore((s) => s.flags.beta);
  const showAnnouncementBanner = useFeatureFlagsStore(
    (s) => s.flags.showAnnouncementBanner
  );
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (forceShow) {
      setVisible(true);
      return;
    }
    if (beta || !showAnnouncementBanner) {
      setVisible(false);
      return;
    }
    if (announcementStorage.isBannerDismissed()) {
      setVisible(false);
      return;
    }
    setVisible(true);
  }, [forceShow, beta, showAnnouncementBanner]);

  const handleClose = () => {
    setVisible(false);
    if (!forceShow) announcementStorage.dismissBanner();
    onClose?.();
  };

  if (!visible) return null;

  return (
    <div className="flex items-center gap-2 border-b border-[var(--rule)] bg-[var(--panel)] px-3 py-1 text-[var(--ink)] sm:px-5">
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-3 pl-2 text-xs leading-5 sm:pl-9 sm:text-sm">
        <p className="text-center">{t("premium.pricing.launchAnnouncement")}</p>
        <Link
          to="/subscription"
          className="control-target inline-flex max-w-full items-center gap-1 rounded-lg font-medium text-[var(--accent)] underline-offset-4 hover:underline"
        >
          {t("premium.subscription.banner.viewDetails")}
          <ArrowRight size={14} className="shrink-0" aria-hidden />
        </Link>
      </div>
      <button
        type="button"
        onClick={handleClose}
        aria-label={t("common.close")}
        className="icon-button shrink-0"
      >
        <X size={16} aria-hidden />
      </button>
    </div>
  );
};

export const SubscriptionAnnouncementBanner = memo(
  SubscriptionAnnouncementBannerInner
);
