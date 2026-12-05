import { create } from "zustand";
import { persist } from "zustand/middleware";
import { adapterStatus, composeLife } from "../data/adapters.ts";
import { exampleLife } from "../data/example.ts";
import { stampOn } from "../data/format.ts";
import type {
  LibraryEntry,
  LibraryKind,
  LifeData,
  PanelId,
  PointKind,
  RoomId,
  SourceInfo,
} from "../data/types.ts";
import { keepPromise, markPromiseBroken } from "./scoring.ts";

export interface LifeStore {
  data: LifeData;
  sources: SourceInfo[];
  room: RoomId;
  traveling: boolean;
  calendarOpen: boolean;
  focusedDate: string;
  selectedPointId: string | null;
  legend: Record<PointKind, boolean>;
  panel: PanelId;
  menuOpen: boolean;
  selectedEntryId: string | null;
  composerOpen: boolean;
  libraryFilter: "alla" | LibraryKind;
  arinOpen: boolean;
  musicVolume: number;
  freshEntryId: string | null;
  promisePulse: number;
  travel: (room: RoomId) => void;
  setTraveling: (value: boolean) => void;
  toggleCalendar: () => void;
  setCalendarOpen: (value: boolean) => void;
  setFocusedDate: (iso: string) => void;
  selectPoint: (id: string | null) => void;
  toggleLegend: (kind: PointKind) => void;
  openPanel: (panel: PanelId) => void;
  closePanel: () => void;
  toggleMenu: () => void;
  selectEntry: (id: string | null) => void;
  setComposer: (open: boolean) => void;
  setLibraryFilter: (filter: "alla" | LibraryKind) => void;
  setArinOpen: (open: boolean) => void;
  acknowledgeArin: () => void;
  setMusicVolume: (volume: number) => void;
  keep: (id: string) => void;
  markBroken: (id: string) => void;
  addEntry: (input: { title: string; body: string; kind: LibraryKind }) => void;
  removeEntry: (id: string) => void;
  addNote: (input: { title: string; body: string }) => void;
  removeNote: (id: string) => void;
  shelveNote: (id: string) => void;
  clearFresh: () => void;
  resetExample: () => void;
  pulsePromises: () => void;
}

const legendOn: Record<PointKind, boolean> = {
  bild: true,
  resa: true,
  sagt: true,
  koppling: true,
};

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}

