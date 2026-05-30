/**
 * Compress an image File and return a base64 data URL.
 * Uses a canvas to resize and re-encode as JPEG.
 *
 * @param {File} file        - The input image file
 * @param {number} maxWidth  - Max width in px (default 400 for avatars)
 * @param {number} quality   - JPEG quality 0-1 (default 0.75)
 * @returns {Promise<string>} - base64 data URL  e.g. "data:image/jpeg;base64,..."
 */
export function compressImage(file, maxWidth = 400, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);

      // Calculate new dimensions keeping aspect ratio
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);

      const base64 = canvas.toDataURL("image/jpeg", quality);

      // Rough size check — Firestore doc limit is 1MB
      const sizeKB = Math.round((base64.length * 3) / 4 / 1024);
      if (sizeKB > 900) {
        reject(
          new Error(
            `Compressed image is still too large (${sizeKB}KB). Please use a smaller image.`,
          ),
        );
        return;
      }

      resolve(base64);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load image"));
    };

    img.src = url;
  });
}

/**
 * Compress specifically for profile/cover photos.
 * Avatar: 200px wide, quality 0.7  → typically 10–40KB
 * Cover:  800px wide, quality 0.75 → typically 40–120KB
 */
export const compressAvatar = (file) => compressImage(file, 200, 0.7);
export const compressCover = (file) => compressImage(file, 800, 0.75);

/**
 * Compress post images — 900px wide, quality 0.78
 * Keeps them under ~200KB for inline Firestore storage.
 */
export const compressPostImage = (file) => compressImage(file, 900, 0.78);
