//Helper to create an Image element from URL
const createImage = (url) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", (error) => reject(error));
    image.setAttribute("crossOrigin", "anonymous");
    image.src = url;
  });

/**
 * Crops and Resizes an image file using HTML Canvas
 * @param {string} imageSrc - Object URL of the selected image
 * @param {object} pixelCrop - Coordinates { x, y, width, height }
 * @param {string} fileName - Original file name
 * @param {number} outputSize - Target square size (default 800px)
 * @returns {Promise<File>} - Cropped and resized image file
 */
export default async function getCroppedImg(
  imageSrc,
  pixelCrop,
  fileName = "cropped-product.jpeg",
  outputSize = 800,
) {
  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Canvas 2D context not available");
  }

  // Set target resolution (800x800 for crisp luxury watch display)
  canvas.width = outputSize;
  canvas.height = outputSize;

  // Draw cropped and scaled image onto canvas
  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    outputSize,
    outputSize,
  );

  // Convert canvas to File object for FormData upload
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Canvas is empty"));
          return;
        }
        const file = new File([blob], fileName, { type: "image/jpeg" });
        resolve(file);
      },
      "image/jpeg",
      0.9, // 90% quality for optimal size & sharpness
    );
  });
}
