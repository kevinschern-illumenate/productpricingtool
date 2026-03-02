import { useState } from 'react';
import { useAppContext } from '../store/AppContext';
import type { Category, RoundingRule, UnitOfMeasure, AdderMode } from '../types';

const UOM_OPTIONS: UnitOfMeasure[] = ['ft', 'inch', 'each', 'meter', 'roll', 'set'];
const ROUNDING_OPTIONS: RoundingRule[] = ['none', 'nearest_0.01', 'nearest_0.10', 'nearest_0.25', 'nearest_1.00'];

const emptyCategory = (): Partial<Category> => ({
  name: '',
  defaultMargin: 0.5,
  shippingAddon: 0.05,
  tariffAddon: 0.10,
  wasteFactor: 0,
  roundingRule: 'nearest_0.01',
  defaultUom: 'ft',
});

export default function CategoriesPage() {
  const { state, dispatch, newId } = useAppContext();
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const [isNew, setIsNew] = useState(false);

  const startNew = () => {
    setEditing(emptyCategory());
    setIsNew(true);
  };

  const startEdit = (cat: Category) => {
    setEditing({ ...cat });
    setIsNew(false);
  };

  const save = () => {
    if (!editing?.name) return;
    if (isNew) {
      dispatch({
        type: 'ADD_CATEGORY',
        payload: { ...emptyCategory(), ...editing, id: newId() } as Category,
      });
    } else {
      dispatch({ type: 'UPDATE_CATEGORY', payload: editing as Category });
    }
    setEditing(null);
  };

  const deleteCat = (id: string) => {
    dispatch({ type: 'DELETE_CATEGORY', payload: id });
  };

  const updateField = <K extends keyof Category>(key: K, value: Category[K]) => {
    setEditing(prev => (prev ? { ...prev, [key]: value } : prev));
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Categories</h2>
        <div className="flex gap-2">
          <select
            className="border rounded px-2 py-1 text-sm"
            value={state.settings.adderMode}
            onChange={e =>
              dispatch({
                type: 'SET_SETTINGS',
                payload: { ...state.settings, adderMode: e.target.value as AdderMode },
              })
            }
          >
            <option value="multiplicative">Multiplicative Adders</option>
            <option value="additive">Additive Adders</option>
          </select>
          <button onClick={startNew} className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm hover:bg-blue-700">
            + New Category
          </button>
        </div>
      </div>

      {/* Edit / New form */}
      {editing && (
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <h3 className="font-semibold mb-3">{isNew ? 'New Category' : 'Edit Category'}</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <label className="block">
              <span className="text-xs text-gray-500">Name</span>
              <input
                className="border rounded w-full px-2 py-1 text-sm"
                value={editing.name ?? ''}
                onChange={e => updateField('name', e.target.value)}
              />
            </label>
            <label className="block">
              <span className="text-xs text-gray-500">Default Margin %</span>
              <input
                type="number"
                step="0.01"
                className="border rounded w-full px-2 py-1 text-sm"
                value={((editing.defaultMargin ?? 0) * 100).toFixed(1)}
                onChange={e => updateField('defaultMargin', parseFloat(e.target.value) / 100 || 0)}
              />
            </label>
            <label className="block">
              <span className="text-xs text-gray-500">Shipping Add-on %</span>
              <input
                type="number"
                step="0.01"
                className="border rounded w-full px-2 py-1 text-sm"
                value={((editing.shippingAddon ?? 0) * 100).toFixed(1)}
                onChange={e => updateField('shippingAddon', parseFloat(e.target.value) / 100 || 0)}
              />
            </label>
            <label className="block">
              <span className="text-xs text-gray-500">Tariff Add-on %</span>
              <input
                type="number"
                step="0.01"
                className="border rounded w-full px-2 py-1 text-sm"
                value={((editing.tariffAddon ?? 0) * 100).toFixed(1)}
                onChange={e => updateField('tariffAddon', parseFloat(e.target.value) / 100 || 0)}
              />
            </label>
            <label className="block">
              <span className="text-xs text-gray-500">Waste Factor %</span>
              <input
                type="number"
                step="0.01"
                className="border rounded w-full px-2 py-1 text-sm"
                value={((editing.wasteFactor ?? 0) * 100).toFixed(1)}
                onChange={e => updateField('wasteFactor', parseFloat(e.target.value) / 100 || 0)}
              />
            </label>
            <label className="block">
              <span className="text-xs text-gray-500">Rounding Rule</span>
              <select
                className="border rounded w-full px-2 py-1 text-sm"
                value={editing.roundingRule ?? 'none'}
                onChange={e => updateField('roundingRule', e.target.value as RoundingRule)}
              >
                {ROUNDING_OPTIONS.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-gray-500">Default UOM</span>
              <select
                className="border rounded w-full px-2 py-1 text-sm"
                value={editing.defaultUom ?? 'ft'}
                onChange={e => updateField('defaultUom', e.target.value as UnitOfMeasure)}
              >
                {UOM_OPTIONS.map(u => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={save} className="bg-green-600 text-white px-4 py-1 rounded text-sm hover:bg-green-700">
              Save
            </button>
            <button onClick={() => setEditing(null)} className="bg-gray-300 px-4 py-1 rounded text-sm hover:bg-gray-400">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="text-left px-4 py-2">Name</th>
              <th className="text-right px-4 py-2">Margin</th>
              <th className="text-right px-4 py-2">Shipping</th>
              <th className="text-right px-4 py-2">Tariff</th>
              <th className="text-right px-4 py-2">Waste</th>
              <th className="text-left px-4 py-2">Rounding</th>
              <th className="text-left px-4 py-2">UOM</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {state.categories.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center py-8 text-gray-400">
                  No categories yet. Click &quot;+ New Category&quot; to get started.
                </td>
              </tr>
            )}
            {state.categories.map(cat => (
              <tr key={cat.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-2 font-medium">{cat.name}</td>
                <td className="px-4 py-2 text-right">{(cat.defaultMargin * 100).toFixed(1)}%</td>
                <td className="px-4 py-2 text-right">{(cat.shippingAddon * 100).toFixed(1)}%</td>
                <td className="px-4 py-2 text-right">{(cat.tariffAddon * 100).toFixed(1)}%</td>
                <td className="px-4 py-2 text-right">{(cat.wasteFactor * 100).toFixed(1)}%</td>
                <td className="px-4 py-2">{cat.roundingRule}</td>
                <td className="px-4 py-2">{cat.defaultUom}</td>
                <td className="px-4 py-2 text-right">
                  <button onClick={() => startEdit(cat)} className="text-blue-600 hover:underline text-xs mr-2">Edit</button>
                  <button onClick={() => deleteCat(cat.id)} className="text-red-600 hover:underline text-xs">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
