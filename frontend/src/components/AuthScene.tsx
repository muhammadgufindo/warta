'use client';

import { usePathname } from 'next/navigation';
import type { CSSProperties, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

type Scene = 'login' | 'register' | 'forgot';

// One timeline per scene: when each element enters (seconds), where it comes from, how it drifts.
// Deterministic, so every visit plays the same short film over the desk photo.
const TIMELINE: Record<Scene, Record<string, { at: number; x?: string; y?: string; drift?: string }>> = {
  login: {
    window: { at: 0.15, y: '26px', drift: '-4px' },
    editor: { at: 0.6, x: '-18px', drift: '-7px' },
    verify: { at: 0.85, x: '18px', drift: '6px' },
    saved: { at: 1.1, y: '-12px', drift: '-5px' },
  },
  register: {
    window: { at: 0.15, y: '26px', drift: '-4px' },
    steps: { at: 0.6, x: '-18px', drift: '-6px' },
    strength: { at: 0.9, x: '18px', drift: '6px' },
  },
  forgot: {
    window: { at: 0.15, y: '26px', drift: '-4px' },
    reset: { at: 0.6, x: '18px', drift: '6px' },
    sent: { at: 0.9, x: '-18px', drift: '-5px' },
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

// A feature card that says what it shows: an icon, a title, and one line of explanation.
function Feature({ icon, title, text, children }: { icon: IconName; title: string; text: string; children?: ReactNode }) {
  return (
    <div className="w-60 space-y-3 rounded-2xl bg-white p-4 shadow-[0_24px_50px_-20px_rgba(27,26,26,0.4)]">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <Icon name={icon} className="size-[18px]" />
        </span>
        <div>
          <p className="text-sm font-bold text-ink">{title}</p>
          <p className="text-xs leading-relaxed text-muted">{text}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

// A one-line status toast, like the ones the app shows after an action.
function Toast({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-full bg-white py-2 pl-2 pr-5 shadow-[0_20px_40px_-18px_rgba(27,26,26,0.45)]">
      <span className="grid size-8 place-items-center rounded-full bg-gold text-white">
        <Icon name={icon} className="size-4" />
      </span>
      <span>
        <span className="block text-xs font-bold text-ink">{title}</span>
        <span className="block text-[11px] text-muted">{text}</span>
      </span>
    </div>
  );
}

// The card each scene shows on phones, where the side panel is hidden.
const MOBILE_CARD: Record<Scene, { icon: IconName; title: string; text: string }> = {
  login: { icon: 'pencil', title: 'Tulis, simpan draf, terbitkan', text: 'Editor teks kaya dan hingga 6 gambar per post.' },
  register: { icon: 'user', title: 'Tiga langkah, tanpa menunggu', text: 'Isi data, klik tautan di email, mulai menulis.' },
  forgot: { icon: 'lock', title: 'Tautan aman di email', text: 'Berlaku 60 menit dan hanya sekali pakai.' },
};

// Phones: the desk photo as a banner with the scene's card resting on its lower edge.
export function AuthSceneMobile() {
  const scene = sceneFor(usePathname());
  const card = MOBILE_CARD[scene];
  return (
    <div key={scene} className="relative mt-6 h-44 overflow-hidden rounded-2xl lg:hidden" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- static, already-compressed WebP */}
      <img src="/images/login-desk.webp" alt="" width={960} height={1240} className="scene-photo absolute inset-0 size-full object-cover object-bottom" />
      <div className="scene-item absolute inset-x-3 bottom-3" style={{ '--at': '0.25s', '--from-y': '16px', '--drift': '-3px' } as CSSProperties}>
        <div className="flex items-center gap-3 rounded-xl bg-white/95 p-3 shadow-lg backdrop-blur">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Icon name={card.icon} className="size-[18px]" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-ink">{card.title}</span>
            <span className="block text-xs text-muted">{card.text}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

const MOCK_POSTS = [
  { title: 'Catatan rilis Desember', meta: '3 gambar · baru saja', draft: true },
  { title: 'Rate limit login dengan Redis', meta: 'Rina Ayu · 2 menit baca', draft: false },
  { title: 'Cookie HttpOnly untuk token', meta: 'Bagas Pratama · 3 menit baca', draft: false },
];

// A small mock of the Warta app: sidebar, then post rows (or a sign-up form).
function AppWindow({ variant }: { variant: Scene }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-[0_40px_80px_-36px_rgba(27,26,26,0.5)]">
      <div className="flex items-center gap-1.5 border-b border-base-300 px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-[#ff6159]" />
        <span className="size-2.5 rounded-full bg-[#ffbd2e]" />
        <span className="size-2.5 rounded-full bg-[#28c941]" />
        <span className="ml-3 h-2 w-28 rounded-full bg-base-300" />
      </div>
      <div className="grid grid-cols-[28%_1fr]">
        <div className="space-y-2 border-r border-base-300 p-3.5">
          <div className="mb-3 flex items-center gap-2">
            <span className="size-5 rounded-md bg-primary" />
            <span className="h-2 w-12 rounded-full bg-ink/80" />
          </div>
          <div className="h-6 rounded-md bg-primary/10" />
          <div className="h-6 rounded-md bg-base-200" />
          <div className="h-6 rounded-md bg-base-200" />
        </div>
        <div className="space-y-2.5 p-3.5">
          {variant === 'login' ? (
            MOCK_POSTS.map((post, row) => (
              <div key={post.title} className="flex items-center gap-3 rounded-xl border border-base-300 p-2.5">
                <span className={`size-9 shrink-0 rounded-lg ${row === 0 ? 'bg-gradient-to-br from-primary to-gold' : 'bg-base-200'}`} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-bold text-ink">{post.title}</span>
                    {post.draft && <span className="rounded bg-gold/20 px-1 text-[9px] font-semibold text-ink">Draf</span>}
                  </span>
                  <span className="block truncate text-[10px] text-muted">{post.meta}</span>
                </span>
              </div>
            ))
          ) : (
            <>
              <p className="text-xs font-bold text-ink">{variant === 'register' ? 'Buat akun baru' : 'Lupa kata sandi'}</p>
              {(variant === 'register' ? ['Rina Ayu', 'rina@contoh.com'] : ['rina@contoh.com']).map((value) => (
                <div key={value} className="rounded-lg border border-base-300 px-2.5 py-2 text-[11px] text-ink">{value}</div>
              ))}
              <div className="grid h-8 place-items-center rounded-lg bg-primary text-[11px] font-semibold text-white">
                {variant === 'register' ? 'Buat akun' : 'Kirim tautan'}
              </div>
            </>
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
    <div key={scene} className="relative h-full min-h-[560px] overflow-hidden" aria-hidden="true">
      {/* Photo: Aliona Zahrai on Unsplash (Unsplash License). */}
      {/* eslint-disable-next-line @next/next/no-img-element -- static, already-compressed WebP */}
      <img src="/images/login-desk.webp" alt="" width={960} height={1240} className="scene-photo absolute inset-0 size-full object-cover object-bottom" />

      <Cue scene={scene} id="window" className="inset-x-0 top-[11%] flex justify-center">
        <div className="w-[80%]">
          <AppWindow variant={scene} />
        </div>
      </Cue>

      {scene === 'login' && (
        <>
          <Cue scene={scene} id="editor" className="left-5 top-[46%]">
            <Feature icon="pencil" title="Editor teks kaya" text="Tebal, miring, daftar, dan tautan.">
              <div className="flex items-center gap-1 rounded-xl bg-base-200 p-1">
                {(['bold', 'italic', 'underline', 'list', 'link'] as const).map((name, index) => (
                  <span key={name} className={`grid size-8 place-items-center rounded-lg ${index === 0 ? 'bg-primary text-white' : 'text-ink'}`}>
                    <Icon name={name} />
                  </span>
                ))}
              </div>
            </Feature>
          </Cue>
          <Cue scene={scene} id="verify" className="right-5 top-[62%]">
            <Feature icon="mail" title="Masuk lewat email" text="Klik tautan verifikasi, langsung masuk." />
          </Cue>
          <Cue scene={scene} id="saved" className="right-6 top-[4%]">
            <Toast icon="check" title="Draf tersimpan otomatis" text="Baru saja · 3 gambar" />
          </Cue>
        </>
      )}

      {scene === 'register' && (
        <Cue scene={scene} id="steps" className="left-5 top-[50%]">
          <Feature icon="user" title="Cara daftar" text="Tiga langkah, tanpa menunggu.">
            <ol className="space-y-2 text-xs font-semibold text-ink">
              {['Isi nama, email, kata sandi', 'Klik tautan di email', 'Mulai menulis'].map((step, index) => (
                <li key={step} className="flex items-center gap-2">
                  <span className="grid size-5 place-items-center rounded-full bg-primary text-[10px] text-white">{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </Feature>
        </Cue>
      )}

      {scene === 'register' && (
        <Cue scene={scene} id="strength" className="right-5 top-[74%]">
          <Feature icon="lock" title="Kata sandi kuat" text="Dicek langsung saat Anda mengetik.">
            <div className="flex gap-1" aria-hidden="true">
              {[0, 1, 2, 3].map((bar) => (
                <span key={bar} className="h-1.5 flex-1 rounded-full bg-success" />
              ))}
            </div>
          </Feature>
        </Cue>
      )}

      {scene === 'forgot' && (
        <Cue scene={scene} id="reset" className="right-5 top-[54%]">
          <Feature icon="lock" title="Atur ulang kata sandi" text="Tautan aman di email, berlaku 60 menit dan sekali pakai." />
        </Cue>
      )}

      {scene === 'forgot' && (
        <Cue scene={scene} id="sent" className="left-5 top-[78%]">
          <Toast icon="mail" title="Email terkirim" text="Cek juga folder spam" />
        </Cue>
      )}
    </div>
  );
}
