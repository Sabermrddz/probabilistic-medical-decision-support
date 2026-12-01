/** Browser-side file exports: text downloads, PNG and multi-page PDF reports. */

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(filename: string, text: string, mime = "text/plain"): void {
  downloadBlob(new Blob([text], { type: `${mime};charset=utf-8` }), filename);
}

async function snapshot(node: HTMLElement): Promise<string> {
  const { toPng } = await import("html-to-image");
  return toPng(node, {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: "#F4F9FF",
    filter: (n) => !(n instanceof HTMLElement && n.dataset.exportSkip !== undefined),
  });
}

export async function exportNodeToPng(node: HTMLElement, filename: string): Promise<void> {
  const dataUrl = await snapshot(node);
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function exportNodeToPdf(node: HTMLElement, filename: string): Promise<void> {
  const [dataUrl, { jsPDF }] = await Promise.all([snapshot(node), import("jspdf")]);
  const w = node.scrollWidth;
  const h = node.scrollHeight;
  const pageH = Math.round(w * 1.414);
  const pages = Math.max(1, Math.ceil(h / pageH));
  const pdf = new jsPDF({ orientation: "portrait", unit: "px", format: [w, pageH], hotfixes: ["px_scaling"] });
  for (let i = 0; i < pages; i++) {
    if (i > 0) pdf.addPage([w, pageH], "portrait");
    pdf.addImage(dataUrl, "PNG", 0, -i * pageH, w, h);
  }
  pdf.save(filename);
}
