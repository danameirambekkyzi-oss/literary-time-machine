import { useState } from 'react';
import type { Character } from '../../shared/types';
import { useMedia } from '../lib/hooks';

type Costume = 'coat' | 'uniform' | 'cossack' | 'glasses' | 'dress' | 'shawl';
const costumeOf: Record<string, Costume> = {
  bazarov: 'coat', raskolnikov: 'coat', chichikov: 'coat', khlestakov: 'coat', onegin: 'coat', master: 'coat',
  pechorin: 'uniform', bolkonsky: 'uniform', 'maksim-maksimych': 'uniform', shvabrin: 'uniform',
  melekhov: 'cossack', pierre: 'glasses',
  tatiana: 'dress', natasha: 'dress', anna: 'dress', margarita: 'dress',
  sonya: 'shawl', katerina: 'shawl',
};

/** Стилизованный художественный портрет-силуэт (используется, пока не подключено реальное изображение). */
export function ArtPortrait({ c, className = '', fit = 'cover' }: { c: Character; className?: string; fit?: 'cover' | 'contain' }) {
  const costume = costumeOf[c.id] ?? (c.gender === 'f' ? 'dress' : 'coat');
  const [a, b] = c.palette;
  const id = c.id.replace(/[^a-z]/g, '');
    return (
    <svg className={`art-portrait ${className}`} viewBox="0 0 400 500" preserveAspectRatio={fit === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice'} role="img" aria-label={`Художественный портрет: ${c.name}`}>
      <defs>
        <radialGradient id={`bg-${id}`} cx="50%" cy="38%" r="75%">
          <stop offset="0%" stopColor={b} />
          <stop offset="55%" stopColor={a} />
          <stop offset="100%" stopColor="#070504" />
        </radialGradient>
        <linearGradient id={`rim-${id}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#f3d79b" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#c9a45c" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#c9a45c" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id={`fill-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#1d1510" />
          <stop offset="100%" stopColor="#0a0705" />
        </linearGradient>
        <radialGradient id={`candle-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffd88a" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#ffd88a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`vig-${id}`} cx="50%" cy="45%" r="70%">
          <stop offset="60%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.75" />
        </radialGradient>
      </defs>
      <rect width="400" height="500" fill={`url(#bg-${id})`} />
      {/* книжные полки */}
      <g opacity="0.22">
        {Array.from({ length: 4 }).map((_, row) => (
          <g key={row} transform={`translate(0 ${30 + row * 110})`}>
            <rect x="0" y="86" width="400" height="5" fill="#000" />
            {Array.from({ length: 26 }).map((__, i) => {
              const h = 50 + ((i * 37 + row * 13) % 32);
              const w = 9 + ((i * 7 + row) % 8);
              const x = i * 16 + ((row * 5) % 9);
              return <rect key={i} x={x} y={86 - h} width={w} height={h} rx="1.5" fill={i % 3 === 0 ? '#3a1a1f' : i % 3 === 1 ? '#2a1c12' : '#1b140f'} />;
            })}
          </g>
        ))}
      </g>
      {/* свеча */}
      <circle cx="330" cy="120" r="70" fill={`url(#candle-${id})`} opacity="0.55" className="flicker" />
      <circle cx="70" cy="90" r="40" fill={`url(#candle-${id})`} opacity="0.3" className="flicker slow" />
      {/* овальная камея в духе силуэтных портретов XIX века */}
      <defs>
        <clipPath id={`oval-${id}`}><ellipse cx="200" cy="232" rx="128" ry="164" /></clipPath>
        <radialGradient id={`parch-${id}`} cx="45%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#f1e4c6" />
          <stop offset="70%" stopColor="#cdb487" />
          <stop offset="100%" stopColor="#8f7448" />
        </radialGradient>
      </defs>
      <ellipse cx="200" cy="232" rx="140" ry="176" fill="none" stroke="#8c6a2f" strokeWidth="10" />
      <ellipse cx="200" cy="232" rx="140" ry="176" fill="none" stroke="#e5c98c" strokeWidth="2" />
      <ellipse cx="200" cy="232" rx="128" ry="164" fill={`url(#parch-${id})`} stroke="#e5c98c" strokeWidth="1.5" />
      <g clipPath={`url(#oval-${id})`}>
        <g transform="translate(200 250) scale(0.82) translate(-200 -250)" fill="#17100b">
          {costume === 'shawl' && <path d="M126 222 C116 120 164 96 200 96 C238 96 286 122 274 222 C284 262 304 300 334 336 L66 336 C96 300 118 262 126 222 Z" />}
          <path d="M60 520 C70 372 136 304 200 300 C264 304 330 372 340 520 Z" />
          <path d="M181 250 L219 250 L224 300 L176 300 Z" />
          {costume === 'dress' && <path d="M138 198 C126 116 170 102 200 102 C234 102 276 120 262 198 C270 240 262 270 248 286 L152 286 C138 270 130 240 138 198 Z" />}
          <ellipse cx="200" cy="190" rx="56" ry="70" />
          {costume === 'dress' && <circle cx="200" cy="106" r="28" />}
          {(costume === 'coat' || costume === 'uniform' || costume === 'glasses') && <path d="M140 196 C132 116 172 106 200 106 C232 106 270 120 260 196 C254 160 232 146 200 146 C168 146 148 160 140 196 Z" />}
          {costume === 'cossack' && <path d="M136 152 L264 152 L264 116 C240 92 160 92 136 116 Z" />}
          <g fill="none" stroke="#cdb487" strokeOpacity="0.55" strokeWidth="2">
            {(costume === 'coat' || costume === 'glasses') && <path d="M176 302 L200 378 L224 302" />}
            {costume === 'uniform' && <><path d="M96 344 h60 M244 344 h60" strokeWidth="6" stroke="#b89a5e" strokeOpacity="0.8" />{[0, 1, 2, 3].map((i) => <circle key={i} cx="200" cy={344 + i * 32} r="4" fill="#b89a5e" stroke="none" />)}</>}
            {costume === 'cossack' && <rect x="136" y="140" width="128" height="12" fill="#7a2432" stroke="none" />}
            {costume === 'glasses' && <><circle cx="178" cy="192" r="15" /><circle cx="222" cy="192" r="15" /></>}
            {costume === 'dress' && <path d="M140 362 C170 394 230 394 260 362" />}
            {costume === 'shawl' && <path d="M90 360 C150 420 250 420 310 360" strokeDasharray="4 6" />}
          </g>
        </g>
        <ellipse cx="200" cy="232" rx="128" ry="164" fill="none" stroke="#5a4325" strokeOpacity="0.35" strokeWidth="18" />
      </g>
      <path d="M200 46 l8 12 l-8 12 l-8 -12 Z" fill="#e5c98c" />
      <path d="M200 394 l8 12 l-8 12 l-8 -12 Z" fill="#e5c98c" />
      <rect width="400" height="500" fill={`url(#vig-${id})`} />
    </svg>
  );
}

/** Портрет героя: реальное изображение из media/manifest.json или художественный силуэт. */
export function Portrait({ c, className = '', eager = false, fit = 'cover' }: { c: Character; className?: string; eager?: boolean; fit?: 'cover' | 'contain' }) {
  const media = useMedia();
  const [failed, setFailed] = useState(false);
  const p = media?.portraits[c.id];
  if (p && !failed)
    return (
      <img
        className={`portrait-img ${className}`}
        src={p.src}
        alt={`Кинематографический портрет: ${c.name}, «${c.work}»`}
        style={{ objectPosition: p.focus || '50% 30%' }}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onError={() => setFailed(true)}
      />
    );
  return <ArtPortrait c={c} className={className} fit={fit} />;
}

export function hasRealPortrait(id: string, media: ReturnType<typeof useMedia>) {
  return Boolean(media?.portraits[id]);
}

/** Медальон писателя с монограммой. */
export function Medallion({ name, palette, years, size = 'md' }: { name: string; palette: [string, string]; years?: string; size?: 'md' | 'lg' }) {
  const initials = name
    .split(/\s+/)
    .filter((w) => /^[А-ЯЁA-Z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
  return (
    <div className={`medallion ${size}`} style={{ ['--m1' as string]: palette[0], ['--m2' as string]: palette[1] }} aria-hidden="true">
      <div className="medallion-ring">
        <span className="medallion-initials">{initials}</span>
        {years && <span className="medallion-years">{years}</span>}
      </div>
    </div>
  );
}
