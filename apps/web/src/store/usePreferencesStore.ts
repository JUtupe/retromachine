import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { sharedStorage } from "@/lib/sharedStorage";

export const PREFERENCES_KEY = "preferences-store";

type Theme = "light" | "dark" | "system";

type PreferencesStore = {
  volumeLevel: number;
  musicVolumeLevel: number;
  theme: Theme;
  autoReadyAfterVoting: boolean;
  autoReadyAfterDraw: boolean;
  showReactions: boolean;
  setVolumeLevel: (volumeLevel: number) => void;
  setMusicVolumeLevel: (volumeLevel: number) => void;
  setTheme: (theme: Theme) => void;
  setAutoReadyAfterVoting: (autoReady: boolean) => void;
  setAutoReadyAfterDraw: (autoReady: boolean) => void;
  setShowReactions: (showReactions: boolean) => void;
};

export const usePreferencesStore = create<PreferencesStore>()(
  persist(
    (set) => ({
      volumeLevel: 0.5,
      musicVolumeLevel: 0.2,
      theme: "system",
      autoReadyAfterVoting: true,
      autoReadyAfterDraw: true,
      showReactions: true,
      setVolumeLevel: (volumeLevel) => set({ volumeLevel }),
      setMusicVolumeLevel: (volumeLevel) =>
        set({ musicVolumeLevel: volumeLevel }),
      setTheme: (theme) => set({ theme }),
      setAutoReadyAfterVoting: (autoReady) =>
        set({ autoReadyAfterVoting: autoReady }),
      setAutoReadyAfterDraw: (autoReady) =>
        set({ autoReadyAfterDraw: autoReady }),
      setShowReactions: (showReactions) => set({ showReactions }),
    }),
    {
      name: PREFERENCES_KEY,
      storage: createJSONStorage(() => {
        // Throws where there is no storage; the store then works without it.
        void localStorage.length;
        return sharedStorage;
      }),
    },
  ),
);
