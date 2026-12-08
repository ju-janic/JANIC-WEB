import fs from "fs";
import path from "path";
import QRCode from "qrcode";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, PDFFont, PDFImage, PDFPage, StandardFonts, degrees, rgb } from "pdf-lib";
import type { Prisma } from "@prisma/client";
import { CERTIFICATE_CONFIG as C, verifyUrl } from "./config";

export type ParticipantWithInternship = Prisma.InternshipParticipantGetPayload<{
  include: { internship: true };
}>;

const W = 841.89;
const H = 595.28;
const PANEL_W = 250;
const CX = PANEL_W + (W - PANEL_W) / 2;

const PANEL = rgb(0.047, 0.176, 0.549);
const INK = rgb(0.07, 0.1, 0.3);
const BLUE = rgb(0.1, 0.38, 0.88);
const GRAY = rgb(0.38, 0.42, 0.52);
const LIGHT = rgb(0.5, 0.65, 1);
const WHITE = rgb(1, 1, 1);

const clean = (s: string) =>
  s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");

const fmtLong = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const fmtShort = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function readPublic(...segments: string[]): Uint8Array | null {
  try {
    const file = path.join(process.cwd(), "public", ...segments);
    return fs.existsSync(file) ? fs.readFileSync(file) : null;
  } catch {
    return null;
  }
}

function readFont(pkg: string, file: string): Uint8Array | null {
  try {
    const p = path.join(process.cwd(), "node_modules", "@fontsource", pkg, "files", file);
    return fs.existsSync(p) ? fs.readFileSync(p) : null;
  } catch {
    return null;
  }
}

async function loadFont(doc: PDFDocument, bytes: Uint8Array | null, fallback: StandardFonts): Promise<PDFFont> {
  if (bytes) {
    try {
      return await doc.embedFont(bytes, { subset: true });
    } catch {
      /* fall through */
    }
  }
  return doc.embedFont(fallback);
}

async function tryEmbed(doc: PDFDocument, bytes: Uint8Array | null): Promise<PDFImage | null> {
  if (!bytes) return null;
  try {
    return await doc.embedPng(bytes);
  } catch {
    try {
      return await doc.embedJpg(bytes);
    } catch {
      return null;
    }
  }
}

async function fitImage(doc: PDFDocument, bytes: Uint8Array | null, maxW: number, maxH: number) {
  const img = await tryEmbed(doc, bytes);
  if (!img) return null;
  const s = Math.min(maxW / img.width, maxH / img.height);
  return { img, w: img.width * s, h: img.height * s };
}

function centered(page: PDFPage, text: string, cx: number, y: number, font: PDFFont, size: number, color = INK) {
  const t = clean(text);
  page.drawText(t, { x: cx - font.widthOfTextAtSize(t, size) / 2, y, size, font, color });
}

