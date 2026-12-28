import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export interface ReportCardRow {
  subject: string;
  caScore: number;   // 0 - 40
  examScore: number; // 0 - 60
  remark?: string | null;
}

export interface ReportCardData {
  schoolName: string;
  studentName: string;
  studentCode?: string;
  className?: string;
  term: string;
  academicYear: string;
  rows: ReportCardRow[];
  generatedAt?: Date;
}

function hexToRgb(hex: string, fallback: [number, number, number]) {
  const clean = hex.trim();
  if (!/^#[0-9A-Fa-f]{6}$/.test(clean)) {
    return rgb(fallback[0], fallback[1], fallback[2]);
  }
  const r = parseInt(clean.slice(1, 3), 16) / 255;
  const g = parseInt(clean.slice(3, 5), 16) / 255;
  const b = parseInt(clean.slice(5, 7), 16) / 255;
  return rgb(r, g, b);
}

function sanitizeText(value: string, maxLength = 80): string {
  // Strip control characters and keep standard printable WinAnsi characters
  return value
    .replace(/[^\x20-\x7E]/g, "")
    .trim()
    .slice(0, maxLength);
}

function computeGrade(total: number): string {
  if (total >= 75) return "A";
  if (total >= 65) return "B";
  if (total >= 50) return "C";
  if (total >= 45) return "D";
  if (total >= 40) return "E";
  return "F";
}

