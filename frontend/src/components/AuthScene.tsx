'use client';

import { usePathname } from 'next/navigation';
import type { CSSProperties, ReactNode } from 'react';
import { Icon } from './Icon';

type Scene = 'login' | 'register' | 'forgot';

// One timeline per scene: when each element enters (seconds), where it comes from, how it drifts.
// Deterministic, so every visit plays the same film.
const TIMELINE: Record<Scene, Record<string, { at: number; x?: string; y?: string; drift?: string }>> = {
  login: {
    window: { at: 0, y: '24px', drift: '-4px' },
    verified: { at: 0.35, x: '-18px', drift: '-8px' },
    published: { at: 0.55, x: '18px', drift: '7px' },
    image: { at: 0.75, y: '18px', drift: '-6px' },
    toolbar: { at: 0.95, x: '18px', drift: '-5px' },
    pen: { at: 1.15, y: '-14px', drift: '8px' },
    caption: { at: 0.2, y: '10px', drift: '0px' },
  },
  register: {
    window: { at: 0, y: '24px', drift: '-4px' },
    step1: { at: 0.3, x: '-20px', drift: '-5px' },
    step2: { at: 0.5, x: '-20px', drift: '-5px' },
    step3: { at: 0.7, x: '-20px', drift: '-5px' },
    mail: { at: 0.95, x: '20px', drift: '7px' },
    caption: { at: 0.2, y: '10px', drift: '0px' },
  },
  forgot: {
    window: { at: 0, y: '24px', drift: '-4px' },
    link: { at: 0.35, x: '20px', drift: '-7px' },
    lock: { at: 0.6, y: '-14px', drift: '8px' },
    caption: { at: 0.2, y: '10px', drift: '0px' },
  },
};

const CAPTIONS: Record<Scene, string> = {
  login: 'Tulis, terbitkan, kelola.',
  register: 'Daftar, verifikasi, langsung menulis.',
  forgot: 'Tautan aman, sekali pakai.',
};

function sceneFor(pathname: string): Scene {
  if (pathname.startsWith('/register')) return 'register';
  if (pathname.startsWith('/forgot-password') || pathname.startsWith('/reset-password')) return 'forgot';
  return 'login';
}

