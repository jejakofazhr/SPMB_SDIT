import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import QRCode from 'qrcode';
import { STATUS_REGISTRY } from '#lib/config/status-registry';
import { SELECTION_TRACK_META } from '#lib/schemas/spmb.schema';
import type { NormalizedParentData } from '#lib/server/services/spmb.service';
import type { AcademicYear, Registration, RegistrationWave } from '#lib/types/database.types';
import { formatDateID } from '#lib/utils/format';

export interface ProofPdfParams {
  registration: Registration;
  parentData: NormalizedParentData;
  wave: RegistrationWave | null;
  academicYear: AcademicYear | null;
  schoolName: string;
  schoolAddress: string;
  verifyUrl: string;
  photoBytes?: Uint8Array | null;
  photoMimeType?: string | null;
  logoBytes?: Uint8Array | null;
  logoMimeType?: string | null;
}

// Sanitize text to WinAnsi-safe ASCII/Latin-1 characters supported by pdf-lib standard fonts.
function safeText(input: string | null | undefined, fallback = '-'): string {
  const val = (input ?? '').replace(/\s+/g, ' ').trim();
  if (!val) return fallback;
  return val.replace(/[^\x20-\xFF]/g, ' ');
}

export async function generateRegistrationProofPdf(params: ProofPdfParams): Promise<Uint8Array> {
  const { registration, parentData, wave, academicYear, schoolName, schoolAddress, verifyUrl } = params;

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const deepForest = rgb(0.039, 0.212, 0.173);
  const emerald = rgb(0.016, 0.471, 0.341);
  const amber = rgb(0.961, 0.62, 0.043);
  const ink = rgb(0.059, 0.114, 0.09);
  const muted = rgb(0.322, 0.388, 0.357);
  const border = rgb(0.863, 0.898, 0.878);
  const surface = rgb(0.957, 0.969, 0.961);
  const white = rgb(1, 1, 1);

  page.drawRectangle({ x: 0, y: height - 120, width, height: 120, color: deepForest });
  page.drawRectangle({ x: 0, y: height - 125, width, height: 5, color: amber });

  page.drawText('KARTU BUKTI PENDAFTARAN SPMB DARING', {
    x: 42,
    y: height - 44,
    size: 10,
    font: fontBold,
    color: amber
  });

  page.drawText(safeText(schoolName), {
    x: 42,
    y: height - 70,
    size: 20,
    font: fontBold,
    color: white
  });

  page.drawText(safeText(schoolAddress, 'Portal Resmi Penerimaan Murid Baru'), {
    x: 42,
    y: height - 92,
    size: 9.5,
    font: fontRegular,
    color: rgb(0.82, 0.94, 0.89)
  });

  if (params.logoBytes) {
    try {
      const embeddedLogo =
        params.logoMimeType === 'image/jpeg'
          ? await pdfDoc.embedJpg(params.logoBytes)
          : await pdfDoc.embedPng(params.logoBytes);
      const badgeSize = 62;
      const badgeX = width - 42 - badgeSize;
      const badgeY = height - 91;
      page.drawRectangle({
        x: badgeX,
        y: badgeY,
        width: badgeSize,
        height: badgeSize,
        color: white
      });
      page.drawImage(embeddedLogo, {
        x: badgeX + 5,
        y: badgeY + 5,
        width: badgeSize - 10,
        height: badgeSize - 10
      });
    } catch {
      // Skip header logo if stored asset is not PNG or JPEG.
    }
  }

  const regBoxY = height - 185;
  page.drawRectangle({
    x: 42,
    y: regBoxY,
    width: width - 84,
    height: 46,
    color: surface,
    borderColor: border,
    borderWidth: 1
  });

  page.drawText('NOMOR REGISTRASI', {
    x: 56,
    y: regBoxY + 28,
    size: 8,
    font: fontBold,
    color: muted
  });
  page.drawText(safeText(registration.registration_number), {
    x: 56,
    y: regBoxY + 11,
    size: 14,
    font: fontBold,
    color: emerald
  });

  const statusLabel = STATUS_REGISTRY[registration.status].label.toUpperCase();
  page.drawText('STATUS SAAT INI', {
    x: width - 210,
    y: regBoxY + 28,
    size: 8,
    font: fontBold,
    color: muted
  });
  page.drawText(safeText(statusLabel), {
    x: width - 210,
    y: regBoxY + 11,
    size: 11,
    font: fontBold,
    color: deepForest
  });

  const photoBoxX = 42;
  const photoBoxY = height - 340;
  const photoW = 104;
  const photoH = 134;

  page.drawRectangle({
    x: photoBoxX,
    y: photoBoxY,
    width: photoW,
    height: photoH,
    color: surface,
    borderColor: border,
    borderWidth: 1
  });

  let embeddedPhoto = false;
  if (params.photoBytes && params.photoMimeType) {
    try {
      const img =
        params.photoMimeType === 'image/png'
          ? await pdfDoc.embedPng(params.photoBytes)
          : params.photoMimeType === 'image/jpeg'
            ? await pdfDoc.embedJpg(params.photoBytes)
            : null;
      if (img) {
        page.drawImage(img, {
          x: photoBoxX + 2,
          y: photoBoxY + 2,
          width: photoW - 4,
          height: photoH - 4
        });
        embeddedPhoto = true;
      }
    } catch {
      embeddedPhoto = false;
    }
  }

  if (!embeddedPhoto) {
    page.drawText('PAS FOTO', {
      x: photoBoxX + 26,
      y: photoBoxY + 70,
      size: 9,
      font: fontBold,
      color: muted
    });
    page.drawText('3 x 4', {
      x: photoBoxX + 40,
      y: photoBoxY + 54,
      size: 9,
      font: fontRegular,
      color: muted
    });
  }

  const infoX = 166;
  let cursorY = height - 222;
  const summaryRows: Array<[string, string]> = [
    ['Nama Calon Siswa', safeText(registration.full_name)],
    ['NIK / NISN', `${safeText(registration.nik)} / ${safeText(registration.nisn)}`],
    [
      'Tempat, Tgl Lahir',
      `${safeText(registration.birth_place)}, ${
        registration.birth_date ? formatDateID(registration.birth_date) : '-'
      }`
    ],
    [
      'Jenis Kelamin',
      registration.gender === 'L' ? 'Laki-laki' : registration.gender === 'P' ? 'Perempuan' : '-'
    ],
    ['Tahun Ajaran', safeText(academicYear?.name)],
    ['Gelombang & Jalur', `${safeText(wave?.name)} (${SELECTION_TRACK_META[registration.track].label})`]
  ];

  for (const [label, value] of summaryRows) {
    page.drawText(label, { x: infoX, y: cursorY, size: 8.5, font: fontBold, color: muted });
    page.drawText(value.slice(0, 56), { x: infoX + 115, y: cursorY, size: 9.5, font: fontBold, color: ink });
    cursorY -= 21;
  }

  let sectionY = height - 380;
  page.drawLine({
    start: { x: 42, y: sectionY + 14 },
    end: { x: width - 42, y: sectionY + 14 },
    thickness: 1,
    color: border
  });

  page.drawText('DATA ORANG TUA, ALAMAT & ASAL SEKOLAH', {
    x: 42,
    y: sectionY - 4,
    size: 10,
    font: fontBold,
    color: emerald
  });

  sectionY -= 28;
  const detailRows: Array<[string, string]> = [
    ['Asal Sekolah', safeText(registration.previous_school)],
    ['Alamat Domisili', safeText(registration.address)],
    [
      'Wilayah',
      safeText(
        [registration.village, registration.district, registration.city, registration.province]
          .filter(Boolean)
          .join(', ')
      )
    ],
    [
      'Ayah Kandung',
      `${safeText(parentData.father.name)} (${safeText(parentData.father.phone)})`
    ],
    [
      'Ibu Kandung',
      `${safeText(parentData.mother.name)} (${safeText(parentData.mother.phone)})`
    ],
    [
      'Tanggal Kirim',
      registration.submitted_at ? formatDateID(registration.submitted_at) : formatDateID(registration.created_at)
    ]
  ];

  for (const [label, value] of detailRows) {
    page.drawText(label, { x: 42, y: sectionY, size: 9, font: fontBold, color: muted });
    page.drawText(value.slice(0, 74), { x: 166, y: sectionY, size: 9.5, font: fontRegular, color: ink });
    sectionY -= 22;
  }

  const qrBoxY = 120;
  page.drawRectangle({
    x: 42,
    y: qrBoxY,
    width: width - 84,
    height: 136,
    color: surface,
    borderColor: border,
    borderWidth: 1
  });

  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 240,
    margin: 1,
    color: { dark: '#0A362C', light: '#FFFFFF' }
  });
  const qrBase64 = qrDataUrl.split(',')[1] ?? '';
  const qrPng = await pdfDoc.embedPng(Buffer.from(qrBase64, 'base64'));
  page.drawImage(qrPng, { x: 56, y: qrBoxY + 14, width: 108, height: 108 });

  page.drawText('VERIFIKASI KEASLIAN KARTU (QR CODE)', {
    x: 182,
    y: qrBoxY + 102,
    size: 9.5,
    font: fontBold,
    color: deepForest
  });
  page.drawText('Pindai kode QR di samping menggunakan kamera ponsel untuk memeriksa', {
    x: 182,
    y: qrBoxY + 82,
    size: 9,
    font: fontRegular,
    color: muted
  });
  page.drawText('keaslian nomor registrasi dan status verifikasi terbaru secara daring.', {
    x: 182,
    y: qrBoxY + 68,
    size: 9,
    font: fontRegular,
    color: muted
  });
  page.drawText(safeText(verifyUrl).slice(0, 62), {
    x: 182,
    y: qrBoxY + 44,
    size: 8,
    font: fontBold,
    color: emerald
  });
  page.drawText(`Dicetak pada ${formatDateID(new Date())}`, {
    x: 182,
    y: qrBoxY + 22,
    size: 8,
    font: fontRegular,
    color: muted
  });

  page.drawText('Simpan kartu bukti ini dan tunjukkan kepada panitia SPMB saat daftar ulang.', {
    x: 42,
    y: 72,
    size: 8.5,
    font: fontRegular,
    color: muted
  });

  return pdfDoc.save();
}
