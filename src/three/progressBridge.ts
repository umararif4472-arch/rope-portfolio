/**
 * Bridges drei's useProgress into our own load-progress store.
 *
 * Import this ONLY from lazy 3D chunks (GuideModel3D, Scene): importing
 * drei from the main bundle would drag Three.js into the first download
 * and defeat the code-splitting. Returns the unsubscribe function, so
 * callers can use it directly as a useEffect body.
 */
import { useProgress } from '@react-three/drei';
import { useLoadProgress } from '../store/loadProgress';

export function syncLoadProgress(): () => void {
  const apply = (state: { progress: number; active: boolean }) =>
    useLoadProgress.getState().setLoadProgress(state.progress, state.active);
  apply(useProgress.getState());
  return useProgress.subscribe(apply);
}
