/**
 * Asset load progress for the loading screen, kept in a tiny store of
 * our own so the main bundle never imports @react-three/drei (and with
 * it, Three.js) just to show a progress bar. The lazy 3D chunks feed
 * this store from drei's useProgress via src/three/progressBridge.ts;
 * App and LoadingScreen only read it.
 */
import { create } from 'zustand';

interface LoadProgressState {
  progress: number;
  active: boolean;
  setLoadProgress: (progress: number, active: boolean) => void;
}

export const useLoadProgress = create<LoadProgressState>((set) => ({
  progress: 0,
  active: false,
  setLoadProgress: (progress, active) => set({ progress, active }),
}));
