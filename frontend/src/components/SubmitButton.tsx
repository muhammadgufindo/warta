type Props = {
  pending: boolean;
  label: string;
  pendingLabel: string;
  className?: string;
  disabled?: boolean;
  tone?: 'primary' | 'error' | 'ghost';
  name?: string;
  value?: string;
};

export function SubmitButton({ pending, label, pendingLabel, className = '', disabled = false, tone = 'primary', name, value }: Props) {
  const toneClass = tone === 'error' ? 'btn-error' : tone === 'ghost' ? 'btn-ghost border-base-300' : 'btn-primary';
  return (
    <button type="submit" name={name} value={value} className={`btn ${toneClass} ${className}`} disabled={pending || disabled} aria-disabled={pending || disabled}>
      {pending && <span className="loading loading-spinner loading-sm" aria-hidden="true" />}
      {pending ? pendingLabel : label}
    </button>
  );
}
