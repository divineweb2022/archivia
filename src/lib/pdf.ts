import { PDFDocument } from "pdf-lib";

export async function mergePdfFiles(files: File[]): Promise<File> {
  if (files.length < 2) {
    throw new Error("Sélectionnez au moins deux fichiers PDF à fusionner.");
  }

  const mergedPdf = await PDFDocument.create();
  for (const file of files) {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      throw new Error(`« ${file.name} » n’est pas un fichier PDF.`);
    }

    const sourcePdf = await PDFDocument.load(await file.arrayBuffer());
    const pages = await mergedPdf.copyPages(sourcePdf, sourcePdf.getPageIndices());
    pages.forEach((page) => mergedPdf.addPage(page));
  }

  const savedPdf = await mergedPdf.save();
  const bytes = new ArrayBuffer(savedPdf.byteLength);
  new Uint8Array(bytes).set(savedPdf);
  return new File([bytes], "document-fusionne.pdf", { type: "application/pdf" });
}
