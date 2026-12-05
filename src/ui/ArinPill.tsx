import { useEffect, useRef } from "react";
import { useLife } from "../state/store.ts";

export function ArinPill() {
  const open = useLife((state) => state.arinOpen);
  const setOpen = useLife((state) => state.setArinOpen);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const node = canvas.current;
    const context = node?.getContext("2d");
    if (!node || !context) return;
    let frame = 0;
    const draw = (time: number) => {
      const width = node.clientWidth * 2;
      const height = node.clientHeight * 2;
      if (node.width !== width) {
        node.width = width;
        node.height = height;
      }
      context.clearRect(0, 0, width, height);
      const amp = open ? 1 : 0.12;
      const pad = 30;
      const mid = height / 2;
      const length = width - pad * 2;
      const seconds = time / 1000;
      const gradient = context.createLinearGradient(pad, 0, width - pad, 0);
      gradient.addColorStop(0, "rgba(255,255,255,0)");
      gradient.addColorStop(0.15, "rgba(255,255,255,.95)");
      gradient.addColorStop(0.85, "rgba(255,255,255,.95)");
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      context.strokeStyle = gradient;
      context.lineWidth = 2.2;
      context.beginPath();
      for (let index = 0; index <= 160; index += 1) {
        const u = index / 160;
        const x = pad + u * length;
        const envelope = Math.sin(Math.PI * u) ** 2;
        const y =
          mid +
          amp *
            envelope *
            height *
            0.36 *
            (Math.sin(u * 22 + seconds * 9) * 0.55 +
              Math.sin(u * 37 - seconds * 13) * 0.3 +
              Math.sin(u * 9 + seconds * 4) * 0.25);
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
      const dot = open ? 0.5 + Math.sin(seconds * 1.7) * 0.32 : 0.5;
      const dx = pad + dot * length;
      const dy =
        mid +
        amp *
          Math.sin(Math.PI * dot) ** 2 *
          height *
          0.36 *
          (Math.sin(dot * 22 + seconds * 9) * 0.55 + Math.sin(dot * 37 - seconds * 13) * 0.3);
      context.fillStyle = "#fff";
      context.beginPath();
      context.arc(dx, dy, open ? 5.5 : 4, 0, Math.PI * 2);
      context.fill();
      frame = window.requestAnimationFrame(draw);
    };
    frame = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  return (
    <div className={`arin${open ? " on" : ""}`}>
      <div className="arin-log">
        <div className="msg me">
          <span className="who">Du</span>
          Arin, hur går det med mina löften i maj?
        </div>
        <div className="msg ai">
          <span className="who">Arin</span>
          Du har hållit <b>4 av 5</b>. Datorn stängd 22:00 bröts två gånger förra veckan, båda på fredagar. Vill du justera löftet eller skärpa det?
        </div>
        <div className="msg me">
          <span className="who">Du</span>
          Skärp det. 21:30 resten av maj.
        </div>
        <div className="msg ai">
          <span className="who">Arin</span>
          Klart. Nytt löfte: datorn stängd 21:30 till 31 maj.
          <div className="chip">
            <span className="p">+40 per dag</span>
            <span className="m">−60 om det bryts</span>
          </div>
        </div>
      </div>
      <button
        type="button"
        className="pill"
        aria-pressed={open}
        aria-label="Prata med Arin"
        onClick={() => setOpen(!open)}
      >
        <canvas ref={canvas} />
      </button>
      <div className="arin-state">{open ? "Arin svarar" : "Arin"}</div>
    </div>
  );
}
