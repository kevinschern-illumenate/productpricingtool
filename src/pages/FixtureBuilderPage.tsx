import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../store/AppContext';
import { calcFixturePricing } from '../engine/pricing';
import type { Fixture, FixtureComponent, QuantityRuleType, ComponentType } from '../types';

const COMPONENT_TYPES: { value: ComponentType; label: string }[] = [
  { value: 'profile', label: 'Profile' },
  { value: 'lens', label: 'Lens' },
  { value: 'tape', label: 'LED Tape' },
  { value: 'accessory', label: 'Accessory' },
  { value: 'endcap', label: 'Endcap' },
  { value: 'power_supply', label: 'Power Supply' },
];

const RULE_TYPES: { value: QuantityRuleType; label: string }[] = [
  { value: 'per_foot', label: 'Per Foot' },
  { value: 'per_run', label: 'Per Run' },
  { value: 'interval', label: 'Interval' },
  { value: 'fixed', label: 'Fixed Qty' },
  { value: 'wattage_based', label: 'Wattage Based' },
];

export default function FixtureBuilderPage() {
  const { state, dispatch, newId } = useAppContext();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [lengthFt, setLengthFt] = useState(18);
  const [lengthIn, setLengthIn] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [cutAllowanceIn, setCutAllowanceIn] = useState(0);
  const [components, setComponents] = useState<FixtureComponent[]>([]);

  const addComponent = () => {
    setComponents(prev => [
      ...prev,
      {
        id: newId(),
        componentType: 'profile',
        itemId: '',
        quantityRule: { type: 'per_foot', ratePerFoot: 1 },
        wasteFactor: 0,
      },
    ]);
  };

  const removeComponent = (id: string) => {
    setComponents(prev => prev.filter(c => c.id !== id));
  };

  const updateComponent = (id: string, updates: Partial<FixtureComponent>) => {
    setComponents(prev =>
      prev.map(c => (c.id === id ? { ...c, ...updates } : c))
    );
  };

  const fixture: Fixture = {
    id: '',
    name: name || 'Untitled Fixture',
    lengthFt,
    lengthIn,
    quantity,
    cutAllowanceIn,
    components,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const pricing = useMemo(() => {
    if (components.length === 0 || components.some(c => !c.itemId)) return null;
    return calcFixturePricing(fixture, state.items, state.categories, state.settings);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, lengthFt, lengthIn, quantity, cutAllowanceIn, components, state.items, state.categories, state.settings]);

  const saveFixture = () => {
    const id = newId();
    const now = new Date().toISOString();
    dispatch({
      type: 'ADD_FIXTURE',
      payload: { ...fixture, id, createdAt: now, updatedAt: now },
    });
    navigate('/fixtures');
  };

  const fmt = (n: number) => `$${n.toFixed(2)}`;
  const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

  return (
    <div className="max-w-5xl">
      <h2 className="text-2xl font-bold mb-6">Fixture System Builder</h2>

      {/* Basic fixture info */}
      <div className="bg-white rounded-lg shadow p-4 mb-4">
        <h3 className="font-semibold mb-3">Fixture Details</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <label className="block col-span-2 md:col-span-1">
            <span className="text-xs text-gray-500">Fixture Name</span>
            <input className="border rounded w-full px-2 py-1 text-sm" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Rainier 1 Standard" />
          </label>
          <label className="block">
            <span className="text-xs text-gray-500">Length (ft)</span>
            <input type="number" min="0" className="border rounded w-full px-2 py-1 text-sm" value={lengthFt} onChange={e => setLengthFt(parseFloat(e.target.value) || 0)} />
          </label>
          <label className="block">
            <span className="text-xs text-gray-500">+ Inches</span>
            <input type="number" min="0" max="11" className="border rounded w-full px-2 py-1 text-sm" value={lengthIn} onChange={e => setLengthIn(parseFloat(e.target.value) || 0)} />
          </label>
          <label className="block">
            <span className="text-xs text-gray-500">Qty (runs)</span>
            <input type="number" min="1" className="border rounded w-full px-2 py-1 text-sm" value={quantity} onChange={e => setQuantity(parseInt(e.target.value) || 1)} />
          </label>
          <label className="block">
            <span className="text-xs text-gray-500">Cut Allowance (in)</span>
            <input type="number" min="0" className="border rounded w-full px-2 py-1 text-sm" value={cutAllowanceIn} onChange={e => setCutAllowanceIn(parseFloat(e.target.value) || 0)} />
          </label>
        </div>
      </div>

      {/* Components */}
      <div className="bg-white rounded-lg shadow p-4 mb-4">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-semibold">Components</h3>
          <button onClick={addComponent} className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700">
            + Add Component
          </button>
        </div>
        {components.length === 0 && (
          <p className="text-center text-gray-400 py-6 text-sm">No components added. Click &quot;+ Add Component&quot; to start building.</p>
        )}
        {components.map((comp, idx) => (
          <div key={comp.id} className="border rounded p-3 mb-3">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-600">Component #{idx + 1}</span>
              <button onClick={() => removeComponent(comp.id)} className="text-red-500 hover:underline text-xs">Remove</button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              <label className="block">
                <span className="text-xs text-gray-500">Type</span>
                <select className="border rounded w-full px-2 py-1 text-sm" value={comp.componentType} onChange={e => updateComponent(comp.id, { componentType: e.target.value as ComponentType })}>
                  {COMPONENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </label>
              <label className="block col-span-2 md:col-span-1">
                <span className="text-xs text-gray-500">Item</span>
                <select className="border rounded w-full px-2 py-1 text-sm" value={comp.itemId} onChange={e => updateComponent(comp.id, { itemId: e.target.value })}>
                  <option value="">Select item...</option>
                  {state.items.map(item => (
                    <option key={item.id} value={item.id}>{item.name} ({item.partNumber})</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs text-gray-500">Qty Rule</span>
                <select className="border rounded w-full px-2 py-1 text-sm" value={comp.quantityRule.type}
                  onChange={e => {
                    const type = e.target.value as QuantityRuleType;
                    const defaults: Record<QuantityRuleType, typeof comp.quantityRule> = {
                      per_foot: { type: 'per_foot', ratePerFoot: 1 },
                      per_run: { type: 'per_run', perRunQty: 2 },
                      interval: { type: 'interval', spacingFt: 2, endBonus: 0 },
                      fixed: { type: 'fixed', fixedQty: 1 },
                      wattage_based: { type: 'wattage_based', wattsPerFoot: 4.4, psuWattage: 96 },
                    };
                    updateComponent(comp.id, { quantityRule: defaults[type] });
                  }}
                >
                  {RULE_TYPES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </label>
              {/* Rule-specific fields */}
              {comp.quantityRule.type === 'per_foot' && (
                <label className="block">
                  <span className="text-xs text-gray-500">Rate/ft</span>
                  <input type="number" step="0.01" className="border rounded w-full px-2 py-1 text-sm" value={comp.quantityRule.ratePerFoot ?? 1}
                    onChange={e => updateComponent(comp.id, { quantityRule: { ...comp.quantityRule, ratePerFoot: parseFloat(e.target.value) || 1 } })} />
                </label>
              )}
              {comp.quantityRule.type === 'per_run' && (
                <label className="block">
                  <span className="text-xs text-gray-500">Qty/run</span>
                  <input type="number" step="1" className="border rounded w-full px-2 py-1 text-sm" value={comp.quantityRule.perRunQty ?? 1}
                    onChange={e => updateComponent(comp.id, { quantityRule: { ...comp.quantityRule, perRunQty: parseFloat(e.target.value) || 1 } })} />
                </label>
              )}
              {comp.quantityRule.type === 'interval' && (
                <>
                  <label className="block">
                    <span className="text-xs text-gray-500">Spacing (ft)</span>
                    <input type="number" step="0.5" className="border rounded w-full px-2 py-1 text-sm" value={comp.quantityRule.spacingFt ?? 2}
                      onChange={e => updateComponent(comp.id, { quantityRule: { ...comp.quantityRule, spacingFt: parseFloat(e.target.value) || 1 } })} />
                  </label>
                  <label className="block">
                    <span className="text-xs text-gray-500">End Bonus</span>
                    <input type="number" step="1" className="border rounded w-full px-2 py-1 text-sm" value={comp.quantityRule.endBonus ?? 0}
                      onChange={e => updateComponent(comp.id, { quantityRule: { ...comp.quantityRule, endBonus: parseInt(e.target.value) || 0 } })} />
                  </label>
                </>
              )}
              {comp.quantityRule.type === 'fixed' && (
                <label className="block">
                  <span className="text-xs text-gray-500">Fixed Qty</span>
                  <input type="number" step="1" className="border rounded w-full px-2 py-1 text-sm" value={comp.quantityRule.fixedQty ?? 1}
                    onChange={e => updateComponent(comp.id, { quantityRule: { ...comp.quantityRule, fixedQty: parseFloat(e.target.value) || 1 } })} />
                </label>
              )}
              {comp.quantityRule.type === 'wattage_based' && (
                <>
                  <label className="block">
                    <span className="text-xs text-gray-500">Watts/ft</span>
                    <input type="number" step="0.1" className="border rounded w-full px-2 py-1 text-sm" value={comp.quantityRule.wattsPerFoot ?? 4.4}
                      onChange={e => updateComponent(comp.id, { quantityRule: { ...comp.quantityRule, wattsPerFoot: parseFloat(e.target.value) || 0 } })} />
                  </label>
                  <label className="block">
                    <span className="text-xs text-gray-500">PSU Wattage</span>
                    <input type="number" step="1" className="border rounded w-full px-2 py-1 text-sm" value={comp.quantityRule.psuWattage ?? 96}
                      onChange={e => updateComponent(comp.id, { quantityRule: { ...comp.quantityRule, psuWattage: parseFloat(e.target.value) || 1 } })} />
                  </label>
                </>
              )}
              <label className="block">
                <span className="text-xs text-gray-500">Waste %</span>
                <input type="number" step="0.01" className="border rounded w-full px-2 py-1 text-sm" value={(comp.wasteFactor * 100).toFixed(1)}
                  onChange={e => updateComponent(comp.id, { wasteFactor: (parseFloat(e.target.value) || 0) / 100 })} />
              </label>
            </div>
          </div>
        ))}
      </div>

      {/* Live pricing output */}
      {pricing && (
        <div className="bg-white rounded-lg shadow p-4 mb-4">
          <h3 className="font-semibold mb-3">Pricing Summary — {fixture.name}</h3>
          <p className="text-xs text-gray-400 mb-3">
            {lengthFt}&apos;{lengthIn > 0 ? ` ${lengthIn}"` : ''} × {quantity} run{quantity > 1 ? 's' : ''} = {pricing.totalLengthFt.toFixed(2)} total ft
          </p>

          {/* Totals */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
            <div className="bg-gray-50 rounded p-3">
              <p className="text-xs text-gray-500">Total Landed Cost</p>
              <p className="text-lg font-bold">{fmt(pricing.totalLandedCost)}</p>
              <p className="text-xs text-gray-400">{fmt(pricing.perFootLandedCost)}/ft</p>
            </div>
            <div className="bg-blue-50 rounded p-3">
              <p className="text-xs text-gray-500">Total List Price</p>
              <p className="text-lg font-bold text-blue-700">{fmt(pricing.totalListPrice)}</p>
              <p className="text-xs text-gray-400">{fmt(pricing.perFootListPrice)}/ft</p>
            </div>
            <div className="bg-green-50 rounded p-3">
              <p className="text-xs text-gray-500">Total Vendor Cost</p>
              <p className="text-lg font-bold text-green-700">{fmt(pricing.totalVendorCost)}</p>
            </div>
          </div>

          {/* Tier pricing */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            {(['bronze', 'silver', 'gold', 'diamond'] as const).map(tier => (
              <div key={tier} className="border rounded p-2 text-center">
                <p className="text-xs text-gray-500 capitalize">{tier}</p>
                <p className="font-semibold">{fmt(pricing.totalTierPrices[tier])}</p>
                <p className="text-xs text-gray-400">{fmt(pricing.perFootTierPrices[tier])}/ft</p>
              </div>
            ))}
          </div>

          {/* Component breakdown */}
          <h4 className="font-medium text-sm mb-2">Component Breakdown</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gray-100">
                <tr>
                  <th className="text-left px-2 py-1">Component</th>
                  <th className="text-left px-2 py-1">Item</th>
                  <th className="text-right px-2 py-1">Qty</th>
                  <th className="text-right px-2 py-1">Vendor</th>
                  <th className="text-right px-2 py-1">Landed</th>
                  <th className="text-right px-2 py-1">List</th>
                  <th className="text-right px-2 py-1">Bronze</th>
                  <th className="text-right px-2 py-1">Silver</th>
                  <th className="text-right px-2 py-1">Gold</th>
                  <th className="text-right px-2 py-1">Diamond</th>
                </tr>
              </thead>
              <tbody>
                {pricing.components.map(cr => (
                  <tr key={cr.component.id} className="border-t">
                    <td className="px-2 py-1 capitalize">{cr.component.componentType.replace('_', ' ')}</td>
                    <td className="px-2 py-1">{cr.item.name}</td>
                    <td className="px-2 py-1 text-right">{cr.quantity.toFixed(2)}</td>
                    <td className="px-2 py-1 text-right">{fmt(cr.vendorCostSubtotal)}</td>
                    <td className="px-2 py-1 text-right">{fmt(cr.landedCostSubtotal)}</td>
                    <td className="px-2 py-1 text-right">{fmt(cr.listPriceSubtotal)}</td>
                    <td className="px-2 py-1 text-right">{fmt(cr.tierSubtotals.bronze)}</td>
                    <td className="px-2 py-1 text-right">{fmt(cr.tierSubtotals.silver)}</td>
                    <td className="px-2 py-1 text-right">{fmt(cr.tierSubtotals.gold)}</td>
                    <td className="px-2 py-1 text-right">{fmt(cr.tierSubtotals.diamond)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cost drivers */}
          <h4 className="font-medium text-sm mt-4 mb-2">Cost Drivers</h4>
          <div className="flex flex-wrap gap-3">
            {Object.entries(pricing.costDrivers)
              .filter(([, v]) => v > 0)
              .sort(([, a], [, b]) => b - a)
              .map(([type, pctVal]) => (
                <div key={type} className="text-xs">
                  <span className="capitalize">{type.replace('_', ' ')}</span>:{' '}
                  <span className="font-semibold">{pct(pctVal)}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Save */}
      <div className="flex gap-2">
        <button
          onClick={saveFixture}
          disabled={components.length === 0 || components.some(c => !c.itemId) || !name}
          className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Save Fixture
        </button>
      </div>
    </div>
  );
}
