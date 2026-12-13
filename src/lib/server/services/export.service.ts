import ExcelJS from 'exceljs';
import { STATUS_REGISTRY } from '#lib/config/status-registry';
import { SELECTION_TRACK_META } from '#lib/schemas/spmb.schema';
import { normalizeParentData } from '#lib/server/services/spmb.service';
import type { Registration } from '#lib/types/database.types';
import { formatDateID } from '#lib/utils/format';

export interface ExportRowContext {
  registrations: Registration[];
  yearName: string;
  waveNameById: Record<string, string>;
}

// Neutralize leading spreadsheet formula characters to prevent CSV/Excel formula injection.
function neutralizeCell(value: string | null | undefined): string {
  const str = (value ?? '').replace(/\r?\n/g, ' ').trim();
  if (!str) return '';
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

function buildFlatRows(ctx: ExportRowContext) {
  return ctx.registrations.map((reg, idx) => {
    const parent = normalizeParentData(reg.parent_data);
    return {
      no: idx + 1,
      registration_number: neutralizeCell(reg.registration_number),
      full_name: neutralizeCell(reg.full_name),
      nik: neutralizeCell(reg.nik),
      nisn: neutralizeCell(reg.nisn),
      gender: reg.gender === 'L' ? 'Laki-laki' : reg.gender === 'P' ? 'Perempuan' : '-',
      birth: neutralizeCell(
        `${reg.birth_place || '-'}, ${reg.birth_date ? formatDateID(reg.birth_date) : '-'}`
      ),
      year: neutralizeCell(ctx.yearName),
      wave: neutralizeCell(ctx.waveNameById[reg.wave_id] ?? '-'),
      track: SELECTION_TRACK_META[reg.track].label,
      status: STATUS_REGISTRY[reg.status].label,
      previous_school: neutralizeCell(reg.previous_school),
      father_name: neutralizeCell(parent.father.name),
      father_phone: neutralizeCell(parent.father.phone),
      mother_name: neutralizeCell(parent.mother.name),
      address: neutralizeCell(reg.address),
      submitted_at: reg.submitted_at ? formatDateID(reg.submitted_at) : formatDateID(reg.created_at)
    };
  });
}

const COLUMNS = [
  { header: 'No', key: 'no', width: 6 },
  { header: 'No. Registrasi', key: 'registration_number', width: 20 },
  { header: 'Nama Lengkap', key: 'full_name', width: 26 },
  { header: 'NIK', key: 'nik', width: 20 },
  { header: 'NISN', key: 'nisn', width: 15 },
  { header: 'Jenis Kelamin', key: 'gender', width: 14 },
  { header: 'Tempat, Tgl Lahir', key: 'birth', width: 26 },
  { header: 'Tahun Ajaran', key: 'year', width: 18 },
  { header: 'Gelombang', key: 'wave', width: 16 },
  { header: 'Jalur', key: 'track', width: 14 },
  { header: 'Status', key: 'status', width: 20 },
  { header: 'Asal Sekolah', key: 'previous_school', width: 24 },
  { header: 'Nama Ayah', key: 'father_name', width: 22 },
  { header: 'WA Ayah', key: 'father_phone', width: 18 },
  { header: 'Nama Ibu', key: 'mother_name', width: 22 },
  { header: 'Alamat', key: 'address', width: 34 },
  { header: 'Tanggal Daftar', key: 'submitted_at', width: 18 }
] as const;

export async function generateSpmbExcelBuffer(ctx: ExportRowContext): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Portal SPMB SDIT Insan Mulia Banyumas';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Pendaftar SPMB');
  sheet.columns = COLUMNS.map((c) => ({ header: c.header, key: c.key, width: c.width }));

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0A362C' }
  };
  headerRow.height = 24;

  for (const row of buildFlatRows(ctx)) {
    sheet.addRow(row);
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

function escapeCsvField(val: string | number): string {
  const str = String(val);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateSpmbCsvString(ctx: ExportRowContext): string {
  const headerLine = COLUMNS.map((c) => escapeCsvField(c.header)).join(',');
  const dataLines = buildFlatRows(ctx).map((row) =>
    COLUMNS.map((c) => escapeCsvField(row[c.key])).join(',')
  );
  // Prepend UTF-8 BOM so Microsoft Excel on Windows displays Indonesian characters cleanly.
  return `\uFEFF${[headerLine, ...dataLines].join('\r\n')}\r\n`;
}
