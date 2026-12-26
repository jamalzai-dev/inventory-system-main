const collections = ['materials', 'categories', 'suppliers'];
const normalize = value => typeof value === 'string' ? value.normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ').trim() : '';
const detail = values => values.filter(value => typeof value === 'string' && value.trim()).join(' · ');

// Search only explicitly permitted inventory fields, never arbitrary state or authentication data.
// Token matching allows, for example, a material name and its category in the same query.
export function searchRecords(state, query, limit = 30) {
  const tokens = normalize(query).split(' ').filter(Boolean);
  const maximum = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 30;
  if (!tokens.length || !maximum || !state) return [];
  const categories = new Map((state.categories || []).map(row => [row.id, row]));
  const suppliers = new Map((state.suppliers || []).map(row => [row.id, row]));
  const groups = [];
  const seen = new Set();
  for (const collection of collections) {
    const matches = [];
    for (const row of state[collection] || []) {
      const key = `${collection}:${row.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      let values;
      let description;
      if (collection === 'materials') {
        const category = categories.get(row.categoryId)?.name;
        const supplier = suppliers.get(row.supplierId)?.name;
        values = [row.name, row.serial, category, supplier, row.location, row.description, row.responsible];
        description = detail([row.serial, category, row.location]);
      } else if (collection === 'categories') {
        values = [row.name, row.description];
        description = detail([row.description]);
      } else {
        values = [row.name, row.description, row.contact, row.phone, row.email, row.address];
        description = detail([row.contact, row.email, row.phone]);
      }
      const searchable = normalize(values.filter(value => typeof value === 'string').join(' '));
      if (tokens.every(token => searchable.includes(token))) {
        matches.push({ collection, id: row.id, name: row.name, detail: description });
        if (matches.length >= maximum) break;
      }
    }
    if (matches.length) groups.push(matches);
  }
  // Reserve space for distinct entity types even when many materials match a
  // category or supplier name. Keep grouped order and a strict overall cap.
  const results = [];
  groups.forEach((matches, index) => {
    const remainingGroups = groups.length - index - 1;
    const available = Math.max(0, maximum - results.length);
    const take = Math.min(matches.length, Math.max(available > 0 ? 1 : 0, available - remainingGroups));
    results.push(...matches.slice(0, take));
  });
  return results;
}
