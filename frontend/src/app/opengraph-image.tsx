import { ImageResponse } from 'next/og';

export const alt = 'Warta: ruang tulis bersama';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Social preview card, rendered by Next.js at build time (no image assets or extra packages).
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 72px', background: '#0b3f49', color: '#eef4f2' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 26, opacity: 0.75, borderBottom: '1px solid rgba(255,255,255,0.25)', paddingBottom: 18 }}>
          <span>Ruang tulis bersama</span>
          <span>warta.anaverse.biz.id</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 190, lineHeight: 1, letterSpacing: -6, fontFamily: 'serif' }}>Warta</div>
          <div style={{ fontSize: 40, marginTop: 20, opacity: 0.88, fontStyle: 'italic', fontFamily: 'serif' }}>Tulis, bagikan, dan kelola tulisan Anda.</div>
        </div>
        <div style={{ display: 'flex', fontSize: 24, opacity: 0.7 }}>Email terverifikasi · Disetujui admin · Gambar otomatis dikompres</div>
      </div>
    ),
    size,
  );
}
