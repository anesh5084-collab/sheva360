"use strict";

/*
 * Seva360 local storage foundation.
 * This module stores app records and a pending-sync queue on this device.
 * It is not an authentication system and does not encrypt browser storage.
 * Do not store sensitive police records until device security and encryption
 * requirements have been reviewed and implemented.
 */

(function (global) {
  const DB_NAME = "seva360-local";
  const DB_VERSION = 1;
  let dbPromise;

  function openDatabase() {
    if (!("indexedDB" in global)) {
      return Promise.reject(new Error("This browser does not support IndexedDB."));
    }
    if (dbPromise) return dbPromise;

    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains("records")) {
          const records = db.createObjectStore("records", { keyPath: "id" });
          records.createIndex("byType", "type", { unique: false });
          records.createIndex("byUpdatedAt", "updatedAt", { unique: false });
        }

        if (!db.objectStoreNames.contains("syncQueue")) {
          const queue = db.createObjectStore("syncQueue", { keyPath: "queueId", autoIncrement: true });
          queue.createIndex("byCreatedAt", "createdAt", { unique: false });
          queue.createIndex("byRecordId", "recordId", { unique: false });
        }

        if (!db.objectStoreNames.contains("meta")) {
          db.createObjectStore("meta", { keyPath: "key" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Could not open local database."));
      request.onblocked = () => reject(new Error("Local database upgrade is blocked by another open tab."));
    });

    return dbPromise;
  }

  function runTransaction(storeName, mode, action) {
    return openDatabase().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      let result;

      try {
        result = action(store);
      } catch (error) {
        reject(error);
        return;
      }

      tx.oncomplete = () => resolve(result && "result" in result ? result.result : result);
      tx.onerror = () => reject(tx.error || new Error("Local database transaction failed."));
      tx.onabort = () => reject(tx.error || new Error("Local database transaction was aborted."));
    }));
  }

  function requestResult(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Database request failed."));
    });
  }

  async function saveRecord(record) {
    if (!record || !record.id || !record.type) {
      throw new Error("A record id and type are required.");
    }
    const value = {
      ...record,
      updatedAt: record.updatedAt || new Date().toISOString(),
      localOnly: true
    };
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const tx = db.transaction("records", "readwrite");
      tx.objectStore("records").put(value);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    return value;
  }

  async function replaceRecords(type, records) {
    if (!type || !Array.isArray(records)) throw new Error("A type and records array are required.");
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("records", "readwrite");
      const store = tx.objectStore("records");
      const index = store.index("byType");
      const cursorRequest = index.openKeyCursor(IDBKeyRange.only(type));
      cursorRequest.onsuccess = () => {
        const cursor = cursorRequest.result;
        if (cursor) { store.delete(cursor.primaryKey); cursor.continue(); }
        else {
          for (const record of records) {
            if (record && record.id) store.put({ ...record, type, localOnly: false });
          }
        }
      };
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error || new Error("Could not replace cached records."));
      tx.onabort = () => reject(tx.error || new Error("Cache update was aborted."));
    });
  }

  async function getRecord(id) {
    const db = await openDatabase();
    const tx = db.transaction("records", "readonly");
    return requestResult(tx.objectStore("records").get(id));
  }

  async function listRecords(type) {
    const db = await openDatabase();
    const tx = db.transaction("records", "readonly");
    const store = tx.objectStore("records");
    if (type) return requestResult(store.index("byType").getAll(type));
    return requestResult(store.getAll());
  }

  async function queueChange(change) {
    if (!change || !change.recordId || !change.type || !change.operation) {
      throw new Error("recordId, type, and operation are required.");
    }
    const entry = {
      recordId: change.recordId,
      type: change.type,
      operation: change.operation,
      payload: change.payload || null,
      createdAt: new Date().toISOString(),
      attempts: 0,
      status: "pending"
    };
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("syncQueue", "readwrite");
      const request = tx.objectStore("syncQueue").add(entry);
      request.onsuccess = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function listPendingChanges() {
    const db = await openDatabase();
    const tx = db.transaction("syncQueue", "readonly");
    return requestResult(tx.objectStore("syncQueue").getAll());
  }

  async function removeQueuedChange(queueId) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("syncQueue", "readwrite");
      tx.objectStore("syncQueue").delete(queueId);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getMeta(key) {
    const db = await openDatabase();
    const tx = db.transaction("meta", "readonly");
    const item = await requestResult(tx.objectStore("meta").get(key));
    return item ? item.value : null;
  }

  async function setMeta(key, value) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("meta", "readwrite");
      tx.objectStore("meta").put({ key, value });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }

  global.Seva360LocalDB = Object.freeze({
    open: openDatabase,
    saveRecord,
    replaceRecords,
    getRecord,
    listRecords,
    queueChange,
    listPendingChanges,
    removeQueuedChange,
    getMeta,
    setMeta
  });
})(window);
