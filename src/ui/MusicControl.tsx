import { useEffect, useState } from "react";
import { lounge } from "../audio/lounge.ts";
import { useLife } from "../state/store.ts";
import { IconPause, IconPlay } from "./icons.tsx";

export function MusicControl() {
  const volume = useLife((state) => state.musicVolume);
  const setVolume = useLife((state) => state.setMusicVolume);
  const [playing, setPlaying] = useState(false);

  useEffect(() => lounge.subscribe((snapshot) => setPlaying(snapshot.playing)), []);

  useEffect(() => {
    lounge.setVolume(volume);
  }, [volume]);

  return (
    <div className="music glass">
      <button
        type="button"
        className="grid h-8 w-8 place-items-center rounded-full bg-white text-black"
        onClick={() => void lounge.toggle()}
        aria-label={playing ? "Pausa lounge" : "Spela lounge"}
      >
        {playing ? <IconPause /> : <IconPlay />}
      </button>
      <span className="text-xs text-white/75">Lounge</span>
      <span className="flex h-3 items-end gap-0.5" aria-hidden={!playing}>
        {[0, 0.15, 0.3].map((delay) => (
          <i
            key={delay}
            className={`w-0.5 rounded-full bg-white/80 ${playing ? "eq-bar h-3" : "h-1"}`}
            style={{ animationDelay: `${delay}s` }}
          />
        ))}
      </span>
      <input
        className="w-16 accent-white"
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={volume}
        aria-label="Volym"
        onChange={(event) => setVolume(Number(event.target.value))}
      />
    </div>
  );
}
