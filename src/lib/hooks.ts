import { useEffect, useState } from 'react';
import { getHealth, getMedia, type Health, type MediaManifest } from './api';

export function useHealth() {
  const [h, setH] = useState<Health | null>(null);
  useEffect(() => {
    getHealth().then(setH);
  }, []);
  return h;
}

export function useMedia() {
  const [m, setM] = useState<MediaManifest | null>(null);
  useEffect(() => {
    getMedia().then(setM);
  }, []);
  return m;
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} — Литературная машина времени` : 'LITERARY TIME MACHINE AI — Литературная машина времени';
  }, [title]);
}

export const plural = (n: number, one: string, few: string, many: string) => {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
};

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').trim();
