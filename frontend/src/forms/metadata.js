import { units } from '../../../app/decimal.js';
import { normalizeNumerals } from '../../../app/stock-input.js';

export const fields = {
  materials: [
    'name',
    'categoryId',
    'reorderLevel',
    'location',
    'condition',
    'serial',
    'unit',
    'responsible',
    'supplierId',
    'price',
    'purchaseDate',
    'description',
  ],
  categories: ['name', 'description'],
  suppliers: ['name', 'contact', 'phone', 'email', 'address', 'description'],
};
export const required = (key) => ['name', 'categoryId'].includes(key);
export const numeric = (key) => ['price', 'reorderLevel'].includes(key);

// Whitelist fields for each resource. An omitted field preserves its server value.
export function metadata(collection, values, original) {
  const body = {};
  for (const key of fields[collection]) {
    const raw = values.get(key) ?? '';
    if (original && raw === (original[key] ?? '')) continue;
    let value = raw.trim();
    if (required(key) && !value) return { field: key, code: 'required' };
    if (key === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
      return { field: key, code: 'invalidEmail' };
    if (numeric(key) && value) {
      value = normalizeNumerals(value);
      try {
        units(value, key === 'price' ? 2 : 3);
      } catch {
        return { field: key, code: 'invalidDecimal' };
      }
    }
    body[key] = value || null;
  }
  return { body };
}
