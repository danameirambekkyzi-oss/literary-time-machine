import { characters } from '../../shared/characters';
import { eras } from '../data/eras';
import { writers } from '../data/writers';
import { works } from '../data/library';
import { terms } from '../data/dictionary';
import { events, monthGen } from '../data/calendar';
import { norm } from './hooks';

export interface SearchItem {
  type: string;
  title: string;
  subtitle: string;
  url: string;
  hay: string;
}

export const pages: SearchItem[] = [
  ['Литературные эпохи', 'Интерактивная временная шкала', '/eras'],
  ['Ожившие герои', '5 литературных персонажей', '/heroes'],
  ['Великие писатели', 'Галерея авторов', '/writers'],
  ['Викторина', 'Проверка знаний', '/quiz'],
  ['Литературная лаборатория AI', 'Анализ текста', '/lab'],
  ['ИИ-помощник студента', 'Учебный чат', '/assistant'],
  ['Литературный словарь', 'Термины и понятия', '/dictionary'],
  ['Электронная библиотека', 'Каталог произведений', '/library'],
  ['Литературный календарь', 'Важные даты', '/calendar'],
  ['Литературный переводчик AI', 'Русский, казахский, английский', '/translator'],
  ['Личный кабинет', 'Профиль, избранное, достижения', '/profile'],
].map(([title, subtitle, url]) => ({ type: 'Раздел', title, subtitle, url, hay: norm(`${title} ${subtitle}`) }));

let index: SearchItem[] | null = null;
export function getIndex(): SearchItem[] {
  if (index) return index;
  index = [
    ...pages,
    ...characters.map((c) => ({ type: 'Герой', title: c.name, subtitle: `${c.author}, «${c.work}»`, url: `/heroes/${c.id}`, hay: norm(`${c.name} ${c.work} ${c.author} ${c.tagline} ${c.traits.join(' ')}`) })),
    ...writers.map((w) => ({ type: 'Писатель', title: w.name, subtitle: w.years, url: `/writers/${w.id}`, hay: norm(`${w.name} ${w.works.join(' ')} ${w.short}`) })),
    ...eras.map((e) => ({ type: 'Эпоха', title: e.name, subtitle: e.period, url: `/eras/${e.id}`, hay: norm(`${e.name} ${e.short} ${e.authors.map((a) => a.name).join(' ')}`) })),
    ...works.map((w) => ({ type: 'Книга', title: w.title, subtitle: `${w.author}${w.year ? ', ' + w.year : ''}`, url: `/library/${w.id}`, hay: norm(`${w.title} ${w.author} ${w.genre} ${w.heroes.join(' ')}`) })),
    ...terms.map((t) => ({ type: 'Термин', title: t.term, subtitle: t.category, url: `/dictionary?q=${encodeURIComponent(t.term)}`, hay: norm(`${t.term} ${t.definition}`) })),
    ...events.map((e) => ({ type: 'Дата', title: e.title, subtitle: `${e.day} ${monthGen[e.month - 1]} ${e.year}`, url: `/calendar?month=${e.month}`, hay: norm(`${e.title} ${e.year}`) })),
  ];
  return index;
}

export function search(q: string, limit = 50): SearchItem[] {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const res: { it: SearchItem; s: number }[] = [];
  for (const it of getIndex()) {
    if (!words.every((w) => it.hay.includes(w))) continue;
    const t = norm(it.title);
    const s = (t.startsWith(words[0]) ? 3 : 0) + (t.includes(words.join(' ')) ? 2 : 0) + (it.type === 'Герой' || it.type === 'Писатель' ? 1 : 0);
    res.push({ it, s });
  }
  return res.sort((a, b) => b.s - a.s).slice(0, limit).map((r) => r.it);
}