function Cue({ scene, id, className, children }: { scene: Scene; id: string; className: string; children: ReactNode }) {
  const cue = TIMELINE[scene][id] ?? { at: 0 };
  const style = { '--at': `${cue.at}s`, '--from-x': cue.x ?? '0px', '--from-y': cue.y ?? '14px', '--drift': cue.drift ?? '-6px' } as CSSProperties;
  return (
    <div className={`scene-item ${className}`} style={style}>
      {children}
    </div>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 text-[13px] font-semibold text-ink shadow-[0_18px_40px_-18px_rgba(22,19,236,0.45)]">{children}</div>;
}

// A small, faithful mock of the Warta app: sidebar, list rows, a thumbnail.
function AppWindow({ variant }: { variant: Scene }) {
  return (
    <div className="w-[78%] overflow-hidden rounded-2xl bg-white shadow-[0_40px_80px_-40px_rgba(27,26,26,0.45)]">
      <div className="flex items-center gap-1.5 border-b border-base-300 px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-[#ff6159]" />
        <span className="size-2.5 rounded-full bg-[#ffbd2e]" />
        <span className="size-2.5 rounded-full bg-[#28c941]" />
        <span className="ml-3 h-2 w-32 rounded-full bg-base-300" />
      </div>
      <div className="grid grid-cols-[30%_1fr]">
        <div className="space-y-2 border-r border-base-300 p-4">
          <div className="mb-4 flex items-center gap-2">
            <span className="size-5 rounded-md bg-primary" />
            <span className="h-2 w-12 rounded-full bg-ink/80" />
          </div>
          <div className="h-6 rounded-md bg-primary/10" />
          <div className="h-6 rounded-md bg-base-200" />
          <div className="h-6 rounded-md bg-base-200" />
        </div>
        <div className="space-y-3 p-4">
          {variant === 'register' ? (
            <>
              <div className="h-3 w-24 rounded-full bg-ink/80" />
              <div className="h-8 rounded-lg bg-base-200" />
              <div className="h-8 rounded-lg bg-base-200" />
              <div className="h-8 rounded-lg bg-primary" />
            </>
          ) : (
            [0, 1, 2].map((row) => (
              <div key={row} className="flex items-center gap-3 rounded-xl border border-base-300 p-2.5">
                <span className={`size-9 shrink-0 rounded-lg ${row === 0 ? 'bg-gradient-to-br from-primary to-[#7c7aff]' : 'bg-base-200'}`} />
                <span className="flex-1 space-y-1.5">
                  <span className="block h-2 w-3/4 rounded-full bg-ink/75" />
                  <span className="block h-2 w-1/2 rounded-full bg-base-300" />
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function AuthScene() {
  const scene = sceneFor(usePathname());

  return (
    // Keyed by scene, so switching between sign-in and sign-up replays the timeline.
    <div key={scene} className="relative flex h-full flex-col items-center justify-center gap-10 px-8 py-12" aria-hidden="true">
      <div className="relative flex w-full items-center justify-center">
        <Cue scene={scene} id="window" className="flex w-full justify-center">
          <AppWindow variant={scene} />
        </Cue>

        {scene === 'login' && (
          <>
            <Cue scene={scene} id="verified" className="absolute -left-1 top-[8%]">
              <Chip>
                <span className="grid size-7 place-items-center rounded-full bg-accent text-white"><Icon name="check" className="size-4" /></span>
                Email terverifikasi
              </Chip>
            </Cue>
            <Cue scene={scene} id="published" className="absolute -right-1 top-[30%]">
              <Chip>
                <span className="grid size-7 place-items-center rounded-full bg-primary text-white"><Icon name="check" className="size-4" /></span>
                Post diterbitkan
              </Chip>
            </Cue>
            <Cue scene={scene} id="image" className="absolute bottom-[-6%] left-[6%]">
              <div className="w-40 overflow-hidden rounded-2xl bg-white shadow-[0_18px_40px_-18px_rgba(22,19,236,0.45)]">
                <div className="h-20 bg-[linear-gradient(135deg,#1613ec,#7c7aff_55%,#10b981)]" />
                <p className="px-3 py-2 text-[11px] font-semibold text-muted">WebP · 458 KB</p>
              </div>
            </Cue>
            <Cue scene={scene} id="toolbar" className="absolute bottom-[4%] right-[2%]">
              <div className="flex items-center gap-1 rounded-xl bg-white p-1.5 shadow-[0_18px_40px_-18px_rgba(22,19,236,0.45)]">
                {['B', 'I', 'U'].map((label) => (
                  <span key={label} className={`grid size-7 place-items-center rounded-lg text-[13px] text-ink ${label === 'B' ? 'bg-primary/10 font-bold text-primary' : label === 'I' ? 'italic' : 'underline'}`}>{label}</span>
                ))}
                <span className="grid size-7 place-items-center rounded-lg text-ink"><Icon name="list" /></span>
              </div>
            </Cue>
            <Cue scene={scene} id="pen" className="absolute -top-[6%] right-[14%]">
              <span className="grid size-12 place-items-center rounded-full bg-primary text-white shadow-[0_18px_30px_-12px_rgba(22,19,236,0.7)]"><Icon name="pencil" className="size-5" /></span>
            </Cue>
          </>
        )}

        {scene === 'register' && (
          <>
            <div className="absolute -left-2 top-[6%] space-y-2.5">
              {[
                ['step1', 'Buat akun', true],
                ['step2', 'Verifikasi email', false],
                ['step3', 'Mulai menulis', false],
              ].map(([id, label, done], index) => (
                <Cue key={String(id)} scene={scene} id={String(id)} className="">
                  <Chip>
                    <span className={`grid size-7 place-items-center rounded-full text-[12px] font-bold ${done ? 'bg-accent text-white' : 'bg-primary/10 text-primary'}`}>
                      {done ? <Icon name="check" className="size-4" /> : index + 1}
                    </span>
                    {String(label)}
                  </Chip>
                </Cue>
              ))}
            </div>
            <Cue scene={scene} id="mail" className="absolute -right-2 bottom-[6%]">
              <Chip>
                <span className="grid size-7 place-items-center rounded-full bg-primary text-white"><Icon name="mail" className="size-4" /></span>
                Email verifikasi terkirim
              </Chip>
            </Cue>
          </>
        )}

        {scene === 'forgot' && (
          <>
            <Cue scene={scene} id="link" className="absolute -right-2 top-[16%]">
              <Chip>
                <span className="grid size-7 place-items-center rounded-full bg-primary text-white"><Icon name="next" className="size-4" /></span>
                Berlaku 60 menit
              </Chip>
            </Cue>
            <Cue scene={scene} id="lock" className="absolute -left-1 bottom-[6%]">
              <span className="grid size-14 place-items-center rounded-2xl bg-white text-primary shadow-[0_18px_40px_-18px_rgba(22,19,236,0.45)]"><Icon name="lock" className="size-6" /></span>
            </Cue>
          </>
        )}
      </div>

      <Cue scene={scene} id="caption" className="text-center">
        <p className="text-2xl font-bold tracking-tight text-ink">{CAPTIONS[scene]}</p>
      </Cue>
    </div>
  );
}
