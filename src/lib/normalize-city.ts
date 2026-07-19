const COMBINING_DIACRITICAL_MARKS = /[̀-ͯ]/g;

export function normalizeCity(city: string): string {
  return city.normalize('NFD').replace(COMBINING_DIACRITICAL_MARKS, '').trim().toLowerCase();
}
