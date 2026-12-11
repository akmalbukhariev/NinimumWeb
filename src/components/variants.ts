import type { Product, Variant } from '../api/types';

/** Same colour list as the web admin picker (VariantPicker): name → dot colour. */
const COLOURS: Record<string, string> = {
  "oq": '#FFFFFF', "qora": '#222222', "kulrang": '#9E9E9E', "qizil": '#E53935', "pushti": '#F06292', "binafsha": '#8E24AA',
  "ko'k": '#1E88E5', "moviy": '#4FC3F7', "yashil": '#43A047', "sariq": '#FDD835', "to'q sariq": '#FB8C00', "jigarrang": '#6D4C41', "bej": '#D7C4A3',
};
const key = (s: string) => s.trim().toLowerCase().replace(/[‘’ʻʼ`´]/g, "'");
export const colourOf = (label?: string) => (label ? COLOURS[key(label)] : undefined);

/** "So'ska (Ko'k)" → "So'ska": cards and the product title show the name without the colour. */
export function baseName(p: Pick<Product, 'name' | 'variant_label'>) {
  const name = (p.name ?? '').trim(), label = p.variant_label?.trim();
  return label && name.endsWith(` (${label})`) ? name.slice(0, -label.length - 3).trim() : name;
}

/** Heading over the buttons: colour when every variant is a known colour, else "variant". */
export const variantsAreColours = (list: Variant[]) => list.every((v) => colourOf(v.variant_label));
