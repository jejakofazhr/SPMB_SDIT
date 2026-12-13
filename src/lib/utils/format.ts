const idDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric'
});

const idNumberFormatter = new Intl.NumberFormat('id-ID');

export function formatDateID(date: Date | string): string {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return '-';
  return idDateFormatter.format(parsed);
}

export function formatAgendaBadge(date: Date | string): { day: string; month: string } {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    return { day: '--', month: '---' };
  }
  return {
    day: String(parsed.getDate()).padStart(2, '0'),
    month: parsed.toLocaleDateString('id-ID', { month: 'short' }).toUpperCase()
  };
}

export function formatNumberID(value: number): string {
  return idNumberFormatter.format(value);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const normalized = phone.replace(/\D/g, '').replace(/^0/, '62');
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}


const spmbScheduleFormatter = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta'
});

export function formatSpmbSchedule(value: string): string {
  return spmbScheduleFormatter.format(new Date(value)) + ' WIB';
}
