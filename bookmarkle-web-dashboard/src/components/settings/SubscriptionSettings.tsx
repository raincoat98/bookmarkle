import { Link } from "react-router-dom";
import { ArrowRight, Crown, Sparkles } from "lucide-react";
import type { User } from "firebase/auth";
import { EarlyUserBenefits } from "../subscription/EarlyUserBenefits";
import { isUserEarly } from "../../utils/earlyUser";
import { FREE_PLAN_FEATURES, PREMIUM_PRICING, formatKRW } from "../../constants/planLimits";
import { useTranslation } from "react-i18next";

interface Props {
  user: User | null;
}

export const SubscriptionSettings: React.FC<Props> = ({ user }) => {
  const { t } = useTranslation();
  const userIsEarly = isUserEarly(user);

  return (
    <div className="space-y-4">
      <section className="surface p-4 sm:p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--subtle)] text-[var(--muted)]">
              <Crown size={20} />
            </span>
            <div>
              <p className="text-xs text-[var(--muted)]">{t("settings.currentPlan")}</p>
              <h2 className="text-base font-semibold text-[var(--ink)]">{t("settings.free")}</h2>
            </div>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold text-[var(--ink)]">₩0</p>
            <p className="text-xs text-[var(--muted)]">/ {t("settings.month")}</p>
          </div>
        </div>
        <ul className="mt-4 space-y-1.5 text-sm text-[var(--muted)]">
          {FREE_PLAN_FEATURES.map((feature) => <li key={feature} className="flex gap-2"><span className="text-[var(--accent)]">•</span>{feature}</li>)}
        </ul>
      </section>

      <section className="surface p-4 sm:p-5">
        <div className="rounded-xl bg-[var(--selected)] p-4">
          <p className="text-sm font-semibold text-[var(--accent)]">{t("settings.premiumUpgrade")}</p>
          <div className="mt-2 flex items-baseline justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[var(--ink)]">{PREMIUM_PRICING.monthly.label}</p>
              <p className="text-xs text-[var(--muted)]">{formatKRW(PREMIUM_PRICING.monthly.amount)}{PREMIUM_PRICING.monthly.periodLabel}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-[var(--ink)]">
                {PREMIUM_PRICING.yearly.label}
                {PREMIUM_PRICING.yearly.badge && (
                  <span className="ml-1.5 inline-flex items-center rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--on-action)]">
                    {PREMIUM_PRICING.yearly.badge}
                  </span>
                )}
              </p>
              <p className="text-xs text-[var(--muted)]">{formatKRW(PREMIUM_PRICING.yearly.amount)}{PREMIUM_PRICING.yearly.periodLabel}</p>
            </div>
          </div>
        </div>
        <Link to="/subscription" className="primary-button button-large mt-4 w-full whitespace-normal text-center">
          {t("settings.compareUpgrade")}<ArrowRight size={16} />
        </Link>
      </section>

      {userIsEarly && <EarlyUserBenefits user={user} forceShow />}

      <section className="surface p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Sparkles size={18} className="shrink-0 text-[var(--muted)] mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-[var(--ink)]">{t("settings.paymentPending")}</p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {t("settings.paymentPendingDescription")}{userIsEarly && ` ${t("settings.earlyUserLifetime")}`}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
