/**
 * Photos. A picture is shrunk on the phone (longest side 1280 pixels, JPEG) so it is
 * about 200 KB, then kept in IndexedDB until the Sheet has it. IndexedDB is built into
 * the browser. It holds pictures that localStorage cannot.
 */

const DB_NAME = "pit-photos";
const STORE = "photos";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  // Some iPhones leave the browser storage hanging. Give up after 10 seconds
  // with a message, so the screen never just sits there.
  const limit = new Promise<never>((_, reject) =>
    setTimeout(
      () => reject(new Error("the phone took too long to store the photo")),
      10_000,
    ),
  );
  const job = (async () => {
    const db = await open();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = work(tx.objectStore(STORE));
      tx.oncomplete = () => {
        db.close();
        resolve(req.result);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error("storage error"));
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error ?? new Error("storage was stopped"));
      };
    });
  })();
  return Promise.race([job, limit]);
}

export const putPhoto = (key: string, blob: Blob) =>
  run("readwrite", (s) => s.put(blob, key));
export const getPhoto = (key: string) =>
  run<Blob | undefined>("readonly", (s) => s.get(key));
export const deletePhoto = (key: string) =>
  run("readwrite", (s) => s.delete(key));

export const draftKey = (slot: number) => `draft:${slot}`;
export const pathKey = (recordId: string, index: number) =>
  `path:${recordId}:${index}`;
export const tilesKey = (recordId: string) => `tiles:${recordId}`;
export const recordKey = (recordId: string, slot: number) =>
  `rec:${recordId}:${slot}`;

/**
 * Reads a picture in whichever way the browser allows. An iPhone can give a picture in
 * a format that one method refuses, so three ways are tried in turn:
 * 1. an image element (the browser turns the picture the right way up by itself),
 * 2. createImageBitmap with the turn-the-right-way-up option,
 * 3. createImageBitmap with no options.
 * If all three fail, the message lists what each one said.
 */
async function decode(
  file: Blob,
): Promise<{ source: CanvasImageSource; width: number; height: number }> {
  const reasons: string[] = [];
  try {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = () => reject(new Error("the browser could not open it"));
        i.src = url;
      });
      if (img.naturalWidth > 0) {
        return {
          source: img,
          width: img.naturalWidth,
          height: img.naturalHeight,
        };
      }
      reasons.push("image: size 0");
    } finally {
      // Kept until the picture is drawn, so only released for the failed case.
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    }
  } catch (e) {
    reasons.push(`image: ${(e as Error).message}`);
  }
  if (typeof createImageBitmap === "function") {
    for (const options of [
      { imageOrientation: "from-image" as const },
      undefined,
    ]) {
      try {
        const bitmap = await createImageBitmap(file, options);
        return { source: bitmap, width: bitmap.width, height: bitmap.height };
      } catch (e) {
        reasons.push(`bitmap: ${(e as Error).message}`);
      }
    }
  }
  throw new Error(
    `reading the picture failed (${reasons.join("; ")}). Type: ${file.type || "unknown"}`,
  );
}

/** Shrinks a picture from the camera to a JPEG that is small enough to send. */
export async function shrink(file: Blob): Promise<Blob> {
  const MAX = 1280;
  const { source, width, height } = await decode(file);
  const scale = Math.min(1, MAX / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("drawing: no canvas");
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  // Try 0.7 first. If still big (over about 600 KB), try lower.
  for (const quality of [0.7, 0.55, 0.4]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (blob && blob.size <= 600_000) return blob;
    if (blob && quality === 0.4) return blob;
  }
  throw new Error("Could not shrink the picture");
}

/** The picture as base64 text (no data: prefix), for sending. */
export function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result);
      resolve(text.slice(text.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
