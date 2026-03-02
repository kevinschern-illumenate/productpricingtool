import type {
  Category, Item, GlobalSettings, AdderMode, RoundingRule,
  TierPrices, ItemPricingResult, QuantityRule,
  FixtureComponent, Fixture, ComponentPricingResult,
  FixturePricingResult, ComponentType
} from '../types';

// --- Rounding ---
export function applyRounding(value: number, rule: RoundingRule): number {
  switch (rule) {
    case 'nearest_0.01': return Math.round(value * 100) / 100;
    case 'nearest_0.10': return Math.round(value * 10) / 10;
    case 'nearest_0.25': return Math.round(value * 4) / 4;
    case 'nearest_1.00': return Math.round(value);
    case 'none':
    default: return value;
  }
}

// --- Landed Cost ---
export function calcLandedCost(
  vendorCost: number,
  shippingPct: number,
  tariffPct: number,
  mode: AdderMode
): number {
  if (mode === 'additive') {
    return vendorCost * (1 + shippingPct + tariffPct);
  }
  // multiplicative (default)
  return vendorCost * (1 + shippingPct) * (1 + tariffPct);
}

// --- List Price ---
export function calcListPrice(landedCost: number, margin: number): number {
  if (margin >= 1) return Infinity;
  return landedCost / (1 - margin);
}

// --- Tier Prices ---
export function calcTierPrices(listPrice: number): TierPrices {
  return {
    bronze: listPrice * 0.60,
    silver: listPrice * 0.55,
    gold: listPrice * 0.50,
    diamond: listPrice * 0.45,
  };
}

// --- Full item pricing (single unit) ---
export function calcItemPricing(
  item: Item,
  category: Category,
  settings: GlobalSettings
): ItemPricingResult {
  const shipping = item.shippingOverride ?? category.shippingAddon;
  const tariff = item.tariffOverride ?? category.tariffAddon;
  const margin = item.marginOverride ?? category.defaultMargin;

  const vendorCost = item.vendorCost;
  const landedCost = calcLandedCost(vendorCost, shipping, tariff, settings.adderMode);
  const rawListPrice = calcListPrice(landedCost, margin);
  const listPrice = applyRounding(rawListPrice, category.roundingRule);
  const tierPrices = calcTierPrices(listPrice);

  return { vendorCost, landedCost, listPrice, tierPrices };
}

// --- Quantity calculation for fixture components ---
export function calcComponentQuantity(
  rule: QuantityRule,
  lengthFt: number,
  runs: number
): number {
  switch (rule.type) {
    case 'per_foot':
      return lengthFt * (rule.ratePerFoot ?? 1) * runs;
    case 'per_run':
      return (rule.perRunQty ?? 1) * runs;
    case 'interval': {
      const spacing = rule.spacingFt ?? 1;
      const endBonus = rule.endBonus ?? 0;
      return (Math.ceil(lengthFt / spacing) + endBonus) * runs;
    }
    case 'fixed':
      return rule.fixedQty ?? 1;
    case 'wattage_based': {
      const totalWattage = (rule.wattsPerFoot ?? 0) * lengthFt * runs;
      const psuWattage = rule.psuWattage ?? 1;
      return Math.ceil(totalWattage / psuWattage);
    }
    default:
      return 0;
  }
}

// --- Component pricing within a fixture ---
export function calcComponentPricing(
  component: FixtureComponent,
  item: Item,
  category: Category,
  lengthFt: number,
  runs: number,
  settings: GlobalSettings
): ComponentPricingResult {
  const rawQty = calcComponentQuantity(component.quantityRule, lengthFt, runs);
  const wasteMultiplier = 1 + component.wasteFactor;
  const quantity = rawQty * wasteMultiplier;

  const shipping = item.shippingOverride ?? category.shippingAddon;
  const tariff = item.tariffOverride ?? category.tariffAddon;
  const margin = item.marginOverride ?? category.defaultMargin;

  const vendorCostSubtotal = item.vendorCost * quantity;
  const landedCostSubtotal = calcLandedCost(vendorCostSubtotal, shipping, tariff, settings.adderMode);
  const rawListSubtotal = calcListPrice(landedCostSubtotal, margin);
  const listPriceSubtotal = applyRounding(rawListSubtotal, category.roundingRule);
  const tierSubtotals = calcTierPrices(listPriceSubtotal);

  return {
    component,
    item,
    category,
    quantity,
    vendorCostSubtotal,
    landedCostSubtotal,
    listPriceSubtotal,
    tierSubtotals,
  };
}

