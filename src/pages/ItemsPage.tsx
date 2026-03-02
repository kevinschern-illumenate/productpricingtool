import { useState, useMemo, useRef } from 'react';
import { useAppContext } from '../store/AppContext';
import { calcItemPricing } from '../engine/pricing';
import { exportItemsToCSV, parseItemsFromCSV } from '../engine/csv';
import type { Item, UnitOfMeasure } from '../types';

const UOM_OPTIONS: UnitOfMeasure[] = ['ft', 'inch', 'each', 'meter', 'roll', 'set'];

const emptyItem = (): Partial<Item> => ({
  name: '',
  partNumber: '',
  categoryId: '',
  vendorCost: 0,
  uom: 'each',
  packSize: 1,
});

export default function ItemsPage() {
  const { state, dispatch, newId } = useAppContext();
  const [editing, setEditing] = useState<Partial<Item> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const filteredItems = useMemo(() => {
    return state.items.filter(item => {
      const matchesSearch =
        !search ||
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.partNumber.toLowerCase().includes(search.toLowerCase());
      const matchesCat = !filterCat || item.categoryId === filterCat;
      return matchesSearch && matchesCat;
    });
  }, [state.items, search, filterCat]);

  const catMap = useMemo(
    () => new Map(state.categories.map(c => [c.id, c])),
    [state.categories]
  );

  const startNew = () => {
    const first = state.categories[0];
    setEditing({ ...emptyItem(), categoryId: first?.id ?? '' });
    setIsNew(true);
  };

  const startEdit = (item: Item) => {
    setEditing({ ...item });
    setIsNew(false);
  };

  const save = () => {
    if (!editing?.name || !editing?.categoryId) return;
    if (isNew) {
      dispatch({
        type: 'ADD_ITEM',
        payload: { ...emptyItem(), ...editing, id: newId() } as Item,
      });
    } else {
      dispatch({ type: 'UPDATE_ITEM', payload: editing as Item });
    }
    setEditing(null);
  };

  const deleteItem = (id: string) => dispatch({ type: 'DELETE_ITEM', payload: id });

  const updateField = <K extends keyof Item>(key: K, value: Item[K]) =>
    setEditing(prev => (prev ? { ...prev, [key]: value } : prev));

  const handleExportCSV = () => {
    const csv = exportItemsToCSV(state.items, state.categories);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'items.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = reader.result as string;
      const parsed = parseItemsFromCSV(text, state.categories);
      const items: Item[] = parsed
        .filter(p => p.name && p.categoryId)
        .map(p => ({ ...emptyItem(), ...p, id: newId() }) as Item);
      if (items.length > 0) {
        dispatch({ type: 'IMPORT_ITEMS', payload: items });
      }
    };
    reader.readAsText(file);
    if (fileRef.current) fileRef.current.value = '';
  };

  const fmt = (n: number) => `$${n.toFixed(2)}`;

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
        <h2 className="text-2xl font-bold">Items</h2>
        <div className="flex gap-2 flex-wrap">
          <input
            placeholder="Search..."
            className="border rounded px-2 py-1 text-sm w-40"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select
            className="border rounded px-2 py-1 text-sm"
            value={filterCat}
            onChange={e => setFilterCat(e.target.value)}
          >
            <option value="">All Categories</option>
            {state.categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button onClick={handleExportCSV} className="bg-gray-200 px-3 py-1 rounded text-sm hover:bg-gray-300">Export CSV</button>
          <label className="bg-gray-200 px-3 py-1 rounded text-sm hover:bg-gray-300 cursor-pointer">
            Import CSV
            <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleImportCSV} />
          </label>
          <button onClick={startNew} className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm hover:bg-blue-700">
            + New Item
          </button>
        </div>
      </div>

      {/* Edit / New form */}
      {editing && (
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <h3 className="font-semibold mb-3">{isNew ? 'New Item' : 'Edit Item'}</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <label className="block">
              <span className="text-xs text-gray-500">Name</span>
              <input className="border rounded w-full px-2 py-1 text-sm" value={editing.name ?? ''} onChange={e => updateField('name', e.target.value)} />
            </label>
            <label className="block">
              <span className="text-xs text-gray-500">Part Number</span>
              <input className="border rounded w-full px-2 py-1 text-sm" value={editing.partNumber ?? ''} onChange={e => updateField('partNumber', e.target.value)} />
            </label>
            <label className="block">
              <span className="text-xs text-gray-500">Category</span>
              <select className="border rounded w-full px-2 py-1 text-sm" value={editing.categoryId ?? ''} onChange={e => updateField('categoryId', e.target.value)}>
                <option value="">Select...</option>
                {state.categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-gray-500">Vendor Cost ($)</span>
              <input type="number" step="0.01" className="border rounded w-full px-2 py-1 text-sm" value={editing.vendorCost ?? 0} onChange={e => updateField('vendorCost', parseFloat(e.target.value) || 0)} />
            </label>
            <label className="block">
              <span className="text-xs text-gray-500">UOM</span>
              <select className="border rounded w-full px-2 py-1 text-sm" value={editing.uom ?? 'each'} onChange={e => updateField('uom', e.target.value as UnitOfMeasure)}>
                {UOM_OPTIONS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-gray-500">Pack Size</span>
              <input type="number" step="1" className="border rounded w-full px-2 py-1 text-sm" value={editing.packSize ?? 1} onChange={e => updateField('packSize', parseFloat(e.target.value) || 1)} />
            </label>
            <label className="block">
              <span className="text-xs text-gray-500">Margin Override %</span>
              <input type="number" step="0.01" className="border rounded w-full px-2 py-1 text-sm" value={editing.marginOverride != null ? (editing.marginOverride * 100).toFixed(1) : ''} onChange={e => { const v = e.target.value; updateField('marginOverride', v ? parseFloat(v) / 100 : undefined); }} />
            </label>
            <label className="block">
              <span className="text-xs text-gray-500">Shipping Override %</span>
              <input type="number" step="0.01" className="border rounded w-full px-2 py-1 text-sm" value={editing.shippingOverride != null ? (editing.shippingOverride * 100).toFixed(1) : ''} onChange={e => { const v = e.target.value; updateField('shippingOverride', v ? parseFloat(v) / 100 : undefined); }} />
            </label>
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={save} className="bg-green-600 text-white px-4 py-1 rounded text-sm hover:bg-green-700">Save</button>
            <button onClick={() => setEditing(null)} className="bg-gray-300 px-4 py-1 rounded text-sm hover:bg-gray-400">Cancel</button>
          </div>
        </div>
      )}

      {/* Item cards */}
      {filteredItems.length === 0 ? (
        <p className="text-center text-gray-400 py-12">
          {state.items.length === 0
            ? 'No items yet. Add a category first, then create items.'
            : 'No items match your filters.'}
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredItems.map(item => {
            const cat = catMap.get(item.categoryId);
            if (!cat) return null;
            const pricing = calcItemPricing(item, cat, state.settings);
            return (
              <div key={item.id} className="bg-white rounded-lg shadow p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-semibold">{item.name}</h4>
                    <p className="text-xs text-gray-400">{item.partNumber} · {cat.name} · {item.uom}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => startEdit(item)} className="text-blue-600 hover:underline text-xs">Edit</button>
                    <button onClick={() => deleteItem(item.id)} className="text-red-600 hover:underline text-xs">Delete</button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1 text-sm mb-2">
                  <div className="text-gray-500">Vendor Cost:</div><div className="text-right">{fmt(pricing.vendorCost)}</div>
                  <div className="text-gray-500">Landed Cost:</div><div className="text-right">{fmt(pricing.landedCost)}</div>
                  <div className="text-gray-500 font-semibold">List Price:</div><div className="text-right font-semibold">{fmt(pricing.listPrice)}</div>
                </div>
                <div className="border-t pt-2 grid grid-cols-2 gap-1 text-xs">
                  <div className="text-yellow-600">Bronze (40% off):</div><div className="text-right">{fmt(pricing.tierPrices.bronze)}</div>
                  <div className="text-gray-500">Silver (45% off):</div><div className="text-right">{fmt(pricing.tierPrices.silver)}</div>
                  <div className="text-yellow-500">Gold (50% off):</div><div className="text-right">{fmt(pricing.tierPrices.gold)}</div>
                  <div className="text-blue-500">Diamond (55% off):</div><div className="text-right">{fmt(pricing.tierPrices.diamond)}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
