import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'رسالة | RESALA — منصة تجميع وإدارة الشحن';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px',
          background: 'linear-gradient(135deg, #0f172a 0%, #0f766e 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '14px',
              background: '#14b8a6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '28px',
              fontWeight: 800,
            }}
          >
            S
          </div>
          <span style={{ fontSize: '32px', fontWeight: 800, letterSpacing: '0.04em' }}>
            RESALA
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', maxWidth: '900px' }}>
          <div style={{ fontSize: '54px', fontWeight: 800, lineHeight: 1.2 }}>
            Enterprise Shipping &amp; Logistics OS
          </div>
          <div style={{ fontSize: '26px', color: '#ccfbf1', lineHeight: 1.4 }}>
            Multi-Carrier Rates • Instant PDF Labels • Live Tracking • SAR COD Wallet
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(255,255,255,0.2)',
            paddingTop: '24px',
            fontSize: '20px',
            color: '#99f6e4',
          }}
        >
          <span>shahnati-web-sgnq.onrender.com</span>
          <span>Saudi Arabia • Multi-Tenant SaaS</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
