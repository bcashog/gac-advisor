import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Format = '3v3' | '5v5';

interface GacState {
  myAllyCode: string;
  opponentAllyCode: string;
  format: Format;
  setMyAllyCode: (code: string) => void;
  setOpponentAllyCode: (code: string) => void;
  setFormat: (format: Format) => void;
  clear: () => void;
}

export const useGacStore = create<GacState>()(
  persist(
    (set) => ({
      myAllyCode: '',
      opponentAllyCode: '',
      format: '5v5',
      setMyAllyCode: (code) => set({ myAllyCode: code }),
      setOpponentAllyCode: (code) => set({ opponentAllyCode: code }),
      setFormat: (format) => set({ format }),
      clear: () => set({ myAllyCode: '', opponentAllyCode: '', format: '5v5' }),
    }),
    {
      name: 'gac-advisor-storage',
    }
  )
);