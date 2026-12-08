import { Link } from 'react-router-dom';
import { characters } from '../../shared/characters';
import { eras } from '../data/eras';
import { writers } from '../data/writers';
import { questions } from '../data/quiz';
import { terms } from '../data/dictionary';
import { works } from '../data/library';
import { Portrait } from '../components/Portrait';
import { useMedia, useTitle } from '../lib/hooks';

const SECTIONS = [
  { to: '/eras', icon: '⌛', title: 'Литературные эпохи', text: 'Интерактивная шкала времени: от Гомера до Булгакова — контекст, авторы, события и мини-викторины.' },
  { to: '/heroes', icon: '🎭', title: 'Ожившие герои', text: '5 героев русской классики представляются от первого лица и отвечают на ваши вопросы.' },
  { to: '/writers', icon: '✒', title: 'Великие писатели', text: 'Биографии, интересные факты, главные произведения и вклад в литературу.' },
  { to: '/quiz', icon: '🏆', title: 'Викторина', text: 'Три уровня сложности, объяснения к каждому ответу и рекомендации, что повторить.' },
  { to: '/lab', icon: '🔬', title: 'Лаборатория AI', text: 'Анализ темы, идеи, композиции, конфликтов и художественных средств любого текста.' },
  { to: '/assistant', icon: '🎓', title: 'Помощник студента', text: 'Планы сочинений, пересказы, подготовка к экзаменам и объяснения простыми словами.' },
  { to: '/library', icon: '📚', title: 'Электронная библиотека', text: 'Каталог русской и мировой классики со ссылками на легальные открытые тексты.' },
  { to: '/dictionary', icon: '📖', title: 'Литературный словарь', text: 'Термины от аллегории до ямба — с определениями и примерами из классики.' },
  { to: '/calendar', icon: '📅', title: 'Литературный календарь', text: 'Дни рождения писателей, премьеры, публикации и памятные даты.' },
  { to: '/translator', icon: '🌐', title: 'Переводчик AI', text: 'Литературный перевод между русским, казахским и английским с сохранением стиля.' },
];

