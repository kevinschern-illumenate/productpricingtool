import { createContext, useContext, useReducer, useEffect, type ReactNode } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { Category, Item, Fixture, GlobalSettings } from '../types';

// --- State ---
export interface AppState {
  settings: GlobalSettings;
  categories: Category[];
  items: Item[];
  fixtures: Fixture[];
}

const defaultState: AppState = {
  settings: { adderMode: 'multiplicative' },
  categories: [],
  items: [],
  fixtures: [],
};

// --- Actions ---
type Action =
  | { type: 'SET_SETTINGS'; payload: GlobalSettings }
  | { type: 'ADD_CATEGORY'; payload: Category }
  | { type: 'UPDATE_CATEGORY'; payload: Category }
  | { type: 'DELETE_CATEGORY'; payload: string }
  | { type: 'ADD_ITEM'; payload: Item }
  | { type: 'UPDATE_ITEM'; payload: Item }
  | { type: 'DELETE_ITEM'; payload: string }
  | { type: 'IMPORT_ITEMS'; payload: Item[] }
  | { type: 'ADD_FIXTURE'; payload: Fixture }
  | { type: 'UPDATE_FIXTURE'; payload: Fixture }
  | { type: 'DELETE_FIXTURE'; payload: string }
  | { type: 'LOAD_STATE'; payload: AppState };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_SETTINGS':
      return { ...state, settings: action.payload };
    case 'ADD_CATEGORY':
      return { ...state, categories: [...state.categories, action.payload] };
    case 'UPDATE_CATEGORY':
      return {
        ...state,
        categories: state.categories.map(c =>
          c.id === action.payload.id ? action.payload : c
        ),
      };
    case 'DELETE_CATEGORY':
      return {
        ...state,
        categories: state.categories.filter(c => c.id !== action.payload),
      };
    case 'ADD_ITEM':
      return { ...state, items: [...state.items, action.payload] };
    case 'UPDATE_ITEM':
      return {
        ...state,
        items: state.items.map(i =>
          i.id === action.payload.id ? action.payload : i
        ),
      };
    case 'DELETE_ITEM':
      return {
        ...state,
        items: state.items.filter(i => i.id !== action.payload),
      };
    case 'IMPORT_ITEMS':
      return { ...state, items: [...state.items, ...action.payload] };
    case 'ADD_FIXTURE':
      return { ...state, fixtures: [...state.fixtures, action.payload] };
    case 'UPDATE_FIXTURE':
      return {
        ...state,
        fixtures: state.fixtures.map(f =>
          f.id === action.payload.id ? action.payload : f
        ),
      };
    case 'DELETE_FIXTURE':
      return {
        ...state,
        fixtures: state.fixtures.filter(f => f.id !== action.payload),
      };
    case 'LOAD_STATE':
      return action.payload;
    default:
      return state;
  }
}

// --- Context ---
interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  newId: () => string;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const STORAGE_KEY = 'illumenate-pricing-data';

function loadFromStorage(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as AppState;
  } catch { /* ignore */ }
  return defaultState;
}

function saveToStorage(state: AppState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch { /* ignore */ }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, defaultState, () => loadFromStorage());

  useEffect(() => {
    saveToStorage(state);
  }, [state]);

  const newId = () => uuidv4();

  return (
    <AppContext.Provider value={{ state, dispatch, newId }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppProvider');
  return ctx;
}
