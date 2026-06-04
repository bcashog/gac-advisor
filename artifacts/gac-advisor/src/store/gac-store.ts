import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { VisibleTeam, AttackPlan } from '@workspace/api-client-react';

type Format = '3v3' | '5v5';

export interface SavedTeam {
  id: string;
  name: string;
  characters: string[];
  leader: string | null;
}

interface GacState {
  myAllyCode: string;
  opponentAllyCode: string;
  format: Format;

  visibleTeams: VisibleTeam[];
  myDefenseTeams: VisibleTeam[];
  attackPlan: AttackPlan | null;

  savedTeams: SavedTeam[];

  setMyAllyCode: (code: string) => void;
  setOpponentAllyCode: (code: string) => void;
  setFormat: (format: Format) => void;

  addVisibleTeam: (team: VisibleTeam) => void;
  removeVisibleTeam: (index: number) => void;

  addMyDefenseTeam: (team: VisibleTeam) => void;
  removeMyDefenseTeam: (index: number) => void;

  setAttackPlan: (plan: AttackPlan | null) => void;
  clearAttack: () => void;
  clear: () => void;

  addSavedTeam: (team: Omit<SavedTeam, 'id'>) => void;
  removeSavedTeam: (id: string) => void;
}

export const useGacStore = create<GacState>()(
  persist(
    (set) => ({
      myAllyCode: '',
      opponentAllyCode: '',
      format: '5v5',
      visibleTeams: [],
      myDefenseTeams: [],
      attackPlan: null,
      savedTeams: [],

      setMyAllyCode: (code) =>
        set((s) => ({
          myAllyCode: code,
          ...(code !== s.myAllyCode ? { visibleTeams: [], myDefenseTeams: [], attackPlan: null } : {}),
        })),

      setOpponentAllyCode: (code) =>
        set((s) => ({
          opponentAllyCode: code,
          ...(code !== s.opponentAllyCode ? { visibleTeams: [], myDefenseTeams: [], attackPlan: null } : {}),
        })),

      setFormat: (format) => set({ format }),

      addVisibleTeam: (team) => set((s) => ({ visibleTeams: [...s.visibleTeams, team] })),
      removeVisibleTeam: (index) => set((s) => ({ visibleTeams: s.visibleTeams.filter((_, i) => i !== index) })),

      addMyDefenseTeam: (team) => set((s) => ({ myDefenseTeams: [...s.myDefenseTeams, team] })),
      removeMyDefenseTeam: (index) =>
        set((s) => ({ myDefenseTeams: s.myDefenseTeams.filter((_, i) => i !== index) })),

      setAttackPlan: (plan) => set({ attackPlan: plan }),

      clearAttack: () => set({ visibleTeams: [], myDefenseTeams: [], attackPlan: null }),

      clear: () =>
        set({
          myAllyCode: '',
          opponentAllyCode: '',
          format: '5v5',
          visibleTeams: [],
          myDefenseTeams: [],
          attackPlan: null,
        }),

      addSavedTeam: (team) =>
        set((s) => ({
          savedTeams: [
            ...s.savedTeams,
            { ...team, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}` },
          ],
        })),

      removeSavedTeam: (id) =>
        set((s) => ({ savedTeams: s.savedTeams.filter((t) => t.id !== id) })),
    }),
    { name: 'gac-advisor-storage' }
  )
);
