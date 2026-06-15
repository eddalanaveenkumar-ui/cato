import { create } from 'zustand';

type PanelType = 'assets' | 'transcript' | 'agents';

interface UIState {
  sidebarExpanded: boolean;
  activePanel: PanelType;
  modalType: string | null;
  modalData: any;
  setSidebarExpanded: (expanded: boolean) => void;
  setActivePanel: (panel: PanelType) => void;
  openModal: (type: string, data?: any) => void;
  closeModal: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarExpanded: false,
  activePanel: 'transcript',
  modalType: null,
  modalData: null,
  setSidebarExpanded: (expanded) => set({ sidebarExpanded: expanded }),
  setActivePanel: (activePanel) => set({ activePanel }),
  openModal: (type, data = null) => set({ modalType: type, modalData: data }),
  closeModal: () => set({ modalType: null, modalData: null }),
}));