export async function generateReportCardPdf(
  data: ReportCardData
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4 portrait
  const { width, height } = page.getSize();

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Palette matching your CSS variables
  const brand950 = hexToRgb(process.env.NEXT_PUBLIC_BRAND_950 ?? "#03045E", [0.012, 0.016, 0.369]);
  const brand700 = hexToRgb(process.env.NEXT_PUBLIC_BRAND_700 ?? "#0077B6", [0, 0.467, 0.714]);
  const brand300 = hexToRgb(process.env.NEXT_PUBLIC_BRAND_300 ?? "#90E0EF", [0.565, 0.878, 0.937]);
  const brand100 = hexToRgb(process.env.NEXT_PUBLIC_BRAND_100 ?? "#CAF0F8", [0.792, 0.941, 0.973]);
  const white = rgb(1, 1, 1);

  const margin = 48;
  const contentWidth = width - margin * 2;

  // Header Banner
  page.drawRectangle({
    x: 0,
    y: height - 108,
    width,
    height: 108,
    color: brand950,
  });

  page.drawText(sanitizeText(data.schoolName.toUpperCase(), 60), {
    x: margin,
    y: height - 54,
    size: 18,
    font: fontBold,
    color: white,
  });

  page.drawText("ACADEMIC REPORT CARD", {
    x: margin,
    y: height - 76,
    size: 11,
    font: fontRegular,
    color: brand300,
  });

  // Student Details Box
  let cursorY = height - 132;
  page.drawRectangle({
    x: margin,
    y: cursorY - 58,
    width: contentWidth,
    height: 62,
    color: brand100,
    borderColor: brand300,
    borderWidth: 1,
  });

  page.drawText(`Student: ${sanitizeText(data.studentName, 50)}`, {
    x: margin + 14,
    y: cursorY - 20,
    size: 10.5,
    font: fontBold,
    color: brand950,
  });

  page.drawText(`Term: ${sanitizeText(data.term, 30)}`, {
    x: width / 2 + 20,
    y: cursorY - 20,
    size: 10.5,
    font: fontRegular,
    color: brand950,
  });

  page.drawText(
    `Class: ${sanitizeText(data.className ?? "—", 30)}${
      data.studentCode ? `   |   ID: ${sanitizeText(data.studentCode, 20)}` : ""
    }`,
    {
      x: margin + 14,
      y: cursorY - 40,
      size: 10,
      font: fontRegular,
      color: brand700,
    }
  );

  page.drawText(`Session: ${sanitizeText(data.academicYear, 20)}`, {
    x: width / 2 + 20,
    y: cursorY - 40,
    size: 10,
    font: fontRegular,
    color: brand700,
  });

  // Table Header
  cursorY -= 92;
  const colX = {
    subject: margin + 10,
    ca: margin + 225,
    exam: margin + 285,
    total: margin + 345,
    grade: margin + 405,
    remark: margin + 455,
  };

  page.drawRectangle({
    x: margin,
    y: cursorY - 8,
    width: contentWidth,
    height: 26,
    color: brand700,
  });

  const headers: [string, number][] = [
    ["SUBJECT", colX.subject],
    ["CA (40)", colX.ca],
    ["EXAM (60)", colX.exam],
    ["TOTAL", colX.total],
    ["GRADE", colX.grade],
    ["REMARK", colX.remark],
  ];

  for (const [label, x] of headers) {
    page.drawText(label, {
      x,
      y: cursorY + 1,
      size: 8.5,
      font: fontBold,
      color: white,
    });
  }

  // Table Rows
  cursorY -= 26;
  let grandTotal = 0;

  for (let i = 0; i < data.rows.length; i++) {
    const row = data.rows[i];
    const ca = Math.max(0, Math.min(40, Number(row.caScore) || 0));
    const exam = Math.max(0, Math.min(60, Number(row.examScore) || 0));
    const total = ca + exam;
    const grade = computeGrade(total);
    grandTotal += total;

    if (i % 2 === 1) {
      page.drawRectangle({
        x: margin,
        y: cursorY - 7,
        width: contentWidth,
        height: 22,
        color: rgb(0.95, 0.98, 1),
      });
    }

    page.drawText(sanitizeText(row.subject, 32), {
      x: colX.subject,
      y: cursorY,
      size: 9.5,
      font: fontRegular,
      color: brand950,
    });

    page.drawText(String(ca), {
      x: colX.ca,
      y: cursorY,
      size: 9.5,
      font: fontRegular,
      color: brand950,
    });

    page.drawText(String(exam), {
      x: colX.exam,
      y: cursorY,
      size: 9.5,
      font: fontRegular,
      color: brand950,
    });

    page.drawText(String(total), {
      x: colX.total,
      y: cursorY,
      size: 9.5,
      font: fontBold,
      color: brand950,
    });

    page.drawText(grade, {
      x: colX.grade,
      y: cursorY,
      size: 9.5,
      font: fontBold,
      color: brand700,
    });

    page.drawText(sanitizeText(row.remark ?? "—", 14), {
      x: colX.remark,
      y: cursorY,
      size: 8.5,
      font: fontRegular,
      color: brand700,
    });

    // Bottom hairline
    page.drawLine({
      start: { x: margin, y: cursorY - 7 },
      end: { x: margin + contentWidth, y: cursorY - 7 },
      thickness: 0.5,
      color: brand300,
    });

    cursorY -= 22;
    if (cursorY < 110) break; // Guard against overflowing the A4 footer
  }

  // Summary Footer
  const average =
    data.rows.length > 0 ? (grandTotal / data.rows.length).toFixed(1) : "0.0";

  cursorY -= 16;
  page.drawRectangle({
    x: margin,
    y: cursorY - 12,
    width: contentWidth,
    height: 30,
    color: brand100,
    borderColor: brand300,
    borderWidth: 1,
  });

  page.drawText(
    `Total Score: ${grandTotal} / ${data.rows.length * 100}     |     Average: ${average}%     |     Overall Grade: ${computeGrade(Number(average))}`,
    {
      x: margin + 14,
      y: cursorY - 1,
      size: 10,
      font: fontBold,
      color: brand950,
    }
  );

  // Generated Timestamp
  const issuedDate = (data.generatedAt ?? new Date()).toISOString().split("T")[0];
  page.drawText(`Issued on: ${issuedDate}`, {
    x: margin,
    y: 42,
    size: 8.5,
    font: fontRegular,
    color: brand700,
  });

  page.drawText("Official School Portal Copy", {
    x: width - margin - 125,
    y: 42,
    size: 8.5,
    font: fontRegular,
    color: brand700,
  });

  return pdfDoc.save();
}
