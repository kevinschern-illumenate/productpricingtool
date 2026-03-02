import { describe, it, expect } from 'vitest';
import {
  applyRounding,
  calcLandedCost,
  calcListPrice,
  calcTierPrices,
  calcItemPricing,
  calcComponentQuantity,
  calcComponentPricing,
  calcFixturePricing,
} from '../engine/pricing';
import type {
  Category,
  Item,
  GlobalSettings,
  QuantityRule,
  FixtureComponent,
  Fixture,
} from '../types';

// --- Helpers ---
const makeCategory = (overrides?: Partial<Category>): Category => ({
  id: 'cat-1',
  name: 'Test Category',
  defaultMargin: 0.5,
  shippingAddon: 0.05,
  tariffAddon: 0.10,
  wasteFactor: 0,
  roundingRule: 'none',
  defaultUom: 'ft',
  ...overrides,
});

const makeItem = (overrides?: Partial<Item>): Item => ({
  id: 'item-1',
  name: 'Test Item',
  partNumber: 'TP-001',
  categoryId: 'cat-1',
  vendorCost: 10,
  uom: 'ft',
  packSize: 1,
  ...overrides,
});

const defaultSettings: GlobalSettings = { adderMode: 'multiplicative' };

// --- Rounding ---
describe('applyRounding', () => {
  it('returns value unchanged for "none"', () => {
    expect(applyRounding(1.23456, 'none')).toBe(1.23456);
  });
  it('rounds to nearest 0.01', () => {
    expect(applyRounding(1.235, 'nearest_0.01')).toBeCloseTo(1.24, 5);
  });
  it('rounds to nearest 0.10', () => {
    expect(applyRounding(1.25, 'nearest_0.10')).toBeCloseTo(1.3, 5);
  });
  it('rounds to nearest 0.25', () => {
    expect(applyRounding(1.30, 'nearest_0.25')).toBeCloseTo(1.25, 5);
  });
  it('rounds to nearest 1.00', () => {
    expect(applyRounding(1.6, 'nearest_1.00')).toBe(2);
  });
});

// --- Landed Cost ---
describe('calcLandedCost', () => {
  it('multiplicative: vendorCost × (1 + shipping) × (1 + tariff)', () => {
    // 10 × 1.05 × 1.10 = 11.55
    expect(calcLandedCost(10, 0.05, 0.10, 'multiplicative')).toBeCloseTo(11.55, 5);
  });
  it('additive: vendorCost × (1 + shipping + tariff)', () => {
    // 10 × (1 + 0.05 + 0.10) = 11.50
    expect(calcLandedCost(10, 0.05, 0.10, 'additive')).toBeCloseTo(11.50, 5);
  });
  it('zero adders return vendor cost', () => {
    expect(calcLandedCost(50, 0, 0, 'multiplicative')).toBe(50);
  });
});

// --- List Price ---
describe('calcListPrice', () => {
  it('computes listPrice = landedCost / (1 - margin)', () => {
    // 11.55 / (1 - 0.50) = 23.10
    expect(calcListPrice(11.55, 0.5)).toBeCloseTo(23.10, 5);
  });
  it('returns Infinity when margin is 1 (100%)', () => {
    expect(calcListPrice(10, 1)).toBe(Infinity);
  });
  it('returns landedCost when margin is 0', () => {
    expect(calcListPrice(10, 0)).toBe(10);
  });
});

// --- Tier Prices ---
describe('calcTierPrices', () => {
  it('computes correct discounts off list', () => {
    const list = 100;
    const tiers = calcTierPrices(list);
    expect(tiers.bronze).toBeCloseTo(60, 5);  // 40% off
    expect(tiers.silver).toBeCloseTo(55, 5);  // 45% off
    expect(tiers.gold).toBeCloseTo(50, 5);    // 50% off
    expect(tiers.diamond).toBeCloseTo(45, 5); // 55% off
  });
});

// --- Full item pricing ---
describe('calcItemPricing', () => {
  it('computes full pipeline with defaults', () => {
    const cat = makeCategory();
    const item = makeItem({ vendorCost: 10 });
    const result = calcItemPricing(item, cat, defaultSettings);

    // Landed = 10 × 1.05 × 1.10 = 11.55
    expect(result.landedCost).toBeCloseTo(11.55, 4);
    // List = 11.55 / (1 - 0.50) = 23.10
    expect(result.listPrice).toBeCloseTo(23.10, 4);
    // Bronze = 23.10 × 0.60 = 13.86
    expect(result.tierPrices.bronze).toBeCloseTo(13.86, 4);
  });

  it('respects item-level overrides', () => {
    const cat = makeCategory({ shippingAddon: 0.05, tariffAddon: 0.10, defaultMargin: 0.50 });
    const item = makeItem({
      vendorCost: 20,
      shippingOverride: 0.0,
      tariffOverride: 0.0,
      marginOverride: 0.40,
    });
    const result = calcItemPricing(item, cat, defaultSettings);

    // Landed = 20 × 1.0 × 1.0 = 20
    expect(result.landedCost).toBeCloseTo(20, 4);
    // List = 20 / (1 - 0.40) = 33.3333
    expect(result.listPrice).toBeCloseTo(33.3333, 2);
  });

  it('applies rounding rule', () => {
    const cat = makeCategory({ roundingRule: 'nearest_1.00' });
    const item = makeItem({ vendorCost: 10 });
    const result = calcItemPricing(item, cat, defaultSettings);
    // Without rounding list = 23.10, with nearest_1.00 = 23.00
    expect(result.listPrice).toBe(23);
  });
});

