import { useEffect, useRef } from "react";
import { useAuthStore, useBookmarkStore, useCollectionStore } from "../../stores";
import {
  shouldBackup,
  performBackup,
  loadBackupSettings,
  hydrateBackupSettings,
} from "../../utils/backup";
import { canBackup } from "../../utils/planAccess";

const ONE_DAY_MS = 1000 * 60 * 60 * 24;
const ONE_WEEK_MS = ONE_DAY_MS * 7;
const ONE_MONTH_MS = ONE_DAY_MS * 30;

const INTERVAL_MS: Record<string, number> = {
  daily: ONE_DAY_MS,
  weekly: ONE_WEEK_MS,
  monthly: ONE_MONTH_MS,
};

type IntervalHandle = ReturnType<typeof setInterval>;

// 백업 설정에 따라 주기적으로 백업 실행 (Firestore 설정 동기화 포함)
export function usePeriodicBackup() {
  const { user } = useAuthStore();
  const { rawBookmarks } = useBookmarkStore();
  const { collections } = useCollectionStore();
  const intervalRef = useRef<IntervalHandle | null>(null);

  useEffect(() => {
    if (!user?.uid) return;
    let active = true;
    void hydrateBackupSettings(user.uid).then(() => {
      if (!active) return;
      const settings = loadBackupSettings();
      if (
        settings.enabled &&
        canBackup(user) &&
        (rawBookmarks?.length > 0 || collections?.length > 0) &&
        shouldBackup()
      ) {
        void performBackup(rawBookmarks, collections, user.uid);
      }
    });
    return () => { active = false; };
    // 로그인/계정 전환 시 1회 동기화
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    const settings = loadBackupSettings();
    const shouldSetup =
      user?.uid &&
      settings.enabled &&
      canBackup(user) &&
      (rawBookmarks?.length > 0 || collections?.length > 0);

    if (!shouldSetup) return;

    const intervalMs = INTERVAL_MS[settings.frequency] || ONE_WEEK_MS;

    if (shouldBackup()) {
      void performBackup(rawBookmarks, collections, user.uid);
    }

    intervalRef.current = setInterval(() => {
      if (shouldBackup()) {
        void performBackup(rawBookmarks, collections, user.uid);
      }
    }, intervalMs);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [user, rawBookmarks, collections]);
}
