import type { CSSProperties, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { Wordmark } from './Wordmark';

// Burst directions for the dots around the badge (deterministic, like the sign-in timeline).
const DOTS = [
  { dx: '-78px', dy: '-38px', at: '820ms', size: 8 },
  { dx: '74px', dy: '-46px', at: '860ms', size: 6 },
  { dx: '-64px', dy: '42px', at: '900ms', size: 6 },
  { dx: '82px', dy: '30px', at: '880ms', size: 9 },
  { dx: '6px', dy: '-80px', at: '940ms', size: 5 },
  { dx: '-14px', dy: '76px', at: '960ms', size: 7 },
];

type Props = { tone: 'success' | 'error' | 'info'; title: string; children: ReactNode; action: ReactNode };

const TONES: Record<Props['tone'], { color: string; soft: string; mark: string; dots: string; alert: string; icon: IconName }> = {
  success: { color: 'var(--color-success)', soft: 'bg-success/10', mark: 'M30 49l12 12 22-24', dots: 'bg-success', alert: 'alert-success', icon: 'check' },
  error: { color: 'var(--color-error)', soft: 'bg-error/10', mark: 'M36 36l24 24M60 36L36 60', dots: 'bg-error', alert: 'alert-error', icon: 'alert' },
  info: { color: 'var(--color-primary)', soft: 'bg-primary/10', mark: 'M48 34v18M48 61v1', dots: 'bg-primary', alert: 'alert-info', icon: 'alert' },
};

// A roomy, animated card for one-off states: email verified, link expired, not found.
export function StatusCard({ tone, title, children, action }: Props) {
  const t = TONES[tone];

  return (
    <main className="grid min-h-dvh place-items-center bg-lilac px-4 py-10">
      <div className="stagger w-full max-w-lg rounded-[2rem] bg-base-100 px-8 py-12 text-center shadow-[0_40px_90px_-40px_rgba(27,26,26,0.3)] sm:px-14 sm:py-14">
        <div className="flex justify-center">
          <Wordmark />
        </div>

        <div className="relative mx-auto mt-10 grid size-28 place-items-center" aria-hidden="true">
          <span className={`status-ring absolute inset-0 rounded-full ${t.soft}`} />
          {tone === 'success' &&
            DOTS.map((dot, index) => (
              <span
                key={index}
                className={`status-dot absolute rounded-full ${index % 2 ? 'bg-primary' : t.dots}`}
                style={{ '--dx': dot.dx, '--dy': dot.dy, '--at': dot.at, width: dot.size, height: dot.size } as CSSProperties}
              />
            ))}
          <svg viewBox="0 0 96 96" className={`status-badge relative size-28 rounded-full ${t.soft}`}>
            <circle className="draw-circle" cx="48" cy="48" r="30" fill="none" style={{ stroke: t.color }} strokeWidth="4" strokeLinecap="round" transform="rotate(-90 48 48)" />
            <path className="draw-mark" d={t.mark} fill="none" style={{ stroke: t.color }} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <h1 className="mt-8 text-[1.75rem] font-bold leading-tight tracking-tight">{title}</h1>
        {tone === 'info' ? (
          // The badge above already carries the icon; a second alert box would repeat it.
          <p role="status" className="mt-4 text-[15px] leading-relaxed text-muted">{children}</p>
        ) : (
          <div role={tone === 'error' ? 'alert' : 'status'} className={`alert alert-soft mt-6 text-left text-[15px] leading-relaxed ${t.alert}`}>
            <Icon name={t.icon} className="size-5 shrink-0" />
            <span>{children}</span>
          </div>
        )}
        <div className="mt-10">{action}</div>
      </div>
    </main>
  );
}
