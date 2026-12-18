import type { Locale } from "@/i18n/routing";

export const cardLines = {
  "pt-PT": ["Hoje dei um nome", "ao que senti."],
  en: ["Today I gave what", "I felt a name."],
};

// Deliberately independent of the private word, strength and reflection.
export async function renderCard(canvas: HTMLCanvasElement, locale: Locale) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const theme = getComputedStyle(canvas);
  const colour = (name: string) => theme.getPropertyValue("--color-" + name);
  const font = theme.getPropertyValue("--font-lora") || "Georgia";
  await document.fonts.ready;
  ctx.fillStyle = colour("paper");
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = colour("clay");
  ctx.beginPath();
  ctx.arc(540, 407, 154, 0, Math.PI * 2);
  ctx.fill();
  // Three rolling hills framed by an arch.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(186, 98, 708, 576, [354, 354, 0, 0]);
  ctx.clip();
  for (const [name, path] of [
    ["accent-soft", "M180 445 Q470 300 905 600 V680 H180 Z"],
    ["accent", "M180 635 Q640 370 905 425 V680 H180 Z"],
    ["accent-strong", "M180 495 Q420 450 905 655 V680 H180 Z"],
  ]) {
    ctx.fillStyle = colour(name);
    ctx.fill(new Path2D(path));
  }
  ctx.restore();
  ctx.textAlign = "center";
  ctx.fillStyle = colour("ink");
  ctx.font = "88px " + font;
  cardLines[locale].forEach((line, i) => ctx.fillText(line, 540, 863 + i * 112, 945));
  ctx.fillStyle = colour("clay");
  ctx.fillRect(485, 1095, 110, 5);
  ctx.fillStyle = colour("accent-strong");
  ctx.font = "56px " + font;
  ctx.fillText("Mindwink", 540, 1220);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  return blob && new File([blob], "mindwink.png", { type: blob.type });
}

export async function shareCard(url: string, file: File | null, native = true) {
  if (native && navigator.share) {
    try {
      const data = file && navigator.canShare?.({ files: [file] }) ? { url, files: [file] } : { url };
      await navigator.share(data);
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "manual";
  }
}

export function download(file: File) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
