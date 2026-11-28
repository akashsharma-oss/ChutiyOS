export const INDEXEDDB_CACHE_LIMIT_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB (2048 MB)
export const INDEXEDDB_CACHE_LIMIT_MB = 2048;

export interface IndexedDbDatabaseUsage {
  name: string;
  version: number;
  storeCount: number;
  recordCount: number;
  estimatedBytes: number;
}

export interface StorageFootprintSnapshot {
  indexedDbBytes: number;
  indexedDbLimitBytes: number;
  originUsageBytes: number;
  originQuotaBytes: number;
  databases: IndexedDbDatabaseUsage[];
  databasesApiSupported: boolean;
  estimateApiSupported: boolean;
  scannedAt: string;
}

interface StorageEstimateWithDetails extends StorageEstimate {
  usageDetails?: {
    indexedDB?: number;
    caches?: number;
    serviceWorkerRegistrations?: number;
  };
}

const textEncoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  const decimals = idx === 0 ? 0 : idx === 1 ? 1 : 2;
  return `${val.toFixed(decimals)} ${units[idx]}`;
}

function estimateValueBytes(value: unknown, depth = 0): number {
  if (value === null || value === undefined || depth > 4) return 0;
  if (typeof value === 'string') {
    return textEncoder ? textEncoder.encode(value).byteLength : value.length * 2;
  }
  if (typeof value === 'number' || typeof value === 'boolean') return 8;
  if (typeof Blob !== 'undefined' && value instanceof Blob) return value.size;
  if (value instanceof ArrayBuffer) return value.byteLength;
  if (ArrayBuffer.isView(value)) return value.byteLength;
  if (Array.isArray(value)) {
    let total = 2;
    for (let i = 0; i < value.length; i += 1) {
      total += estimateValueBytes(value[i], depth + 1);
    }
    return total;
  }
  if (typeof value === 'object') {
    try {
      const json = JSON.stringify(value);
      return json ? (textEncoder ? textEncoder.encode(json).byteLength : json.length * 2) : 16;
    } catch {
      let total = 16;
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        total += k.length + estimateValueBytes(v, depth + 1);
      }
      return total;
    }
  }
  return 16;
}

function measureSingleDatabase(name: string, version?: number): Promise<IndexedDbDatabaseUsage> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve({ name, version: version ?? 1, storeCount: 0, recordCount: 0, estimatedBytes: 0 });
      return;
    }

    let settled = false;
    const finish = (usage: IndexedDbDatabaseUsage) => {
      if (!settled) {
        settled = true;
        resolve(usage);
      }
    };

    try {
      const req = indexedDB.open(name);
      req.onerror = () => {
        finish({ name, version: version ?? 1, storeCount: 0, recordCount: 0, estimatedBytes: 0 });
      };
      req.onblocked = () => {
        finish({ name, version: version ?? 1, storeCount: 0, recordCount: 0, estimatedBytes: 0 });
      };
      req.onupgradeneeded = () => {
        // Never mutate or accidentally create empty DBs
        try {
          req.transaction?.abort();
        } catch {
          // ignore
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        const storeNames = Array.from(db.objectStoreNames);
        if (storeNames.length === 0) {
          const v = db.version;
          db.close();
          finish({ name, version: v, storeCount: 0, recordCount: 0, estimatedBytes: 0 });
          return;
        }

        let recordCount = 0;
        let estimatedBytes = 0;

        try {
          const tx = db.transaction(storeNames, 'readonly');
          tx.oncomplete = () => {
            const v = db.version;
            db.close();
            finish({
              name,
              version: v,
              storeCount: storeNames.length,
              recordCount,
              estimatedBytes,
            });
          };
          tx.onerror = () => {
            const v = db.version;
            db.close();
            finish({
              name,
              version: v,
              storeCount: storeNames.length,
              recordCount,
              estimatedBytes,
            });
          };
          tx.onabort = () => {
            const v = db.version;
            db.close();
            finish({
              name,
              version: v,
              storeCount: storeNames.length,
              recordCount,
              estimatedBytes,
            });
          };

          for (const storeName of storeNames) {
            const store = tx.objectStore(storeName);
            const cursorReq = store.openCursor();
            cursorReq.onsuccess = () => {
              const cursor = cursorReq.result;
              if (cursor) {
                recordCount += 1;
                estimatedBytes +=
                  estimateValueBytes(cursor.key) + estimateValueBytes(cursor.value) + 32;
                cursor.continue();
              }
            };
          }
        } catch {
          const v = db.version;
          db.close();
          finish({
            name,
            version: v,
            storeCount: storeNames.length,
            recordCount: 0,
            estimatedBytes: 0,
          });
        }
      };
    } catch {
      finish({ name, version: version ?? 1, storeCount: 0, recordCount: 0, estimatedBytes: 0 });
    }
  });
}

export async function inspectStorageFootprint(): Promise<StorageFootprintSnapshot> {
  let originUsageBytes = 0;
  let originQuotaBytes = 0;
  let estimateIndexedDbBytes = 0;
  const estimateApiSupported =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.storage) &&
    typeof navigator.storage.estimate === 'function';

  if (estimateApiSupported) {
    try {
      const est = (await navigator.storage.estimate()) as StorageEstimateWithDetails;
      originUsageBytes = est.usage ?? 0;
      originQuotaBytes = est.quota ?? 0;
      if (typeof est.usageDetails?.indexedDB === 'number') {
        estimateIndexedDbBytes = est.usageDetails.indexedDB;
      }
    } catch {
      // ignore storage estimate errors in restricted contexts
    }
  }

  let databases: IndexedDbDatabaseUsage[] = [];
  const databasesApiSupported =
    typeof indexedDB !== 'undefined' && typeof indexedDB.databases === 'function';

  if (databasesApiSupported) {
    try {
      const dbList = await indexedDB.databases();
      const validDbs = dbList.filter((d): d is { name: string; version?: number } =>
        Boolean(d.name)
      );
      databases = await Promise.all(
        validDbs.map((d) => measureSingleDatabase(d.name, d.version))
      );
      databases.sort((a, b) => b.estimatedBytes - a.estimatedBytes);
    } catch {
      databases = [];
    }
  }

  const inspectedSumBytes = databases.reduce((sum, d) => sum + d.estimatedBytes, 0);
  const indexedDbBytes = Math.max(estimateIndexedDbBytes, inspectedSumBytes);

  return {
    indexedDbBytes,
    indexedDbLimitBytes: INDEXEDDB_CACHE_LIMIT_BYTES,
    originUsageBytes,
    originQuotaBytes,
    databases,
    databasesApiSupported,
    estimateApiSupported,
    scannedAt: new Date().toTimeString().slice(0, 8),
  };
}

export function deleteIndexedDbDatabase(name: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(false);
      return;
    }
    try {
      const req = indexedDB.deleteDatabase(name);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
      req.onblocked = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}
