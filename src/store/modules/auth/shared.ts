export const AUTH_STORAGE_KEY = `${import.meta.env.VITE_STORAGE_PREFIX || ''}authSession`;
const SESSION_STORE = 'session';
const SESSION_KEY = 'current';
let opening: Promise<IDBDatabase> | undefined;

function openDatabase() {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(AUTH_STORAGE_KEY, 1);
    request.addEventListener('upgradeneeded', () => request.result.createObjectStore(SESSION_STORE), { once: true });
    request.addEventListener('success', () => resolve(request.result), { once: true });
    request.addEventListener('error', () => reject(request.error), { once: true });
  });
  return opening;
}

export async function getSession(): Promise<Api.Auth.Session | null> {
  try {
    const database = await openDatabase();
    return await new Promise<Api.Auth.Session | null>((resolve, reject) => {
      const request = database.transaction(SESSION_STORE).objectStore(SESSION_STORE).get(SESSION_KEY);
      request.addEventListener('success', () => resolve(request.result ?? null), { once: true });
      request.addEventListener('error', () => reject(request.error), { once: true });
    });
  } catch {
    return null;
  }
}

/** 使用一个事务对当前会话做条件更新，避免覆盖其它标签页写入的新身份。 */
export async function updateSession(change: (current: Api.Auth.Session | null) => Api.Auth.Session | null) {
  const database = await openDatabase();
  const result = await new Promise<{ value: Api.Auth.Session | null; changed: boolean }>((resolve, reject) => {
    const transaction = database.transaction(SESSION_STORE, 'readwrite');
    const store = transaction.objectStore(SESSION_STORE);
    const request = store.get(SESSION_KEY);
    let value: Api.Auth.Session | null = null;
    let changed = false;
    request.addEventListener(
      'success',
      () => {
        const current: Api.Auth.Session | null = request.result ?? null;
        value = change(current);
        changed = value !== current;
        if (value && changed) store.put(value, SESSION_KEY);
        if (!value && changed) store.delete(SESSION_KEY);
      },
      { once: true }
    );
    transaction.addEventListener('complete', () => resolve({ value, changed }), { once: true });
    transaction.addEventListener('abort', () => reject(transaction.error), { once: true });
  });
  if (result.changed) {
    // 只通知其它标签页重新读取已提交的事务，通知中不包含令牌。
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, `${Date.now()}-${Math.random()}`);
    } catch {
      // 请求和导航仍会从事务存储读取最新会话。
    }
  }
  return result.value;
}
