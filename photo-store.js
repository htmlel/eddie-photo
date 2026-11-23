// Keeps the person's photos in this browser only; nothing is uploaded anywhere.
const open = () => new Promise((resolve, reject) => {
  const request = indexedDB.open('memory-album', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('photos', { keyPath: 'folio' });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

async function run(mode, work) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('photos', mode);
      const request = work(tx.objectStore('photos'));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export const savePhoto = (folio, { blob, ratio }) => run('readwrite', (store) => store.put({ folio, blob, ratio }));
export const deletePhoto = (folio) => run('readwrite', (store) => store.delete(folio));
export const loadPhotos = () => run('readonly', (store) => store.getAll());
