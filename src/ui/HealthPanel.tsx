import { svNumber } from "../data/format.ts";
import { useLife } from "../state/store.ts";

export function HealthPanel() {
  const health = useLife((state) => state.data.health);
  const close = useLife((state) => state.closePanel);
  const max = Math.max(...health.sleepHours, 1);

  return (
    <section className="sheet open">
      <button type="button" className="sheet-x" onClick={close} aria-label="Stäng">
        ×
      </button>
      <h2>Hälsa</h2>
      <div className="mt-5 grid grid-cols-3 gap-3">
        {[
          ["Vilopuls", String(health.restingHr)],
          ["Sömn", health.sleepLabel],
          ["Pass i år", String(health.sessionsThisYear)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-white/5 px-3 py-3">
            <p className="text-[11px] text-white/40">{label}</p>
            <p className="num mt-1 text-xl">{value}</p>
          </div>
        ))}
      </div>
      <p className="mt-5 text-xs text-white/40">Sömn, sju nätter</p>
      <div className="mt-2 flex h-28 items-end gap-2">
        {health.sleepHours.map((hours, index) => (
          <div key={health.sleepLabels[index]} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-20 w-full items-end">
              <div className="w-full rounded-t-lg bg-white/80" style={{ height: `${(hours / max) * 100}%` }} />
            </div>
            <span className="text-[10px] text-white/40">{health.sleepLabels[index]}</span>
            <span className="num text-[10px] text-white/55">{svNumber(hours, 1)}</span>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm leading-relaxed text-white/70">{health.note}</p>
      <p className="mt-3 text-sm text-white/70">{health.latestSession}</p>
      <p className="mt-4 text-[11px] text-white/35">Exempeldata. Hälsoadaptern är inte kopplad.</p>
    </section>
  );
}