export const useLife = create<LifeStore>()(
  persist(
    (set, get) => ({
      data: exampleLife,
      sources: adapterStatus(),
      room: "globe",
      traveling: false,
      calendarOpen: false,
      focusedDate: exampleLife.today,
      selectedPointId: null,
      legend: legendOn,
      panel: "none",
      menuOpen: true,
      selectedEntryId: null,
      composerOpen: false,
      libraryFilter: "alla",
      arinOpen: false,
      musicVolume: 0.55,
      freshEntryId: null,
      promisePulse: 0,
      travel: (room) =>
        set({
          room,
          panel: "none",
          calendarOpen: false,
          composerOpen: false,
          selectedPointId: room === "globe" ? get().selectedPointId : null,
          selectedEntryId: room === "library" ? get().selectedEntryId : null,
        }),
      setTraveling: (traveling) => set({ traveling }),
      toggleCalendar: () => set((state) => ({ calendarOpen: !state.calendarOpen })),
      setCalendarOpen: (calendarOpen) => set({ calendarOpen }),
      setFocusedDate: (focusedDate) => set({ focusedDate }),
      selectPoint: (selectedPointId) => set({ selectedPointId }),
      toggleLegend: (kind) =>
        set((state) => ({
          legend: { ...state.legend, [kind]: !state.legend[kind] },
        })),
      openPanel: (panel) =>
        set((state) => ({
          panel: state.panel === panel ? "none" : panel,
          composerOpen: false,
          calendarOpen: false,
        })),
      closePanel: () => set({ panel: "none" }),
      toggleMenu: () => set((state) => ({ menuOpen: !state.menuOpen })),
      selectEntry: (selectedEntryId) => set({ selectedEntryId, composerOpen: false }),
      setComposer: (composerOpen) =>
        set({ composerOpen, selectedEntryId: composerOpen ? null : get().selectedEntryId }),
      setLibraryFilter: (libraryFilter) => set({ libraryFilter }),
      setArinOpen: (arinOpen) => set({ arinOpen }),
      acknowledgeArin: () =>
        set((state) => ({
          data: {
            ...state.data,
            arin: state.data.arin.map((item) => ({ ...item, acknowledged: true })),
          },
        })),
      setMusicVolume: (musicVolume) => set({ musicVolume }),
      keep: (id) => set((state) => ({ data: keepPromise(state.data, id) })),
      markBroken: (id) =>
        set((state) => ({
          data: markPromiseBroken(state.data, id),
          arinOpen: true,
        })),
      addEntry: ({ title, body, kind }) => {
        const entry: LibraryEntry = {
          id: uid("lib"),
          kind,
          title: title.trim(),
          body: body.trim(),
          createdAt: stampOn(get().data.today),
        };
        set((state) => ({
          data: { ...state.data, library: [...state.data.library, entry] },
          freshEntryId: entry.id,
          selectedEntryId: entry.id,
          composerOpen: false,
          libraryFilter: "alla",
        }));
      },
      removeEntry: (id) =>
        set((state) => ({
          data: {
            ...state.data,
            library: state.data.library.filter((entry) => entry.id !== id),
          },
          selectedEntryId: state.selectedEntryId === id ? null : state.selectedEntryId,
        })),
      addNote: ({ title, body }) => {
        const note = {
          id: uid("note"),
          title: title.trim(),
          body: body.trim(),
          createdAt: stampOn(get().data.today),
        };
        set((state) => ({
          data: { ...state.data, notes: [note, ...state.data.notes] },
        }));
      },
      removeNote: (id) =>
        set((state) => ({
          data: {
            ...state.data,
            notes: state.data.notes.filter((note) => note.id !== id),
          },
        })),
      shelveNote: (id) => {
        const note = get().data.notes.find((item) => item.id === id);
        if (!note) return;
        const entry: LibraryEntry = {
          id: uid("lib"),
          kind: "anteckning",
          title: note.title,
          body: note.body,
          createdAt: stampOn(get().data.today),
        };
        set((state) => ({
          data: { ...state.data, library: [...state.data.library, entry] },
          freshEntryId: entry.id,
        }));
      },
      clearFresh: () => set({ freshEntryId: null }),
      resetExample: () =>
        set({
          data: structuredClone(exampleLife),
          focusedDate: exampleLife.today,
          selectedPointId: null,
          selectedEntryId: null,
          composerOpen: false,
          panel: "none",
          arinOpen: false,
          freshEntryId: null,
          room: "globe",
        }),
      pulsePromises: () => set((state) => ({ promisePulse: state.promisePulse + 1, panel: "none" })),
    }),
    {
      name: "livsdashboard-2027",
      version: 1,
      partialize: (state) => ({
        data: state.data,
        musicVolume: state.musicVolume,
      }),
      merge: (persisted, current) => {
        const saved = persisted as Partial<Pick<LifeStore, "data" | "musicVolume">> | undefined;
        return {
          ...current,
          musicVolume: saved?.musicVolume ?? current.musicVolume,
          data: saved?.data ? { ...exampleLife, ...saved.data } : current.data,
        };
      },
      onRehydrateStorage: () => () => {
        void composeLife().then((result) => {
          const hasSave = localStorage.getItem("livsdashboard-2027") !== null;
          useLife.setState((state) => ({
            sources: result.sources,
            data: hasSave ? state.data : result.data,
          }));
        });
      },
    },
  ),
);
