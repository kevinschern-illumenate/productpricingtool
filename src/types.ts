export type UnitOfMeasure = 'ft' | 'inch' | 'each' | 'meter' | 'roll' | 'set';

export type RoundingRule = 'none' | 'nearest_0.01' | 'nearest_0.10' | 'nearest_0.25' | 'nearest_1.00';

export type AdderMode = 'multiplicative' | 'additive';

export interface GlobalSettings {
  adderMode: AdderMode; // how shipping/tariff are applied
}

export interface Category {
  id: string;
  name: string;
  defaultMargin: number; // e.g. 0.50 = 50%
  shippingAddon: number; // e.g. 0.05 = 5%
  tariffAddon: number;   // e.g. 0.10 = 10%
  wasteFactor: number;   // e.g. 0.02 = 2%
  roundingRule: RoundingRule;
  defaultUom: UnitOfMeasure;
}

export interface Item {
  id: string;
  name: string;
  partNumber: string;
  categoryId: string;
  vendorCost: number;
  uom: UnitOfMeasure;
  packSize: number; // e.g. 5 for a 5m roll
  // optional overrides
  marginOverride?: number;
  shippingOverride?: number;
  tariffOverride?: number;
}

export type QuantityRuleType = 'per_foot' | 'per_run' | 'interval' | 'fixed' | 'wattage_based';

export interface QuantityRule {
  type: QuantityRuleType;
  ratePerFoot?: number;       // for per_foot
  perRunQty?: number;          // for per_run
  spacingFt?: number;          // for interval
  endBonus?: number;           // for interval
  fixedQty?: number;           // for fixed
  psuWattage?: number;         // for wattage_based
  wattsPerFoot?: number;       // for wattage_based
}

export type ComponentType = 'profile' | 'lens' | 'tape' | 'accessory' | 'endcap' | 'power_supply';

export interface FixtureComponent {
  id: string;
  componentType: ComponentType;
  itemId: string;        // references an Item
  quantityRule: QuantityRule;
  wasteFactor: number;   // override per component if desired
}

export interface Fixture {
  id: string;
  name: string;
  lengthFt: number;
  lengthIn: number;     // additional inches
  quantity: number;      // number of runs
  cutAllowanceIn: number; // extra inches per run
  components: FixtureComponent[];
  createdAt: string;
  updatedAt: string;
}

// Pricing result types
export interface TierPrices {
  bronze: number;  // 40% off list (×0.60)
  silver: number;  // 45% off list (×0.55)
  gold: number;    // 50% off list (×0.50)
  diamond: number; // 55% off list (×0.45)
}

export interface ItemPricingResult {
  vendorCost: number;
  landedCost: number;
  listPrice: number;
  tierPrices: TierPrices;
}

export interface ComponentPricingResult {
  component: FixtureComponent;
  item: Item;
  category: Category;
  quantity: number;
  vendorCostSubtotal: number;
  landedCostSubtotal: number;
  listPriceSubtotal: number;
  tierSubtotals: TierPrices;
}

export interface FixturePricingResult {
  fixture: Fixture;
  components: ComponentPricingResult[];
  totalVendorCost: number;
  totalLandedCost: number;
  totalListPrice: number;
  totalTierPrices: TierPrices;
  totalLengthFt: number; // total length considering quantity
  perFootLandedCost: number;
  perFootListPrice: number;
  perFootTierPrices: TierPrices;
  costDrivers: Record<ComponentType, number>; // percentage of total landed cost
}
