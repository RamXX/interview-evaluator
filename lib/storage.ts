import { AppState } from './types';

const STORAGE_KEY = 'candidate-evaluator-state';

export function saveToLocalStorage(state: Partial<AppState>) {
  try {
    const existingState = loadFromLocalStorage();
    const newState = {
      ...existingState,
      ...state,
      lastSaved: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
    return true;
  } catch (error) {
    console.error('Failed to save to localStorage:', error);
    return false;
  }
}

export function loadFromLocalStorage(): Partial<AppState> | null {
  try {
    const item = localStorage.getItem(STORAGE_KEY);
    if (!item) return null;
    const parsed = JSON.parse(item);
    
    // Validate the structure - if it's from old version, clear it
    if (parsed.candidates && Array.isArray(parsed.candidates)) {
      const firstCandidate = parsed.candidates[0];
      if (firstCandidate && !firstCandidate.data) {
        // Old format, clear and return null
        console.log('Clearing old localStorage format');
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
    }
    
    return parsed;
  } catch (error) {
    console.error('Failed to load from localStorage:', error);
    localStorage.removeItem(STORAGE_KEY); // Clear corrupted data
    return null;
  }
}

export function clearLocalStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (error) {
    console.error('Failed to clear localStorage:', error);
    return false;
  }
}

export function exportToJSON(state: AppState): string {
  const exportData = {
    exportDate: new Date().toISOString(),
    candidates: state.candidates.filter(c => 
      state.evaluations[c.id] !== undefined
    ).map(c => ({
      ...c,
      evaluation: state.evaluations[c.id],
    })),
  };
  
  return JSON.stringify(exportData, null, 2);
}

export function downloadJSON(data: string, filename: string) {
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}