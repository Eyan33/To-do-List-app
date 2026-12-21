const DATABASE_NAME = "focus-task-manager";
const DATABASE_VERSION = 1;

let databasePromise;

export function openDatabase() {
  if (databasePromise) return databasePromise;

  databasePromise = new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("This browser does not support offline database storage."));
      return;
    }

    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains("tasks")) {
        const tasks = db.createObjectStore("tasks", { keyPath: "id" });
        tasks.createIndex("dueDate", "dueDate", { unique: false });
        tasks.createIndex("completed", "completed", { unique: false });
        tasks.createIndex("projectId", "projectId", { unique: false });
        tasks.createIndex("updatedAt", "updatedAt", { unique: false });
      }

      if (!db.objectStoreNames.contains("projects")) {
        db.createObjectStore("projects", { keyPath: "id" });
      }

      if (!db.objectStoreNames.contains("settings")) {
        db.createObjectStore("settings", { keyPath: "key" });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        databasePromise = undefined;
      };
      resolve(db);
    };

    request.onerror = () => reject(request.error || new Error("Unable to open offline storage."));
    request.onblocked = () => reject(new Error("Database upgrade is blocked by another open tab."));
  });

  return databasePromise;
}

export async function runTransaction(storeNames, mode, operation) {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeNames, mode);
    let result;

    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(transaction.error || new Error("Database transaction failed."));
    transaction.onabort = () => reject(transaction.error || new Error("Database transaction was cancelled."));

    try {
      result = operation(transaction);
    } catch (error) {
      transaction.abort();
      reject(error);
    }
  });
}

export async function getAllRecords(storeName) {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, "readonly").objectStore(storeName).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

export async function getRecord(storeName, key) {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, "readonly").objectStore(storeName).get(key);
    request.onsuccess = () => resolve(request.result ?? null);
    request.onerror = () => reject(request.error);
  });
}

export async function putRecord(storeName, record) {
  return runTransaction([storeName], "readwrite", transaction => {
    transaction.objectStore(storeName).put(record);
  });
}

export async function deleteRecord(storeName, key) {
  return runTransaction([storeName], "readwrite", transaction => {
    transaction.objectStore(storeName).delete(key);
  });
}
