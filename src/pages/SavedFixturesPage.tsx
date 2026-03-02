import { useMemo } from 'react';
import { useAppContext } from '../store/AppContext';
import { calcFixturePricing } from '../engine/pricing';
import { exportFixtureSummaryCSV } from '../engine/csv';
import type { FixturePricingResult } from '../types';

export default function SavedFixturesPage() {
  const { state, dispatch, newId } = useAppContext();

  const fixtureResults = useMemo(() => {
    return state.fixtures.map(f => ({
      fixture: f,
      pricing: calcFixturePricing(f, state.items, state.categories, state.settings),
    }));
  }, [state.fixtures, state.items, state.categories, state.settings]);

  const deleteFixture = (id: string) => dispatch({ type: 'DELETE_FIXTURE', payload: id });

  const duplicateFixture = (f: typeof state.fixtures[0]) => {
    const id = newId();
    const now = new Date().toISOString();
    dispatch({
      type: 'ADD_FIXTURE',
      payload: {
        ...f,
        id,
        name: `${f.name} (Copy)`,
        components: f.components.map(c => ({ ...c, id: newId() })),
        createdAt: now,
        updatedAt: now,
      },
    });
  };

  const handleExportCSV = (pr: FixturePricingResult) => {
    const csv = exportFixtureSummaryCSV(
      pr.fixture.name,
      pr.components.map(c => ({
        componentType: c.component.componentType,
        itemName: c.item.name,
        quantity: c.quantity,
        vendorCostSubtotal: c.vendorCostSubtotal,
        landedCostSubtotal: c.landedCostSubtotal,
        listPriceSubtotal: c.listPriceSubtotal,
        tierBronze: c.tierSubtotals.bronze,
        tierSilver: c.tierSubtotals.silver,
        tierGold: c.tierSubtotals.gold,
        tierDiamond: c.tierSubtotals.diamond,
      }))
    );
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pr.fixture.name.replace(/\s+/g, '_')}_bom.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copySummary = (pr: FixturePricingResult) => {
    const fmt = (n: number) => `$${n.toFixed(2)}`;
    const text = [
      `Fixture: ${pr.fixture.name}`,
      `${pr.fixture.lengthFt}'${pr.fixture.lengthIn > 0 ? ` ${pr.fixture.lengthIn}"` : ''} × ${pr.fixture.quantity} run(s)`,
      `Landed: ${fmt(pr.totalLandedCost)} total | ${fmt(pr.perFootLandedCost)}/ft`,
      `List: ${fmt(pr.totalListPrice)} total | ${fmt(pr.perFootListPrice)}/ft`,
      `Bronze (40% off): ${fmt(pr.totalTierPrices.bronze)} | ${fmt(pr.perFootTierPrices.bronze)}/ft`,
      `Silver (45% off): ${fmt(pr.totalTierPrices.silver)} | ${fmt(pr.perFootTierPrices.silver)}/ft`,
      `Gold (50% off): ${fmt(pr.totalTierPrices.gold)} | ${fmt(pr.perFootTierPrices.gold)}/ft`,
      `Diamond (55% off): ${fmt(pr.totalTierPrices.diamond)} | ${fmt(pr.perFootTierPrices.diamond)}/ft`,
    ].join('\n');
    navigator.clipboard.writeText(text);
  };

  const fmt = (n: number) => `$${n.toFixed(2)}`;

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Saved Fixtures</h2>

      {fixtureResults.length === 0 ? (
        <p className="text-center text-gray-400 py-12">No saved fixtures yet. Build one in the Fixture Builder.</p>
      ) : (
        <div className="space-y-6">
          {fixtureResults.map(({ fixture, pricing }) => (
            <div key={fixture.id} className="bg-white rounded-lg shadow p-4">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-semibold text-lg">{fixture.name}</h3>
                  <p className="text-xs text-gray-400">
                    {fixture.lengthFt}&apos;{fixture.lengthIn > 0 ? ` ${fixture.lengthIn}"` : ''} × {fixture.quantity} run(s) · Created {new Date(fixture.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => copySummary(pricing)} className="text-blue-600 hover:underline text-xs">Copy Summary</button>
                  <button onClick={() => handleExportCSV(pricing)} className="text-green-600 hover:underline text-xs">Export CSV</button>
                  <button onClick={() => duplicateFixture(fixture)} className="text-purple-600 hover:underline text-xs">Duplicate</button>
                  <button onClick={() => deleteFixture(fixture.id)} className="text-red-600 hover:underline text-xs">Delete</button>
                </div>
              </div>

              {/* Summary */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                <div className="bg-gray-50 rounded p-2">
                  <p className="text-xs text-gray-500">Landed Cost</p>
                  <p className="font-semibold">{fmt(pricing.totalLandedCost)}</p>
                  <p className="text-xs text-gray-400">{fmt(pricing.perFootLandedCost)}/ft</p>
                </div>
                <div className="bg-blue-50 rounded p-2">
                  <p className="text-xs text-gray-500">List Price</p>
                  <p className="font-semibold text-blue-700">{fmt(pricing.totalListPrice)}</p>
                  <p className="text-xs text-gray-400">{fmt(pricing.perFootListPrice)}/ft</p>
                </div>
                <div className="bg-yellow-50 rounded p-2">
                  <p className="text-xs text-gray-500">Bronze (40% off)</p>
                  <p className="font-semibold">{fmt(pricing.totalTierPrices.bronze)}</p>
                  <p className="text-xs text-gray-400">{fmt(pricing.perFootTierPrices.bronze)}/ft</p>
                </div>
                <div className="bg-green-50 rounded p-2">
                  <p className="text-xs text-gray-500">Diamond (55% off)</p>
                  <p className="font-semibold">{fmt(pricing.totalTierPrices.diamond)}</p>
                  <p className="text-xs text-gray-400">{fmt(pricing.perFootTierPrices.diamond)}/ft</p>
                </div>
              </div>

              {/* Component table */}
              <details className="text-xs">
                <summary className="cursor-pointer text-blue-600 hover:underline mb-2">Show component breakdown</summary>
                <table className="w-full">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="text-left px-2 py-1">Component</th>
                      <th className="text-left px-2 py-1">Item</th>
                      <th className="text-right px-2 py-1">Qty</th>
                      <th className="text-right px-2 py-1">Landed</th>
                      <th className="text-right px-2 py-1">List</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pricing.components.map(cr => (
                      <tr key={cr.component.id} className="border-t">
                        <td className="px-2 py-1 capitalize">{cr.component.componentType.replace('_', ' ')}</td>
                        <td className="px-2 py-1">{cr.item.name}</td>
                        <td className="px-2 py-1 text-right">{cr.quantity.toFixed(2)}</td>
                        <td className="px-2 py-1 text-right">{fmt(cr.landedCostSubtotal)}</td>
                        <td className="px-2 py-1 text-right">{fmt(cr.listPriceSubtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