function Portal() {
  const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  return (
    <div className="portal" aria-hidden="true">
      <div className="portal-glow" />
      <svg viewBox="0 0 600 600" className="portal-svg">
        <defs>
          <linearGradient id="pg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fbe7b5" />
            <stop offset="0.5" stopColor="#c9a45c" />
            <stop offset="1" stopColor="#7a5a25" />
          </linearGradient>
          <radialGradient id="pcore" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#fff4d6" stopOpacity="0.95" />
            <stop offset="0.35" stopColor="#e8c47a" stopOpacity="0.55" />
            <stop offset="0.7" stopColor="#8f2b3b" stopOpacity="0.25" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="300" cy="300" r="170" fill="url(#pcore)" className="portal-core" />
        <g className="ring r1">
          <circle cx="300" cy="300" r="280" fill="none" stroke="url(#pg)" strokeWidth="1.5" />
          {numerals.map((n, i) => {
            const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
            return (
              <text key={n} x={300 + Math.cos(a) * 255} y={300 + Math.sin(a) * 255 + 7} textAnchor="middle" fontFamily="Playfair Display, serif" fontSize="20" fill="#e5c98c">{n}</text>
            );
          })}
        </g>
        <g className="ring r2">
          <circle cx="300" cy="300" r="225" fill="none" stroke="url(#pg)" strokeWidth="1" strokeDasharray="2 10" />
          {Array.from({ length: 60 }).map((_, i) => {
            const a = (i / 60) * Math.PI * 2;
            const l = i % 5 === 0 ? 14 : 6;
            return <line key={i} x1={300 + Math.cos(a) * 232} y1={300 + Math.sin(a) * 232} x2={300 + Math.cos(a) * (232 - l)} y2={300 + Math.sin(a) * (232 - l)} stroke="#c9a45c" strokeWidth={i % 5 === 0 ? 2 : 1} />;
          })}
        </g>
        <g className="ring r3">
          <circle cx="300" cy="300" r="190" fill="none" stroke="url(#pg)" strokeWidth="2.5" />
          <circle cx="300" cy="300" r="180" fill="none" stroke="#c9a45c" strokeOpacity="0.4" strokeWidth="1" />
          {['ANTIQUITAS', 'MEDIUM AEVUM', 'RENASCENTIA', 'CLASSICISMUS', 'ROMANTISMUS', 'REALISMUS', 'SAECULUM XX'].map((w, i) => (
            <text key={w} fontFamily="Cormorant Garamond, serif" fontSize="13" letterSpacing="4" fill="#e5c98c" opacity="0.8">
              <textPath href="#pcirc" startOffset={`${(i / 7) * 100}%`}>{w} ✦</textPath>
            </text>
          ))}
          <path id="pcirc" d="M300,300 m-165,0 a165,165 0 1,1 330,0 a165,165 0 1,1 -330,0" fill="none" />
        </g>
        <g className="hands">
          <line x1="300" y1="300" x2="300" y2="170" stroke="url(#pg)" strokeWidth="4" strokeLinecap="round" className="hand-h" />
          <line x1="300" y1="300" x2="400" y2="300" stroke="url(#pg)" strokeWidth="2.5" strokeLinecap="round" className="hand-m" />
          <circle cx="300" cy="300" r="9" fill="url(#pg)" />
        </g>
      </svg>
      <div className="portal-dust">
        {Array.from({ length: 22 }).map((_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.7) % 9}s`, animationDuration: `${8 + (i % 6)}s` }} />
        ))}
      </div>
    </div>
  );
}

function LibraryHall() {
  const shelf = (side: 'left' | 'right') => (
    <div className={`hall-wall ${side}`}>
      {Array.from({ length: 6 }).map((_, r) => (
        <div key={r} className="hall-shelf">
          {Array.from({ length: 34 }).map((__, i) => (
            <span key={i} style={{ height: `${62 + ((i * 29 + r * 11) % 34)}%`, width: `${8 + ((i * 7 + r * 3) % 7)}px`, background: ['#3a1a1f', '#2b1d13', '#4a3218', '#1f2420', '#2a1a2a'][(i + r) % 5] }} />
          ))}
        </div>
      ))}
    </div>
  );
  return (
    <div className="hall" aria-hidden="true">
      {shelf('left')}
      {shelf('right')}
      <div className="hall-arch" />
      <div className="hall-floor" />
      <div className="hall-candles">{[12, 30, 70, 88].map((x) => <i key={x} style={{ left: `${x}%` }} />)}</div>
    </div>
  );
}

export default function Home() {
  useTitle('');
  const media = useMedia();
  const featured = [...characters].sort((a, b) => Number(Boolean(media?.portraits[b.id])) - Number(Boolean(media?.portraits[a.id]))).slice(0, 8);

  return (
    <div className="home">
      <section className="hero">
        <LibraryHall />
        <Portal />
        <div className="hero-vignette" />
        <div className="container hero-content">
          <div className="eyebrow reveal" style={{ animationDelay: '0.1s' }}>Путешествие сквозь эпохи: история, литература и искусственный интеллект</div>
          <h1 className="hero-title reveal" style={{ animationDelay: '0.25s' }}>
            <span>LITERARY</span> <span>TIME MACHINE</span> <em>AI</em>
          </h1>
          <div className="hero-sub reveal" style={{ animationDelay: '0.4s' }}>Литературная машина времени</div>
          <p className="hero-welcome reveal" style={{ animationDelay: '0.55s' }}>Добро пожаловать в мир, где литература оживает!</p>
          <p className="lead hero-lead reveal" style={{ animationDelay: '0.7s' }}>
            Войдите в золотой портал старинной библиотеки: путешествуйте по литературным эпохам, знакомьтесь с писателями, слушайте оживших героев классики, беседуйте с ними, проходите викторины и исследуйте тексты с помощью искусственного интеллекта.
          </p>
          <div className="hero-cta reveal" style={{ animationDelay: '0.85s' }}>
            <Link to="/eras" className="btn btn-gold btn-lg">⌛ Начать путешествие</Link>
            <Link to="/heroes" className="btn btn-lg">🎭 Встретить героев</Link>
          </div>
        </div>
        <a href="#sections" className="scroll-hint" aria-label="Прокрутить вниз">↓</a>
      </section>

      <section className="era-ribbon">
        <div className="container era-ribbon-inner">
          {eras.map((e, i) => (
            <Link key={e.id} to={`/eras/${e.id}`} className="era-pill" style={{ animationDelay: `${i * 0.06}s` }}>
              <span className="era-pill-sym" aria-hidden="true">{e.symbol}</span>
              <span><b>{e.name}</b><small>{e.period}</small></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section" id="sections">
        <div className="container">
          <div className="center" style={{ marginBottom: 40 }}>
            <div className="eyebrow">Залы музея</div>
            <h2>Что ждёт вас в машине времени</h2>
            <p className="muted" style={{ maxWidth: 640, margin: '0 auto' }}>Десять залов цифрового литературного музея — каждый открывает литературу с новой стороны.</p>
          </div>
          <div className="halls-grid">
            {SECTIONS.map((s, i) => (
              <Link key={s.to} to={s.to} className="card card-corner section-card reveal" style={{ animationDelay: `${i * 0.05}s` }}>
                <div className="section-icon" aria-hidden="true">{s.icon}</div>
                <h3>{s.title}</h3>
                <p className="muted small" style={{ margin: 0 }}>{s.text}</p>
                <span className="section-go">Войти →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section featured">
        <div className="container">
          <div className="row-head">
            <div>
              <div className="eyebrow">Главный зал</div>
              <h2>Ожившие литературные герои</h2>
              <p className="muted" style={{ maxWidth: 620 }}>Каждый герой представляется от первого лица в кинематографической сцене своей эпохи — а затем готов к разговору.</p>
            </div>
            <Link to="/heroes" className="btn">Все 5 героев →</Link>
          </div>
          <div className="hero-strip">
            {featured.map((c) => (
              <Link key={c.id} to={`/heroes/${c.id}`} className="strip-card">
                <Portrait c={c} />
                <div className="strip-info">
                  <em>{c.year}</em>
                  <b>{c.name}</b>
                  <span>{c.author} · «{c.work}»</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section idea">
        <div className="container idea-grid">
          <div>
            <div className="eyebrow">Идея проекта</div>
            <h2>Литература, которую можно услышать и спросить</h2>
            <p className="lead">
              Классика часто кажется далёкой. Литературная машина времени возвращает её к жизни: вы не читаете о героях — вы встречаете их.
            </p>
            <p className="muted">
              Искусственный интеллект здесь — не замена книге, а проводник к ней. Герои говорят голосом своей эпохи и опираются на текст произведения; когда чего-то в книге нет, они честно об этом говорят. Лаборатория и помощник учат видеть устройство текста, а викторины и словарь помогают закрепить знания.
            </p>
            <div className="steps">
              <div><b>1</b><span>Выберите эпоху на шкале времени</span></div>
              <div><b>2</b><span>Увидьте и услышьте героя</span></div>
              <div><b>3</b><span>Задайте ему свои вопросы</span></div>
              <div><b>4</b><span>Проверьте себя в викторине</span></div>
            </div>
          </div>
          <div className="stats">
            <div><b>7</b><span>литературных эпох</span></div>
            <div><b>{characters.length}</b><span>оживших героев</span></div>
            <div><b>{writers.length}</b><span>великих писателей</span></div>
            <div><b>{questions.length}</b><span>вопросов викторины</span></div>
            <div><b>{works.length}</b><span>произведений в библиотеке</span></div>
            <div><b>{terms.length}</b><span>терминов в словаре</span></div>
          </div>
        </div>
      </section>

      <section className="section center">
        <div className="container">
          <blockquote className="big-quote">
            «Я к вам пишу — чего же боле?<br />Что я могу ещё сказать?»
            <cite>А. С. Пушкин, «Евгений Онегин», письмо Татьяны</cite>
          </blockquote>
          <Link to="/heroes/tatiana" className="btn btn-burgundy btn-lg" style={{ marginTop: 28 }}>Поговорить с Татьяной</Link>
        </div>
      </section>
    </div>
  );
}
