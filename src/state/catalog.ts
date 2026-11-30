import { useEffect, useState } from 'react';
import { shop } from '../api/shop';
import type { Category } from '../api/types';
import type { Lang } from '../i18n';

let cache: Promise<Category[]> | null = null;

/** Categories change rarely: loaded once per page visit. */
export function loadCategories() {
  if (!cache) {
    cache = shop.categories().then((r) => {
      if (!r.ok) { cache = null; return []; }
      return r.data ?? [];
    });
  }
  return cache;
}

export function useCategories() {
  const [list, setList] = useState<Category[]>([]);
  useEffect(() => { let on = true; loadCategories().then((c) => on && setList(c)); return () => { on = false; }; }, []);
  return list;
}

/** A category is a root when it has no parent or is its own parent (the Milk Powder case). */
export const isRoot = (c: Category) => c.parentId == null || c.parentId === 0 || c.parentId === c.categoryId;
export const childrenOf = (all: Category[], id: number) => all.filter((c) => !isRoot(c) && c.parentId === id);
export const roots = (all: Category[]) => all.filter(isRoot);

export function categoryName(c: Category | undefined, lang: Lang) {
  if (!c) return '';
  const local = lang === 'ru' ? c.categoryNameRu : lang === 'uz' ? c.categoryNameUz : undefined;
  return (local && local.trim()) || c.categoryName || '';
}