function spaced(
  page: PDFPage,
  text: string,
  cx: number,
  y: number,
  font: PDFFont,
  size: number,
  color: ReturnType<typeof rgb>,
  tracking: number
) {
  const chars = [...clean(text)];
  const widths = chars.map((ch) => font.widthOfTextAtSize(ch, size));
  const total = widths.reduce((a, b) => a + b, 0) + tracking * (chars.length - 1);
  let x = cx - total / 2;
  chars.forEach((ch, i) => {
    page.drawText(ch, { x, y, size, font, color });
    x += widths[i] + tracking;
  });
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = clean(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(test, size) > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function diamond(page: PDFPage, cx: number, cy: number, d: number) {
  page.drawSquare({ x: cx, y: cy - d, size: d * Math.SQRT2, rotate: degrees(45), color: BLUE });
}

function drawPanel(page: PDFPage) {
  page.drawRectangle({ x: 0, y: 0, width: PANEL_W, height: H, color: PANEL });
  const step = 40;
  for (let row = 0, y = 26; y < H - 12; y += step, row++) {
    for (let x = 24 + (row % 2) * (step / 2); x < PANEL_W - 10; x += step) {
      page.drawCircle({ x, y, size: 8, borderColor: LIGHT, borderWidth: 1.2, borderOpacity: 0.22 });
      page.drawLine({ start: { x, y: y - 3 }, end: { x, y: y + 3.5 }, thickness: 1.2, color: LIGHT, opacity: 0.22 });
      page.drawCircle({ x, y: y + 5.5, size: 0.9, color: LIGHT, opacity: 0.22 });
    }
  }
}

export async function buildCertificatePdf(
  p: ParticipantWithInternship,
  summary?: string | null
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(`Certificate - ${clean(p.fullName)}`);
  doc.setAuthor("JANIC");
  const page = doc.addPage([W, H]);

  const cinzel700 = await loadFont(doc, readFont("cinzel", "cinzel-latin-700-normal.woff"), StandardFonts.TimesRomanBold);
  const cinzel600 = await loadFont(doc, readFont("cinzel", "cinzel-latin-600-normal.woff"), StandardFonts.TimesRomanBold);
  const mont500 = await loadFont(doc, readFont("montserrat", "montserrat-latin-500-normal.woff"), StandardFonts.Helvetica);
  const mont600 = await loadFont(doc, readFont("montserrat", "montserrat-latin-600-normal.woff"), StandardFonts.HelveticaBold);
  const mont700 = await loadFont(doc, readFont("montserrat", "montserrat-latin-700-normal.woff"), StandardFonts.HelveticaBold);

  // ---- Background ----
  const template = await tryEmbed(doc, readPublic(...C.templateFile.split("/")));
  if (template) {
    page.drawImage(template, { x: 0, y: 0, width: W, height: H });
  } else {
    drawPanel(page);
    page.drawRectangle({ x: 0, y: H - 9, width: W, height: 9, color: PANEL });
    page.drawRectangle({ x: 0, y: 0, width: W, height: 9, color: PANEL });

    const top = await fitImage(doc, readPublic("images", C.topLogoFile), 200, 50);
    if (top) page.drawImage(top.img, { x: CX - top.w / 2, y: H - 46 - top.h, width: top.w, height: top.h });

    const bottom = await fitImage(doc, readPublic("images", C.bottomLogoFile), 150, 46);
    if (bottom) page.drawImage(bottom.img, { x: CX - bottom.w / 2, y: 62, width: bottom.w, height: bottom.h });
  }

  // ---- Title ----
  spaced(page, C.title, CX, H - 215, cinzel700, 42, INK, 2);
  spaced(page, C.subtitle, CX, H - 240, mont600, 12, BLUE, 4);
  spaced(page, C.presentedTo, CX, H - 285, mont500, 8.5, GRAY, 1.4);

  // ---- Name ----
  const name = clean(p.fullName);
  let nameSize = 32;
  while (cinzel600.widthOfTextAtSize(name, nameSize) > 380 && nameSize > 16) nameSize -= 1;
  centered(page, name, CX, H - 325, cinzel600, nameSize, INK);

  page.drawLine({ start: { x: CX - 185, y: H - 338 }, end: { x: CX + 185, y: H - 338 }, thickness: 1, color: BLUE });
  diamond(page, CX - 185, H - 338, 3.5);
  diamond(page, CX + 185, H - 338, 3.5);

  // ---- Thank you line ----
  const thanks = clean(C.thanks);
  const wA = mont500.widthOfTextAtSize(thanks, 10);
  const wB = mont700.widthOfTextAtSize(C.brand, 10);
  const startX = CX - (wA + wB) / 2;
  page.drawText(thanks, { x: startX, y: H - 362, size: 10, font: mont500, color: GRAY });
  page.drawText(C.brand, { x: startX + wA, y: H - 362, size: 10, font: mont700, color: BLUE });

  // ---- Internship + project line ----
  const start = p.internship.startDate ? new Date(p.internship.startDate) : null;
  const end = p.internship.endDate ? new Date(p.internship.endDate) : null;
  let internshipText = `for successfully completing the ${p.internship.title}`;
  if (start && end) internshipText += ` (${fmtShort(start)} - ${fmtShort(end)})`;

  let y = H - 384;
  for (const line of wrap(internshipText, mont500, 9.5, 430)) {
    centered(page, line, CX, y, mont500, 9.5, GRAY);
    y -= 13;
  }
  if (p.projectTitle) {
    y -= 4;
    for (const line of wrap(`Project: ${p.projectTitle}`, mont600, 9.5, 430)) {
      centered(page, line, CX, y, mont600, 9.5, INK);
      y -= 13;
    }
    if (p.category) {
      centered(page, `Category: ${p.category}`, CX, y, mont600, 8.5, BLUE);
      y -= 13;
    }
    if (summary && summary.trim()) {
      let about = clean(summary).replace(/\s+/g, " ").trim();
      if (about.length > 240) {
        const cut = about.slice(0, 240);
        const sp = cut.lastIndexOf(" ");
        about = (sp > 120 ? cut.slice(0, sp) : cut).replace(/[,.;:\s]+$/, "") + "...";
      }
      y -= 2;
      for (const line of wrap(about, mont500, 8.5, 430).slice(0, 3)) {
        if (y < 122) break;
        centered(page, line, CX, y, mont500, 8.5, GRAY);
        y -= 11.5;
      }
    }
  }

  // ---- DATE (left) ----
  const dateCx = PANEL_W + 100;
  centered(page, fmtLong(new Date(p.issuedAt)), dateCx, 86, mont500, 10, INK);
  page.drawLine({ start: { x: dateCx - 62, y: 80 }, end: { x: dateCx + 62, y: 80 }, thickness: 0.9, color: INK });
  spaced(page, "DATE", dateCx, 66, cinzel600, 9, INK, 1.5);

  // ---- DIRECTOR (right) ----
  const dirCx = W - 100;
  const sig = await fitImage(doc, readPublic("certificates", C.director.image), 110, 38);
  if (sig) page.drawImage(sig.img, { x: dirCx - sig.w / 2, y: 82, width: sig.w, height: sig.h });
  page.drawLine({ start: { x: dirCx - 62, y: 80 }, end: { x: dirCx + 62, y: 80 }, thickness: 0.9, color: INK });
  spaced(page, C.director.label, dirCx, 66, cinzel600, 9, INK, 1.5);
  if (C.director.name) centered(page, C.director.name, dirCx, 54, mont600, 8, INK);

  // ---- QR + certificate number (left panel) ----
  const url = verifyUrl(p.certificateCode);
  const qr = await QRCode.toBuffer(url, { margin: 1, width: 300, errorCorrectionLevel: "M" });
  const qrImg = await doc.embedPng(qr);
  const boxX = (PANEL_W - 84) / 2;
  page.drawRectangle({ x: boxX, y: 70, width: 84, height: 84, color: WHITE });
  page.drawImage(qrImg, { x: boxX + 6, y: 76, width: 72, height: 72 });
  spaced(page, "SCAN TO VERIFY", PANEL_W / 2, 56, mont600, 6.5, WHITE, 1.2);
  centered(page, p.certificateCode, PANEL_W / 2, 44, mont500, 7, WHITE);

  return doc.save();
}
