import { Canvas } from "@react-three/fiber";
import { Component, useEffect } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { lounge } from "./audio/lounge.ts";
import { World } from "./scene/World.tsx";
import { useLife } from "./state/store.ts";
import { ArinPill } from "./ui/ArinPill.tsx";
import { CharacterSheet } from "./ui/CharacterSheet.tsx";
import { GlobeCard } from "./ui/GlobeCard.tsx";
import { HealthPanel } from "./ui/HealthPanel.tsx";
import { LeftMenu } from "./ui/LeftMenu.tsx";
import { LibraryPanel } from "./ui/LibraryPanel.tsx";
import { MusicControl } from "./ui/MusicControl.tsx";
import { NotesPanel } from "./ui/NotesPanel.tsx";
import { PromiseCard } from "./ui/PromiseCard.tsx";
import { SundayRecap } from "./ui/SundayRecap.tsx";
import { Legend, LevelChip, TopBar } from "./ui/TopBar.tsx";

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(error, info);
  }

  render(): ReactNode {
    if (this.state.failed) {
      return (
        <div className="grid h-full place-items-center px-6 text-center text-sm text-white/70">
          Scenen kunde inte visas. Ladda om sidan.
        </div>
      );
    }
    return this.props.children;
  }
}

function useKeys(): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";
      const state = useLife.getState();
      if (event.key === "Escape") {
        if (state.composerOpen) {
          state.setComposer(false);
          return;
        }
        if (state.selectedEntryId) {
          state.selectEntry(null);
          return;
        }
        if (state.panel !== "none") {
          state.closePanel();
          return;
        }
        if (state.arinOpen) {
          state.setArinOpen(false);
          return;
        }
        if (state.calendarOpen) {
          state.setCalendarOpen(false);
          return;
        }
        if (state.selectedPointId) {
          state.selectPoint(null);
          return;
        }
        if (state.room !== "globe") state.travel("globe");
        return;
      }
      if (typing) return;
      if (event.key === "1") state.travel("globe");
      if (event.key === "2") state.travel("character");
      if (event.key === "3") state.travel("library");
      if (event.key === "m" || event.key === "M") void lounge.toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

function Chrome() {
  const room = useLife((state) => state.room);
  const panel = useLife((state) => state.panel);
  const traveling = useLife((state) => state.traveling);

  useEffect(() => {
    document.body.dataset.screen = room === "globe" ? "dash" : room === "library" ? "library" : "char";
    document.body.classList.toggle("moving", traveling);
    document.body.classList.toggle("arrived", !traveling && room !== "globe");
  }, [room, traveling]);

  return (
    <>
      <div className="vignette" />
      <div className="hud hud-dash">
        <TopBar />
        <LeftMenu />
        <LevelChip />
        {room === "globe" && panel === "none" && <PromiseCard />}
        {room === "globe" && <GlobeCard />}
        <Legend />
        <ArinPill />
        <MusicControl />
        {panel === "health" && <HealthPanel />}
        {panel === "notes" && <NotesPanel />}
        {panel === "recap" && <SundayRecap />}
      </div>
      {room === "character" && panel === "none" && (
        <div className="hud hud-char">
          <CharacterSheet />
        </div>
      )}
      {room === "library" && panel === "none" && (
        <div className="hud hud-lib">
          <LibraryPanel />
        </div>
      )}
    </>
  );
}

export default function App() {
  useKeys();
  return (
    <div className="relative h-dvh w-full overflow-hidden text-white">
      <div className="absolute inset-0">
        <SceneBoundary>
          <Canvas
            className="h-full w-full"
            camera={{ fov: 36, position: [0, 1.72, 5.65], near: 0.1, far: 140 }}
            dpr={[1, 1.75]}
            gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
          >
            <World />
          </Canvas>
        </SceneBoundary>
      </div>
      <Chrome />
    </div>
  );
}