// --- Quantity calculations ---
describe('calcComponentQuantity', () => {
  it('per_foot: length × rate × runs', () => {
    const rule: QuantityRule = { type: 'per_foot', ratePerFoot: 1 };
    expect(calcComponentQuantity(rule, 18, 1)).toBe(18);
    expect(calcComponentQuantity(rule, 18, 2)).toBe(36);
  });

  it('per_run: perRunQty × runs', () => {
    const rule: QuantityRule = { type: 'per_run', perRunQty: 2 };
    expect(calcComponentQuantity(rule, 18, 1)).toBe(2);
    expect(calcComponentQuantity(rule, 18, 3)).toBe(6);
  });

  it('interval: ceil(length / spacing) + endBonus per run', () => {
    const rule: QuantityRule = { type: 'interval', spacingFt: 2, endBonus: 1 };
    // ceil(18 / 2) + 1 = 10 per run
    expect(calcComponentQuantity(rule, 18, 1)).toBe(10);
    expect(calcComponentQuantity(rule, 18, 2)).toBe(20);
  });

  it('fixed: always fixedQty', () => {
    const rule: QuantityRule = { type: 'fixed', fixedQty: 3 };
    expect(calcComponentQuantity(rule, 18, 5)).toBe(3);
  });

  it('wattage_based: ceil(totalWattage / psuWattage)', () => {
    const rule: QuantityRule = { type: 'wattage_based', wattsPerFoot: 4.4, psuWattage: 96 };
    // total watts = 4.4 × 18 × 1 = 79.2, ceil(79.2 / 96) = 1
    expect(calcComponentQuantity(rule, 18, 1)).toBe(1);
    // total watts = 4.4 × 18 × 2 = 158.4, ceil(158.4 / 96) = 2
    expect(calcComponentQuantity(rule, 18, 2)).toBe(2);
  });
});

// --- Component pricing ---
describe('calcComponentPricing', () => {
  it('applies waste factor to quantity', () => {
    const cat = makeCategory({ shippingAddon: 0, tariffAddon: 0, defaultMargin: 0 });
    const item = makeItem({ vendorCost: 1 });
    const comp: FixtureComponent = {
      id: 'comp-1',
      componentType: 'tape',
      itemId: 'item-1',
      quantityRule: { type: 'per_foot', ratePerFoot: 1 },
      wasteFactor: 0.05, // 5% waste
    };
    const result = calcComponentPricing(comp, item, cat, 10, 1, defaultSettings);
    // qty = 10 × 1 × 1 × 1.05 = 10.5
    expect(result.quantity).toBeCloseTo(10.5, 5);
    expect(result.vendorCostSubtotal).toBeCloseTo(10.5, 5);
  });
});

// --- Full fixture pricing ---
describe('calcFixturePricing', () => {
  it('computes totals and per-foot for a simple fixture', () => {
    const cat = makeCategory({ shippingAddon: 0, tariffAddon: 0, defaultMargin: 0.5 });
    const item = makeItem({ vendorCost: 2, categoryId: 'cat-1' });
    const fixture: Fixture = {
      id: 'fix-1',
      name: 'Test Fixture',
      lengthFt: 10,
      lengthIn: 0,
      quantity: 1,
      cutAllowanceIn: 0,
      components: [
        {
          id: 'comp-1',
          componentType: 'profile',
          itemId: 'item-1',
          quantityRule: { type: 'per_foot', ratePerFoot: 1 },
          wasteFactor: 0,
        },
      ],
      createdAt: '',
      updatedAt: '',
    };

    const result = calcFixturePricing(fixture, [item], [cat], defaultSettings);

    // qty = 10, vendor = 10 × 2 = 20
    expect(result.totalVendorCost).toBeCloseTo(20, 4);
    // landed = 20 (no adders)
    expect(result.totalLandedCost).toBeCloseTo(20, 4);
    // list = 20 / (1 - 0.5) = 40
    expect(result.totalListPrice).toBeCloseTo(40, 4);
    // per foot = 40 / 10 = 4
    expect(result.perFootListPrice).toBeCloseTo(4, 4);
    // cost driver: profile = 100%
    expect(result.costDrivers.profile).toBeCloseTo(1, 5);
  });

  it('handles cut allowance and multiple runs', () => {
    const cat = makeCategory({ shippingAddon: 0, tariffAddon: 0, defaultMargin: 0 });
    const item = makeItem({ vendorCost: 1, categoryId: 'cat-1' });
    const fixture: Fixture = {
      id: 'fix-2',
      name: 'Multi-Run',
      lengthFt: 10,
      lengthIn: 6, // +0.5 ft
      quantity: 2,
      cutAllowanceIn: 6, // +0.5 ft per run = 1 ft total
      components: [
        {
          id: 'comp-1',
          componentType: 'tape',
          itemId: 'item-1',
          quantityRule: { type: 'per_foot', ratePerFoot: 1 },
          wasteFactor: 0,
        },
      ],
      createdAt: '',
      updatedAt: '',
    };

    const result = calcFixturePricing(fixture, [item], [cat], defaultSettings);

    // effectiveLengthFt = 10 + 6/12 + (6/12)*2 = 10 + 0.5 + 1 = 11.5
    // per_foot qty = 11.5 * 1 * 2 = 23
    expect(result.totalVendorCost).toBeCloseTo(23, 4);
    // totalLengthFt = 11.5 * 2 = 23
    expect(result.totalLengthFt).toBeCloseTo(23, 4);
  });
});
