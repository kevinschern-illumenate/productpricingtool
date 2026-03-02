import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import CategoriesPage from './pages/CategoriesPage';
import ItemsPage from './pages/ItemsPage';
import FixtureBuilderPage from './pages/FixtureBuilderPage';
import SavedFixturesPage from './pages/SavedFixturesPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="items" element={<ItemsPage />} />
        <Route path="fixture-builder" element={<FixtureBuilderPage />} />
        <Route path="fixtures" element={<SavedFixturesPage />} />
      </Route>
    </Routes>
  );
}
