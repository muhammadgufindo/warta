type Props = { pending: boolean; label: string; pendingLabel: string; className?: string; disabled?: boolean };

export function SubmitButton({ pending, label, pendingLabel, className = '', disabled = false }: Props) {
  return (
    <button type="submit" className={`btn btn-primary ${className}`} disabled={pending || disabled} aria-disabled={pending || disabled}>
      {pending && <span className="loading loading-spinner loading-sm" aria-hidden="true" />}
      {pending ? pendingLabel : label}
    </button>
  );
}
