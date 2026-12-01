import { create } from "zustand";
import {
  emptyEvidence,
  emptyProfile,
  type BodySystemId,
  type Method,
  type Profile,
  type RiskFactorId,
  type RiskStateOf,
  type SymptomEvidence,
  type SymptomId,
  type SymptomState,
} from "@/lib/ids";

export type WizardStep = 0 | 1 | 2;

interface AppState {
  welcomeDone: boolean;
  setWelcomeDone: () => void;

  profile: Profile;
  setRisk: <F extends RiskFactorId>(factor: F, state: RiskStateOf<F> | null) => void;

  symptoms: SymptomEvidence;
  /** Order in which symptoms were marked, used by the "how the result changed" chart. */
  order: SymptomId[];
  setSymptom: (id: SymptomId, state: SymptomState) => void;
  resetSymptoms: () => void;

  method: Method;
  setMethod: (m: Method) => void;

  step: WizardStep;
  setStep: (s: WizardStep) => void;

  region: BodySystemId | null;
  setRegion: (r: BodySystemId | null) => void;

  loadCase: (profile: Profile, symptoms: Partial<Record<SymptomId, SymptomState>>, step?: WizardStep) => void;
}

export const useApp = create<AppState>((set) => ({
  welcomeDone: false,
  setWelcomeDone: () => set({ welcomeDone: true }),

  profile: emptyProfile(),
  setRisk: (factor, state) => set((s) => ({ profile: { ...s.profile, [factor]: state } })),

  symptoms: emptyEvidence(),
  order: [],
  setSymptom: (id, state) =>
    set((s) => ({
      symptoms: { ...s.symptoms, [id]: state },
      order: state === "unknown" ? s.order.filter((x) => x !== id) : s.order.includes(id) ? s.order : [...s.order, id],
    })),
  resetSymptoms: () => set({ symptoms: emptyEvidence(), order: [] }),

  method: "naive-bayes",
  setMethod: (method) => set({ method }),

  step: 0,
  setStep: (step) => set({ step }),

  region: null,
  setRegion: (region) => set({ region }),

  loadCase: (profile, symptoms, step = 2) =>
    set(() => {
      const next = { ...emptyEvidence(), ...symptoms };
      const order = (Object.keys(symptoms) as SymptomId[]).filter((k) => next[k] !== "unknown");
      return { profile, symptoms: next, order, step };
    }),
}));
