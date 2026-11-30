import { createInitialAppState } from '../data/seedData';
import type { AppState } from '../types/coaching';

const STORAGE_KEY = 'taktikmesq_state_v1';

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialAppState();
      saveAppState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const fallback = createInitialAppState();
    return {
      teams: Array.isArray(parsed.teams) ? parsed.teams : fallback.teams,
      athletes: Array.isArray(parsed.athletes) ? parsed.athletes : fallback.athletes,
      customDrills: Array.isArray(parsed.customDrills) ? parsed.customDrills : fallback.customDrills,
      bookmarkedDrillIds: Array.isArray(parsed.bookmarkedDrillIds)
        ? parsed.bookmarkedDrillIds
        : fallback.bookmarkedDrillIds,
      calendarEntries: Array.isArray(parsed.calendarEntries)
        ? parsed.calendarEntries
        : fallback.calendarEntries,
    };
  } catch {
    return createInitialAppState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Compresses an uploaded image File into a crisp square-friendly JPEG Data URL
 * so athlete photos persist cleanly inside localStorage.
 */
export function compressImageFile(file: File, maxSize = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Şəkil oxuna bilmədi.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Şəkil formatı dəstəklənmir.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
