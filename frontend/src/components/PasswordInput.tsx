'use client';

import { useState } from 'react';
import { Icon } from './Icon';

type Props = {
  id: string;
  name: string;
  autoComplete: string;
  invalid: boolean;
  describedBy?: string;
  minLength?: number;
  value?: string;
  onChange?: (value: string) => void;
  tone?: 'success' | 'error';
};

// Password field with a show/hide toggle.
export function PasswordInput({ id, name, autoComplete, invalid, describedBy, minLength, value, onChange, tone }: Props) {
  const [visible, setVisible] = useState(false);
  const toneClass = invalid || tone === 'error' ? 'input-error' : tone === 'success' ? 'input-success' : '';

  return (
    <label className={`input h-11 w-full ${toneClass}`}>
      <input
        id={id}
        name={name}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        required
        minLength={minLength}
        maxLength={72}
        value={value}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        aria-invalid={invalid || tone === 'error' || undefined}
        aria-describedby={describedBy}
        className="grow"
      />
      <button
        type="button"
        className="btn btn-ghost btn-xs btn-square"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
        aria-pressed={visible}
        title={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
      >
        <Icon name={visible ? 'eyeOff' : 'eye'} />
      </button>
    </label>
  );
}
