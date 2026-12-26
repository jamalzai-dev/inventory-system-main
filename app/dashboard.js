import { stockStatus, compare } from './decimal.js';

// A material record is the shared unit for every dashboard statistic and chart.
// Stock quantities can describe different units and are never summed here.
export function summarizeInventory(state) {
  const summary = { total: state.materials.length, good: 0, low: 0, out: 0 };
  const categoryCounts = new Map(state.categories.map(category => [category.id, 0]));
  for (const material of state.materials) {
    summary[stockStatus(material)] += 1;
    categoryCounts.set(material.categoryId, (categoryCounts.get(material.categoryId) || 0) + 1);
  }
  summary.categories = state.categories.map(category => ({
    id: category.id, name: category.name, count: categoryCounts.get(category.id)
  }));
  return summary;
}

const normalize = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase().trim();
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const compareText = (a, b) => collator.compare(String(a ?? ''), String(b ?? ''));
const compareId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
const timestamp = value => {
  const parsed = Date.parse(value || '');
  return Number.isFinite(parsed) ? parsed : -Infinity;
};

// Preview and full-list filtering share this selector. Only existing public
// material fields and the names of their related records are searchable.
export function filterMaterials(state, { query = '', category = '', status = '', sort = 'recent' } = {}) {
  const needle = normalize(query);
  const categoryNames = new Map(state.categories.map(record => [record.id, record.name]));
  const supplierNames = new Map(state.suppliers.map(record => [record.id, record.name]));
  const matches = state.materials.filter(material => {
    if (category && material.categoryId !== category) return false;
    if (status && stockStatus(material) !== status) return false;
    return !needle || [
      material.name, material.serial, material.location, material.description,
      material.responsible, material.condition, material.unit, material.purchaseDate,
      categoryNames.get(material.categoryId), supplierNames.get(material.supplierId)
    ].some(value => normalize(value).includes(needle));
  });
  return matches.sort((a, b) => {
    let difference;
    switch (sort) {
      case 'name': difference = compareText(a.name, b.name); break;
      case 'category': difference = compareText(categoryNames.get(a.categoryId), categoryNames.get(b.categoryId)); break;
      case 'quantity': difference = compare(a.quantity, b.quantity); break;
      case 'status': difference = compareText(stockStatus(a), stockStatus(b)); break;
      default: {
        const aTime = timestamp(a.createdAt), bTime = timestamp(b.createdAt);
        difference = aTime === bTime ? compareText(a.name, b.name) : aTime > bTime ? -1 : 1;
      }
    }
    return difference || compareId(a, b);
  });
}
