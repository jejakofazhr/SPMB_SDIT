import type { Agenda } from '#lib/types/database.types';

function formatIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildAgendaIcs(agenda: Agenda, schoolName: string): string {
  const start = new Date(agenda.start_at);
  const end = agenda.end_at ? new Date(agenda.end_at) : new Date(start.getTime() + 2 * 60 * 60 * 1000);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${escapeIcsText(schoolName)}//Agenda Sekolah//ID`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${agenda.id}@sdit-insan-mulia`,
    `DTSTAMP:${formatIcsUtc(new Date())}`,
    `DTSTART:${formatIcsUtc(start)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(agenda.title)}`,
    agenda.location ? `LOCATION:${escapeIcsText(agenda.location)}` : '',
    agenda.description ? `DESCRIPTION:${escapeIcsText(agenda.description)}` : '',
    'END:VEVENT',
    'END:VCALENDAR'
  ].filter(Boolean);

  return `${lines.join('\r\n')}\r\n`;
}

export function buildGoogleCalendarUrl(agenda: Agenda): string {
  const start = new Date(agenda.start_at);
  const end = agenda.end_at ? new Date(agenda.end_at) : new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: agenda.title,
    dates: `${formatIcsUtc(start)}/${formatIcsUtc(end)}`,
    details: agenda.description ?? '',
    location: agenda.location ?? ''
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
