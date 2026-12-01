'use client';

import { usePathname } from 'next/navigation';
import type { CSSProperties, ReactNode } from 'react';
import { Icon } from './Icon';

type Scene = 'login' | 'register' | 'forgot';

// One timeline per scene: when each card enters (seconds), where it comes from, how it drifts.
// Deterministic, so every visit plays the same short film over the photo.
const TIMELINE: Record<Scene, Record<string, { at: number; x?: string; y?: string; drift?: string }>> = {
  login: {
    verified: { at: 0.45, x: '-18px', drift: '-7px' },
    post: { at: 0.7, y: '22px', drift: '-5px' },
    toolbar: { at: 0.95, x: '-16px', drift: '6px' },
  },
  register: {
    step1: { at: 0.45, x: '-20px', drift: '-5px' },
    step2: { at: 0.65, x: '-20px', drift: '-5px' },
    step3: { at: 0.85, x: '-20px', drift: '-5px' },
    mail: { at: 1.1, y: '18px', drift: '6px' },
  },
  forgot: {
    link: { at: 0.45, x: '-18px', drift: '-7px' },
    lock: { at: 0.7, y: '18px', drift: '6px' },
  },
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
    <div className={`scene-item absolute ${className}`} style={style}>
      {children}
    </div>
  );
}

const card = 'rounded-2xl bg-white/95 shadow-[0_24px_50px_-20px_rgba(27,26,26,0.45)] backdrop-blur';

function Chip({ children }: { children: ReactNode }) {
  return <div className={`flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-semibold text-ink ${card}`}>{children}</div>;
}

export function AuthScene() {
  const scene = sceneFor(usePathname());

  return (
    // Keyed by scene, so switching between sign-in and sign-up replays the timeline.
    <div key={scene} className="relative h-full min-h-[560px] overflow-hidden" aria-hidden="true">
      {/* Photo: Icons8 Team on Unsplash (Unsplash License). */}
      {/* eslint-disable-next-line @next/next/no-img-element -- static, already-compressed WebP */}
      <img src="/images/login-workspace.webp" alt="" width={960} height={1240} className="scene-photo absolute inset-0 size-full object-cover object-[70%_center]" />
      <div className="absolute inset-0 bg-gradient-to-tr from-[#1613ec]/25 via-transparent to-transparent" />

      {scene === 'login' && (
        <>
          <Cue scene={scene} id="verified" className="left-6 top-8">
            <Chip>
              <span className="grid size-7 place-items-center rounded-full bg-accent text-white"><Icon name="check" className="size-4" /></span>
              Email terverifikasi
            </Chip>
          </Cue>
          <Cue scene={scene} id="post" className="left-6 top-[26%] w-64">
            <div className={`space-y-2 p-4 ${card}`}>
              <div className="flex items-center justify-between">
                <span className="badge badge-sm badge-primary badge-soft">Diterbitkan</span>
                <span className="text-[11px] text-muted">2 menit baca</span>
              </div>
              <p className="text-[15px] font-bold leading-snug text-ink">Rate limit login dengan Redis</p>
              <p className="line-clamp-2 text-xs leading-relaxed text-muted">Tanpa rate limit, penyerang bisa mencoba ribuan kata sandi per menit.</p>
              <div className="flex items-center gap-2 pt-1 text-xs">
                <span className="grid size-6 place-items-center rounded-full bg-primary text-[10px] font-bold text-white">RP</span>
                <span className="font-semibold text-ink">Rani Pratiwi</span>
              </div>
            </div>
          </Cue>
          <Cue scene={scene} id="toolbar" className="bottom-[30%] left-10">
            <div className={`flex items-center gap-1 p-1.5 ${card}`}>
              {(['bold', 'italic', 'underline', 'list', 'link'] as const).map((name, index) => (
                <span key={name} className={`grid size-8 place-items-center rounded-lg ${index === 0 ? 'bg-primary text-white' : 'text-ink'}`}>
                  <Icon name={name} />
                </span>
              ))}
            </div>
          </Cue>
        </>
      )}

      {scene === 'register' && (
        <>
          <div className="absolute left-6 top-8 space-y-2.5">
            {(
              [
                ['step1', 'Buat akun', true],
                ['step2', 'Verifikasi email', false],
                ['step3', 'Mulai menulis', false],
              ] as const
            ).map(([id, label, done], index) => (
              <Cue key={id} scene={scene} id={id} className="relative">
                <Chip>
                  <span className={`grid size-7 place-items-center rounded-full text-[12px] font-bold ${done ? 'bg-accent text-white' : 'bg-primary/10 text-primary'}`}>
                    {done ? <Icon name="check" className="size-4" /> : index + 1}
                  </span>
                  {label}
                </Chip>
              </Cue>
            ))}
          </div>
          <Cue scene={scene} id="mail" className="bottom-[30%] left-8">
            <Chip>
              <span className="grid size-7 place-items-center rounded-full bg-primary text-white"><Icon name="mail" className="size-4" /></span>
              Tautan verifikasi terkirim
            </Chip>
          </Cue>
        </>
      )}

      {scene === 'forgot' && (
        <>
          <Cue scene={scene} id="link" className="left-6 top-8">
            <Chip>
              <span className="grid size-7 place-items-center rounded-full bg-primary text-white"><Icon name="link" className="size-4" /></span>
              Tautan aman · berlaku 60 menit
            </Chip>
          </Cue>
          <Cue scene={scene} id="lock" className="bottom-[30%] left-8">
            <span className={`grid size-14 place-items-center text-primary ${card}`}><Icon name="lock" className="size-6" /></span>
          </Cue>
        </>
      )}
    </div>
  );
}
