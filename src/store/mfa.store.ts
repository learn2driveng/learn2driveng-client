import { create } from "zustand";

import type { MfaChallenge } from "@/types";

interface PendingMfaChallenge extends MfaChallenge {
  returnTo?: string;
}

interface MfaState {
  pendingChallenge: PendingMfaChallenge | null;
  beginChallenge: (challenge: PendingMfaChallenge) => void;
  clearChallenge: () => void;
}

export const useMfaStore = create<MfaState>((set) => ({
  pendingChallenge: null,
  beginChallenge: (pendingChallenge) => set({ pendingChallenge }),
  clearChallenge: () => set({ pendingChallenge: null }),
}));
