const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
});

const editionFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});

export function formatDate(value: string): string {
  return dateFormatter.format(new Date(value));
}

// "Edisi Selasa, 1 Desember 2026": today's date as a newspaper edition line.
export function editionLine(date = new Date()): string {
  return `Edisi ${editionFormatter.format(date)}`;
}
