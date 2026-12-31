import type { Bookmark, Collection } from "../types";
import { db, getUserBackupSettings, setUserBackupSettings } from "../firebase";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc as firestoreDoc,
  query,
  orderBy,
  serverTimestamp,
  Timestamp,
  limit,
  writeBatch,
} from "firebase/firestore";

export const BACKUP_VERSION = "2.1";
const BACKUP_SETTINGS_KEY = "bookmarkhub_backup_settings";
const MAX_SINGLE_DOC_BYTES = 850_000; // Firestore 1MB 문서 한도 여유
const CHUNK_CHAR_SIZE = 200_000; // 한글 3바이트 기준 최대 ~600KB/청크
const MAX_TOTAL_BACKUP_BYTES = 10 * 1_048_576; // 10MB 안전 상한

export interface BackupData {
  version: string;
  exportedAt: string;
  bookmarks: Bookmark[];
  collections: Collection[];
  userId: string;
  checksum?: string;
  tag?: "auto" | "manual" | "pre-restore";
  sizeBytes?: number;
}

export interface BackupSettings {
  enabled: boolean;
  frequency: "daily" | "weekly" | "monthly";
  lastBackup?: string;
  lastBackupChecksum?: string;
  maxBackups: number;
}

export interface BackupStatus {
  enabled: boolean;
  frequency: "daily" | "weekly" | "monthly";
  lastBackup?: string;
  backupCount: number;
  totalSize: string;
  nextBackup: string | null;
}

export interface BackupListItem {
  id: string;        // Firestore 문서 ID
  timestamp: string; // 표시용 시각
  sizeBytes: number;
  data: BackupData;
}

export type BackupOutcome =
  | { ok: true; sizeBytes: number; chunked: boolean }
  | { ok: false; reason: "empty" | "unchanged" | "too_large" | "error"; sizeBytes?: number };

// --- 체크섬 ---

