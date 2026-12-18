import jsPDF from "jspdf";
import html2canvas from "html2canvas";

/**
 * Exports a DOM invoice template node to an A4 PDF with clean margins and automatic multi-page pagination.
 */
export async function exportInvoiceToPdf(element, filename = "invoice.pdf") {
  if (!element) {
    throw new Error("Invoice preview element not found.");
  }

  // Wait for fonts so PDF text renders cleanly with Inter
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#ffffff",
    logging: false,
    windowWidth: element.scrollWidth,
  });

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 10;
  const marginY = 10;
  const contentWidth = pageWidth - marginX * 2;
  const contentHeight = pageHeight - marginY * 2;

  const pxPerMm = canvas.width / contentWidth;
  const pageSlicePx = Math.floor(contentHeight * pxPerMm);

  let offsetY = 0;
  let pageIndex = 0;

  while (offsetY < canvas.height) {
    const sliceHeight = Math.min(pageSlicePx, canvas.height - offsetY);

    const pageCanvas = document.createElement("canvas");
    pageCanvas.width = canvas.width;
    pageCanvas.height = sliceHeight;

    const ctx = pageCanvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
    ctx.drawImage(
      canvas,
      0,
      offsetY,
      canvas.width,
      sliceHeight,
      0,
      0,
      canvas.width,
      sliceHeight
    );

    const sliceData = pageCanvas.toDataURL("image/png", 1.0);
    const sliceHeightMm = sliceHeight / pxPerMm;

    if (pageIndex > 0) {
      pdf.addPage();
    }

    pdf.addImage(sliceData, "PNG", marginX, marginY, contentWidth, sliceHeightMm);

    offsetY += sliceHeight;
    pageIndex += 1;
  }

  pdf.save(filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
}
