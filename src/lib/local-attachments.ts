const databaseName = "archivia-local-attachments";
const storeName = "files";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(storeName)) {
        request.result.createObjectStore(storeName);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Impossible d’ouvrir le stockage local des fichiers."));
  });
}

export async function saveLocalAttachment(key: string, file: File): Promise<void> {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(storeName, "readwrite");
    transaction.objectStore(storeName).put(file, key);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Impossible d’archiver le fichier dans le navigateur."));
    transaction.onabort = () => reject(transaction.error ?? new Error("L’archivage local du fichier a été interrompu."));
  }).finally(() => database.close());
}

export async function readLocalAttachment(key: string): Promise<Blob | null> {
  const database = await openDatabase();
  return new Promise<Blob | null>((resolve, reject) => {
    const transaction = database.transaction(storeName, "readonly");
    const request = transaction.objectStore(storeName).get(key);
    request.onsuccess = () => resolve(request.result instanceof Blob ? request.result : null);
    request.onerror = () => reject(request.error ?? new Error("Impossible de lire le fichier archivé."));
    transaction.oncomplete = () => database.close();
    transaction.onerror = () => {
      database.close();
      reject(transaction.error ?? new Error("Impossible de lire le fichier archivé."));
    };
  });
}
