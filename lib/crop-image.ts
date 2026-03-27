export type CropArea = {
  width: number;
  height: number;
  x: number;
  y: number;
};

function createImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", (error) => reject(error));
    image.crossOrigin = "anonymous";
    image.src = source;
  });
}

export async function getCroppedAvatarBlob(imageSource: string, cropArea?: CropArea) {
  const image = await createImage(imageSource);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas is not available.");
  }

  const sourceWidth = cropArea?.width ?? Math.min(image.naturalWidth || image.width, image.naturalHeight || image.height);
  const sourceHeight = cropArea?.height ?? sourceWidth;
  const sourceX = cropArea?.x ?? Math.max(0, Math.round(((image.naturalWidth || image.width) - sourceWidth) / 2));
  const sourceY = cropArea?.y ?? Math.max(0, Math.round(((image.naturalHeight || image.height) - sourceHeight) / 2));
  const size = Math.min(sourceWidth, sourceHeight);

  canvas.width = size;
  canvas.height = size;

  context.beginPath();
  context.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2, true);
  context.closePath();
  context.clip();

  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    size,
    size,
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Unable to prepare the cropped image."));
        return;
      }
      resolve(blob);
    }, "image/jpeg", 0.92);
  });
}
