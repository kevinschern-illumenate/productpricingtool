import { useAppContext } from '../store/AppContext';

export default function Dashboard() {
  const { state } = useAppContext();
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Dashboard</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Categories" value={state.categories.length} />
        <StatCard label="Items" value={state.items.length} />
        <StatCard label="Saved Fixtures" value={state.fixtures.length} />
        <StatCard label="Adder Mode" value={state.settings.adderMode} />
      </div>
      <div className="mt-8 p-4 bg-white rounded-lg shadow">
        <h3 className="font-semibold mb-2">Global Settings</h3>
        <p className="text-sm text-gray-600">
          Shipping/Tariff adder mode:{' '}
          <span className="font-medium capitalize">{state.settings.adderMode}</span>
        </p>
        <p className="text-xs text-gray-400 mt-1">
          Change this in the Categories page settings.
        </p>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-white rounded-lg shadow p-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-bold mt-1">{String(value)}</p>
    </div>
  );
}
