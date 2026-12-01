import { Icon } from './Icon';

// Same rules the API enforces: at least 8 characters, upper and lower case, and a number.
export const PASSWORD_RULES = [
  { label: 'Minimal 8 karakter', test: (value: string) => value.length >= 8 },
  { label: 'Huruf besar dan huruf kecil', test: (value: string) => /[a-z]/.test(value) && /[A-Z]/.test(value) },
  { label: 'Mengandung angka', test: (value: string) => /\d/.test(value) },
  { label: 'Simbol (disarankan)', test: (value: string) => /[^A-Za-z0-9]/.test(value), optional: true },
] as const;

export function passwordMeetsRules(value: string): boolean {
  return PASSWORD_RULES.every((rule) => ('optional' in rule && rule.optional) || rule.test(value));
}

const LEVELS = [
  { label: 'Sangat lemah', tone: 'progress-error', text: 'text-error' },
  { label: 'Lemah', tone: 'progress-error', text: 'text-error' },
  { label: 'Cukup', tone: 'progress-warning', text: 'text-warning' },
  { label: 'Kuat', tone: 'progress-success', text: 'text-success' },
  { label: 'Sangat kuat', tone: 'progress-success', text: 'text-success' },
] as const;

function score(value: string): number {
  if (!value) return 0;
  let points = PASSWORD_RULES.filter((rule) => rule.test(value)).length;
  if (value.length >= 12) points += 1;
  return Math.min(points, 4);
}

export function PasswordStrength({ value }: { value: string }) {
  const level = LEVELS[score(value)]!;
  const percent = value ? (score(value) / 4) * 100 : 0;

  return (
    <div className="space-y-2" aria-live="polite">
      <div className="flex items-center gap-3">
        <progress className={`progress h-1.5 flex-1 transition-all ${level.tone}`} value={percent} max={100} aria-label="Kekuatan kata sandi" />
        <span className={`w-20 text-right text-xs font-medium ${value ? level.text : 'text-base-content/40'}`}>{value ? level.label : 'Belum diisi'}</span>
      </div>
      <ul className="grid gap-1 text-xs sm:grid-cols-2">
        {PASSWORD_RULES.map((rule) => {
          const met = rule.test(value);
          return (
            <li key={rule.label} className={`flex items-center gap-1.5 transition-colors ${met ? 'text-success' : 'text-base-content/55'}`}>
              <span className={`grid size-4 place-items-center rounded-full ${met ? 'bg-success text-success-content' : 'border border-base-300'}`}>
                {met && <Icon name="check" className="size-3" />}
              </span>
              {rule.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
