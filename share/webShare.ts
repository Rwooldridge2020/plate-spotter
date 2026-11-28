// Web-only map image capture and sharing, used by App's Share Map.
// Native platforms use react-native-view-shot and expo-sharing instead.
// Everything here runs on-device; the only fetch reads the map's own
// bundled pattern images.

/** Reads a Blob as a data URL (web-only helper). */
function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Loads an image element from a URL and waits for it (web-only). */
function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("share image failed to load"));
    image.src = src;
  });
}

/**
 * Web-only map capture. view-shot's web backend (html2canvas) drops
 * SVG <pattern> fills, so a themed map exported as a blank outline.
 * Instead, the PNG is built from the map's own live SVG: the node is
 * cloned, its pattern images are inlined as data URIs (an SVG used as
 * an <img> may not load external resources), and the clone is drawn
 * to a canvas over a white background with the stats footer band
 * drawn below it — the same composition the native capture produces
 * with the footer View. Only called when Platform.OS === "web".
 */
export async function captureMapImageOnWeb(
  container: unknown,
  footerText: string
): Promise<File> {
  const root = container as HTMLElement | null;
  const svg = root?.querySelector("svg");
  if (!svg) {
    throw new Error("map SVG not found");
  }
  const rect = svg.getBoundingClientRect();
  const scale = 2;
  const width = Math.max(1, Math.round(rect.width * scale));
  const mapHeight = Math.max(1, Math.round(rect.height * scale));
  const footerHeight = Math.round(width * 0.11);

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(mapHeight));
  for (const image of Array.from(clone.querySelectorAll("image"))) {
    const href =
      image.getAttribute("href") ?? image.getAttribute("xlink:href");
    if (href && !href.startsWith("data:")) {
      const blob = await (await fetch(href)).blob();
      const dataUrl = await blobToDataUrl(blob);
      image.setAttribute("href", dataUrl);
      image.removeAttribute("xlink:href");
    }
  }

  const svgUrl = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(clone)], {
      type: "image/svg+xml;charset=utf-8",
    })
  );
  try {
    const drawn = await loadImageElement(svgUrl);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = mapHeight + footerHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("canvas is not available");
    }
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(drawn, 0, 0, width, mapHeight);
    ctx.fillStyle = "#CCCCCC";
    ctx.fillRect(0, mapHeight, canvas.width, Math.max(1, scale));
    ctx.fillStyle = "#333333";
    ctx.font = `bold ${Math.round(width * 0.04)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(footerText, canvas.width / 2, mapHeight + footerHeight / 2);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png")
    );
    if (!blob) {
      throw new Error("canvas produced no image");
    }
    return new File([blob], "plate-spotter-map.png", { type: "image/png" });
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

/**
 * Web-only image sharing. expo-sharing cannot share files on web (its
 * shareAsync passes the image to navigator.share as a `url`, which
 * browsers reject), so the PNG File is shared through the Web Share
 * API. Where the browser cannot share files (older Safari, some
 * desktops), the image is handed over as a download instead — still
 * an image, never a text share.
 */
export async function shareFileOnWeb(file: File): Promise<void> {
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Plate Spotter map" });
    } catch (error) {
      // The user dismissing the share sheet is not a failure.
      if (error instanceof Error && error.name === "AbortError") return;
      throw error;
    }
    return;
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "plate-spotter-map.png";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