export function calcChecksum(bookmarks: Bookmark[], collections: Collection[]): string {
  const str = `${bookmarks.length}:${collections.length}:${bookmarks.map(b => b.id).sort().join(",")}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (Math.imul(31, hash) + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash).toString(16);
}

export const verifyBackup = (data: BackupData): boolean => {
  if (!data.checksum) return true; // 구형 백업 통과
  return data.checksum === calcChecksum(data.bookmarks, data.collections);
};

// --- 백업 설정 (localStorage + Firestore 동기화) ---

const DEFAULT_BACKUP_SETTINGS: BackupSettings = {
  enabled: false,
  frequency: "weekly",
  maxBackups: 10,
};

export const saveBackupSettings = (settings: BackupSettings, userId?: string): void => {
  localStorage.setItem(BACKUP_SETTINGS_KEY, JSON.stringify(settings));
  if (userId) {
    void setUserBackupSettings(userId, settings).catch((error) => {
      console.warn("백업 설정 Firestore 동기화 실패:", error);
    });
  }
};

export const loadBackupSettings = (): BackupSettings => {
  const saved = localStorage.getItem(BACKUP_SETTINGS_KEY);
  if (saved) {
    try {
      return { ...DEFAULT_BACKUP_SETTINGS, ...JSON.parse(saved) };
    } catch { /* fallthrough */ }
  }
  return { ...DEFAULT_BACKUP_SETTINGS };
};

export const hydrateBackupSettings = async (userId: string): Promise<BackupSettings> => {
  const remote = await getUserBackupSettings(userId);
  if (remote) {
    const merged: BackupSettings = { ...DEFAULT_BACKUP_SETTINGS, ...remote };
    localStorage.setItem(BACKUP_SETTINGS_KEY, JSON.stringify(merged));
    return merged;
  }
  return loadBackupSettings();
};

// --- 날짜 복원 헬퍼 ---

function toDateOrNow(value: unknown): Date {
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

function hydrateBookmark(raw: Bookmark): Bookmark {
  return {
    ...raw,
    createdAt: toDateOrNow(raw.createdAt),
    updatedAt: toDateOrNow(raw.updatedAt),
    deletedAt: raw.deletedAt ? toDateOrNow(raw.deletedAt) : null,
  };
}

function hydrateCollection(raw: Collection): Collection {
  return {
    ...raw,
    createdAt: toDateOrNow(raw.createdAt),
    updatedAt: toDateOrNow(raw.updatedAt),
  };
}

// --- 크기 추정 ---

export const estimateBackupSizeBytes = (
  bookmarks: Bookmark[],
  collections: Collection[]
): number => new Blob([JSON.stringify({ bookmarks, collections })]).size;

export const estimateBackupSizeMB = (
  bookmarks: Bookmark[],
  collections: Collection[]
): number => estimateBackupSizeBytes(bookmarks, collections) / 1_048_576;

function splitIntoChunks(text: string, chunkSize: number): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += chunkSize) {
    chunks.push(text.slice(i, i + chunkSize));
  }
  return chunks;
}

// --- Firestore CRUD ---

export const saveBackupToFirestore = async (
  userId: string,
  data: BackupData
): Promise<{ id: string; chunked: boolean; sizeBytes: number }> => {
  const ref = collection(db, "users", userId, "backups");
  const serialized = JSON.stringify({
    bookmarks: data.bookmarks,
    collections: data.collections,
  });
  const sizeBytes = new Blob([serialized]).size;

  if (sizeBytes <= MAX_SINGLE_DOC_BYTES) {
    const docRef = await addDoc(ref, {
      ...data,
      isChunked: false,
      sizeBytes,
      bookmarkCount: data.bookmarks.length,
      collectionCount: data.collections.length,
      createdAt: serverTimestamp(),
    });
    return { id: docRef.id, chunked: false, sizeBytes };
  }

  // 단일 문서 한도를 넘는 경우 청크로 분할 저장
  const chunks = splitIntoChunks(serialized, CHUNK_CHAR_SIZE);
  const docRef = await addDoc(ref, {
    version: data.version,
    exportedAt: data.exportedAt,
    userId: data.userId,
    checksum: data.checksum,
    tag: data.tag,
    isChunked: true,
    chunkCount: chunks.length,
    sizeBytes,
    bookmarkCount: data.bookmarks.length,
    collectionCount: data.collections.length,
    createdAt: serverTimestamp(),
  });

  // Firestore 배치 한도(500) 이내로 분할 기록
  const chunksRef = collection(db, "users", userId, "backups", docRef.id, "chunks");
  for (let offset = 0; offset < chunks.length; offset += 400) {
    const batch = writeBatch(db);
    chunks.slice(offset, offset + 400).forEach((chunkData, idx) => {
      batch.set(firestoreDoc(chunksRef, String(offset + idx).padStart(4, "0")), {
        index: offset + idx,
        data: chunkData,
      });
    });
    await batch.commit();
  }

  return { id: docRef.id, chunked: true, sizeBytes };
};

export const getAllBackupsFromFirestore = async (userId: string): Promise<BackupListItem[]> => {
  const ref = collection(db, "users", userId, "backups");
  const q = query(ref, orderBy("createdAt", "desc"), limit(20));
  const snap = await getDocs(q);

  const items = await Promise.all(
    snap.docs.map(async (d) => {
      const raw = d.data() as BackupData & {
        createdAt?: Timestamp;
        isChunked?: boolean;
        chunkCount?: number;
        sizeBytes?: number;
      };
      const timestamp =
        raw.createdAt instanceof Timestamp
          ? raw.createdAt.toDate().toISOString()
          : raw.exportedAt ?? new Date().toISOString();

      let bookmarks = raw.bookmarks ?? [];
      let collections = raw.collections ?? [];

      if (raw.isChunked) {
        try {
          const chunksRef = collection(db, "users", userId, "backups", d.id, "chunks");
          const chunkSnap = await getDocs(query(chunksRef, orderBy("index", "asc")));
          const joined = chunkSnap.docs.map((c) => String(c.data().data ?? "")).join("");
          const parsed = JSON.parse(joined) as {
            bookmarks?: Bookmark[];
            collections?: Collection[];
          };
          bookmarks = Array.isArray(parsed.bookmarks) ? parsed.bookmarks.map(hydrateBookmark) : [];
          collections = Array.isArray(parsed.collections)
            ? parsed.collections.map(hydrateCollection)
            : [];
        } catch (error) {
          console.error(`청크 백업(${d.id}) 복원 오류:`, error);
          bookmarks = [];
          collections = [];
        }
      } else {
        bookmarks = bookmarks.map(hydrateBookmark);
        collections = collections.map(hydrateCollection);
      }

      const sizeBytes =
        typeof raw.sizeBytes === "number"
          ? raw.sizeBytes
          : estimateBackupSizeBytes(bookmarks, collections);

      return {
        id: d.id,
        timestamp,
        sizeBytes,
        data: {
          version: raw.version,
          exportedAt: raw.exportedAt,
          bookmarks,
          collections,
          userId: raw.userId,
          checksum: raw.checksum,
          tag: raw.tag,
          sizeBytes,
        },
      };
    })
  );

  return items.filter(
    (b) =>
      Array.isArray(b.data.bookmarks) &&
      Array.isArray(b.data.collections) &&
      (b.data.bookmarks.length > 0 || b.data.collections.length > 0)
  );
};

export const deleteBackupFromFirestore = async (
  userId: string,
  backupId: string
): Promise<void> => {
  const chunksRef = collection(db, "users", userId, "backups", backupId, "chunks");
  const chunkSnap = await getDocs(chunksRef);
  if (!chunkSnap.empty) {
    const batch = writeBatch(db);
    chunkSnap.docs.forEach((docSnap) => batch.delete(docSnap.ref));
    await batch.commit();
  }
  await deleteDoc(firestoreDoc(db, "users", userId, "backups", backupId));
};

const cleanupOldBackups = async (userId: string): Promise<void> => {
  const { maxBackups } = loadBackupSettings();
  const all = await getAllBackupsFromFirestore(userId);
  if (all.length > maxBackups) {
    await Promise.all(all.slice(maxBackups).map(b => deleteBackupFromFirestore(userId, b.id)));
  }
};

// --- 백업 필요 여부 ---

export const shouldBackup = (): boolean => {
  const { enabled, lastBackup, frequency } = loadBackupSettings();
  if (!enabled) return false;
  if (!lastBackup) return true;

  const diffHours = (Date.now() - new Date(lastBackup).getTime()) / 3_600_000;
  switch (frequency) {
    case "daily":   return diffHours >= 24;
    case "weekly":  return diffHours >= 168;
    case "monthly": return diffHours >= 720;
    default:        return false;
  }
};

// --- 백업 실행 ---

// 동시 호출 방어용 in-flight 락 (사용자별)
const inFlightBackups = new Map<string, Promise<BackupOutcome>>();

export const performBackupDetailed = async (
  bookmarks: Bookmark[],
  collections: Collection[],
  userId: string,
  tag: "auto" | "manual" | "pre-restore" = "auto"
): Promise<BackupOutcome> => {
  if (!bookmarks?.length && !collections?.length) return { ok: false, reason: "empty" };

  const lockKey = `${userId}:${tag}`;
  const existing = inFlightBackups.get(lockKey);
  if (existing) return existing;

  if (tag === "auto") {
    const newChecksum = calcChecksum(bookmarks, collections);
    const s = loadBackupSettings();
    if (s.lastBackupChecksum === newChecksum) {
      return { ok: false, reason: "unchanged" };
    }
  }

  const task = (async (): Promise<BackupOutcome> => {
    const sizeBytes = estimateBackupSizeBytes(bookmarks, collections);
    if (sizeBytes > MAX_TOTAL_BACKUP_BYTES) {
      console.warn(`백업 크기(${(sizeBytes / 1_048_576).toFixed(2)}MB)가 상한을 초과합니다.`);
      return { ok: false, reason: "too_large", sizeBytes };
    }

    const checksum = calcChecksum(bookmarks, collections);
    const data: BackupData = {
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      bookmarks,
      collections,
      userId,
      tag,
      checksum,
      sizeBytes,
    };

    const saved = await saveBackupToFirestore(userId, data);

    const s = loadBackupSettings();
    saveBackupSettings(
      {
        ...s,
        lastBackup: new Date().toISOString(),
        lastBackupChecksum: checksum,
      },
      userId
    );

    await cleanupOldBackups(userId);
    return { ok: true, sizeBytes: saved.sizeBytes, chunked: saved.chunked };
  })();

  inFlightBackups.set(lockKey, task);
  try {
    return await task;
  } catch (error) {
    console.error("백업 생성 오류:", error);
    return { ok: false, reason: "error" };
  } finally {
    inFlightBackups.delete(lockKey);
  }
};

export const performBackup = async (
  bookmarks: Bookmark[],
  collections: Collection[],
  userId: string,
  tag: "auto" | "manual" | "pre-restore" = "auto"
): Promise<boolean> => {
  const result = await performBackupDetailed(bookmarks, collections, userId, tag);
  return result.ok;
};

// --- 파일 다운로드 ---

export const downloadBackupAsFile = (data: BackupData, timestamp: string): void => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), {
    href: url,
    download: `bookmarkle-backup-${timestamp.replace(/[:.]/g, "-").substring(0, 19)}.json`,
  });
  a.click();
  URL.revokeObjectURL(url);
};

// --- 백업 상태 ---

export const getBackupStatus = (backupCount = 0, backups: BackupListItem[] = []): BackupStatus => {
  const s = loadBackupSettings();
  const totalBytes = backups.reduce((sum, b) => sum + (b.sizeBytes || 0), 0);
  return {
    enabled: s.enabled,
    frequency: s.frequency,
    lastBackup: s.lastBackup,
    backupCount,
    totalSize: (totalBytes / 1_048_576).toFixed(2),
    nextBackup: s.lastBackup ? getNextBackupTime(s.lastBackup, s.frequency) : null,
  };
};

const getNextBackupTime = (lastBackup: string, frequency: string): string => {
  const next = new Date(lastBackup);
  switch (frequency) {
    case "daily":   next.setDate(next.getDate() + 1); break;
    case "weekly":  next.setDate(next.getDate() + 7); break;
    case "monthly": next.setMonth(next.getMonth() + 1); break;
  }
  return next.toISOString();
};
