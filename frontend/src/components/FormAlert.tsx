import { Icon } from './Icon';

export function FormAlert({ message }: { message?: string }) {
  if (!message) {
    return null;
  }
  return (
    <div role="alert" className="alert alert-error alert-soft">
      <Icon name="alert" className="size-5" />
      <span>{message}</span>
    </div>
  );
}
