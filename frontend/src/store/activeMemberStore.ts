import { create } from 'zustand';
import { FamilyMember } from '../models';

interface ActiveMemberState {
  activeMemberId: string | null; // null = self
  activeMemberName: string;
  setActiveMember: (memberId: string | null, name: string) => void;
  clearActiveMember: () => void;
}

export const useActiveMemberStore = create<ActiveMemberState>((set) => ({
  activeMemberId: null,
  activeMemberName: 'Ben',

  setActiveMember: (memberId, name) => {
    set({ activeMemberId: memberId, activeMemberName: name });
  },

  clearActiveMember: () => {
    set({ activeMemberId: null, activeMemberName: 'Ben' });
  },
}));
