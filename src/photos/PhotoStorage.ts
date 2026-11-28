import { PhotoItem } from './PhotoRepository';

const DB_NAME = 'airslide_photo_storage';
const DB_VERSION = 1;
const STORE_NAME = 'recent_photos';

interface StoredPhotoRecord {
  id: string;
  name: string;
  type: string;
  blob: Blob;
  timestamp: number;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('IndexedDB not supported in this environment'));
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export class PhotoStorage {
  /**
   * Saves newly selected files to IndexedDB.
   * AUTOMATICALLY CLEARS previously stored photos before saving new ones.
   */
  public static async saveNewFiles(files: File[]): Promise<PhotoItem[]> {
    try {
      const db = await openDB();

      // Clear existing records first
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const clearReq = store.clear();
        clearReq.onsuccess = () => resolve();
        clearReq.onerror = () => reject(clearReq.error);
      });

      // Save each new photo
      const photoItems: PhotoItem[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const id = `photo-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`;

        const record: StoredPhotoRecord = {
          id,
          name: file.name,
          type: file.type || 'image/jpeg',
          blob: file,
          timestamp: Date.now(),
        };

        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          const putReq = store.put(record);
          putReq.onsuccess = () => resolve();
          putReq.onerror = () => reject(putReq.error);
        });

        const url = URL.createObjectURL(file);
        photoItems.push({
          id,
          name: file.name,
          url,
          isLocalBlob: true,
        });
      }

      return photoItems;
    } catch (err) {
      console.warn('Failed to persist photos in IndexedDB:', err);
      // Fallback: return temporary in-memory photo items
      return files.map((file, i) => ({
        id: `temp-${Date.now()}-${i}`,
        name: file.name,
        url: URL.createObjectURL(file),
        isLocalBlob: true,
      }));
    }
  }

  /**
   * Loads previously stored photos from IndexedDB if any exist
   */
  public static async loadSavedPhotos(): Promise<PhotoItem[]> {
    try {
      const db = await openDB();
      const records = await new Promise<StoredPhotoRecord[]>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });

      if (!records || records.length === 0) {
        return [];
      }

      // Convert stored Blobs into usable object URLs
      return records.map((rec) => ({
        id: rec.id,
        name: rec.name,
        url: URL.createObjectURL(rec.blob),
        isLocalBlob: true,
      }));
    } catch (err) {
      console.warn('Could not load saved photos from IndexedDB:', err);
      return [];
    }
  }

  /**
   * Clears all saved photos from storage
   */
  public static async clear(): Promise<void> {
    try {
      const db = await openDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.clear();
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      console.warn('Failed to clear photo storage:', err);
    }
  }
}