// --- Full fixture pricing ---
export function calcFixturePricing(
  fixture: Fixture,
  items: Item[],
  categories: Category[],
  settings: GlobalSettings
): FixturePricingResult {
  const effectiveLengthFt =
    fixture.lengthFt +
    fixture.lengthIn / 12 +
    (fixture.cutAllowanceIn / 12) * fixture.quantity;

  const itemMap = new Map(items.map(i => [i.id, i]));
  const catMap = new Map(categories.map(c => [c.id, c]));

  const componentResults: ComponentPricingResult[] = fixture.components.map(comp => {
    const item = itemMap.get(comp.itemId);
    const category = item ? catMap.get(item.categoryId) : undefined;
    if (!item || !category) {
      // Return zero result for missing items
      return {
        component: comp,
        item: item ?? { id: '', name: 'Unknown', partNumber: '', categoryId: '', vendorCost: 0, uom: 'each', packSize: 1 } as Item,
        category: category ?? { id: '', name: 'Unknown', defaultMargin: 0, shippingAddon: 0, tariffAddon: 0, wasteFactor: 0, roundingRule: 'none', defaultUom: 'each' } as Category,
        quantity: 0,
        vendorCostSubtotal: 0,
        landedCostSubtotal: 0,
        listPriceSubtotal: 0,
        tierSubtotals: { bronze: 0, silver: 0, gold: 0, diamond: 0 },
      };
    }
    return calcComponentPricing(comp, item, category, effectiveLengthFt, fixture.quantity, settings);
  });

  const totalVendorCost = componentResults.reduce((s, c) => s + c.vendorCostSubtotal, 0);
  const totalLandedCost = componentResults.reduce((s, c) => s + c.landedCostSubtotal, 0);
  const totalListPrice = componentResults.reduce((s, c) => s + c.listPriceSubtotal, 0);
  const totalTierPrices: TierPrices = {
    bronze: componentResults.reduce((s, c) => s + c.tierSubtotals.bronze, 0),
    silver: componentResults.reduce((s, c) => s + c.tierSubtotals.silver, 0),
    gold: componentResults.reduce((s, c) => s + c.tierSubtotals.gold, 0),
    diamond: componentResults.reduce((s, c) => s + c.tierSubtotals.diamond, 0),
  };

  const totalLengthFt = effectiveLengthFt * fixture.quantity;
  const safeDiv = totalLengthFt > 0 ? totalLengthFt : 1;

  // Cost drivers as % of total landed cost
  const costDrivers: Record<ComponentType, number> = {
    profile: 0, lens: 0, tape: 0, accessory: 0, endcap: 0, power_supply: 0,
  };
  if (totalLandedCost > 0) {
    for (const cr of componentResults) {
      costDrivers[cr.component.componentType] += cr.landedCostSubtotal / totalLandedCost;
    }
  }

  return {
    fixture,
    components: componentResults,
    totalVendorCost,
    totalLandedCost,
    totalListPrice,
    totalTierPrices,
    totalLengthFt,
    perFootLandedCost: totalLandedCost / safeDiv,
    perFootListPrice: totalListPrice / safeDiv,
    perFootTierPrices: {
      bronze: totalTierPrices.bronze / safeDiv,
      silver: totalTierPrices.silver / safeDiv,
      gold: totalTierPrices.gold / safeDiv,
      diamond: totalTierPrices.diamond / safeDiv,
    },
    costDrivers,
  };
}
