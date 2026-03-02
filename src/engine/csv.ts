import type { Item, Category } from '../types';

export function exportItemsToCSV(items: Item[], categories: Category[]): string {
  const catMap = new Map(categories.map(c => [c.id, c.name]));
  const header = 'Name,Part Number,Category,Vendor Cost,UOM,Pack Size,Margin Override,Shipping Override,Tariff Override';
  const rows = items.map(item => {
    const catName = catMap.get(item.categoryId) ?? '';
    return [
      `"${item.name}"`,
      `"${item.partNumber}"`,
      `"${catName}"`,
      item.vendorCost,
      item.uom,
      item.packSize,
      item.marginOverride ?? '',
      item.shippingOverride ?? '',
      item.tariffOverride ?? '',
    ].join(',');
  });
  return [header, ...rows].join('\n');
}

export function parseItemsFromCSV(
  csvText: string,
  categories: Category[]
): Partial<Item>[] {
  const lines = csvText.trim().split('\n');
  if (lines.length < 2) return [];
  const catNameMap = new Map(categories.map(c => [c.name.toLowerCase(), c.id]));

  return lines.slice(1).map(line => {
    // Simple CSV parse (handles quoted strings)
    const cols = line.match(/(".*?"|[^,]+)/g)?.map(s => s.replace(/^"|"$/g, '').trim()) ?? [];
    const catId = catNameMap.get((cols[2] ?? '').toLowerCase()) ?? '';
    return {
      name: cols[0] ?? '',
      partNumber: cols[1] ?? '',
      categoryId: catId,
      vendorCost: parseFloat(cols[3] ?? '0') || 0,
      uom: (cols[4] as Item['uom']) ?? 'each',
      packSize: parseFloat(cols[5] ?? '1') || 1,
      marginOverride: cols[6] ? parseFloat(cols[6]) : undefined,
      shippingOverride: cols[7] ? parseFloat(cols[7]) : undefined,
      tariffOverride: cols[8] ? parseFloat(cols[8]) : undefined,
    };
  });
}

export function exportFixtureSummaryCSV(
  fixtureName: string,
  components: Array<{
    componentType: string;
    itemName: string;
    quantity: number;
    vendorCostSubtotal: number;
    landedCostSubtotal: number;
    listPriceSubtotal: number;
    tierBronze: number;
    tierSilver: number;
    tierGold: number;
    tierDiamond: number;
  }>
): string {
  const header = 'Fixture,Component Type,Item,Quantity,Vendor Cost,Landed Cost,List Price,Bronze,Silver,Gold,Diamond';
  const rows = components.map(c =>
    [
      `"${fixtureName}"`,
      c.componentType,
      `"${c.itemName}"`,
      c.quantity.toFixed(2),
      c.vendorCostSubtotal.toFixed(2),
      c.landedCostSubtotal.toFixed(2),
      c.listPriceSubtotal.toFixed(2),
      c.tierBronze.toFixed(2),
      c.tierSilver.toFixed(2),
      c.tierGold.toFixed(2),
      c.tierDiamond.toFixed(2),
    ].join(',')
  );
  return [header, ...rows].join('\n');
}
