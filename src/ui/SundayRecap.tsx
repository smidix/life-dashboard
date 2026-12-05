import { formatDayMonth } from "../data/format.ts";
import { useLife } from "../state/store.ts";

export function SundayRecap() {
  const recap = useLife((state) => state.data.recap);
  const sources = useLife((state) => state.sources);
  const close = useLife((state) => state.closePanel);
  const reset = useLife((state) => state.resetExample);

  return (
    <section className="sheet open">
      <button type="button" className="sheet-x" onClick={close} aria-label="Stäng">
        ×
      </button>
      <h3>
        {recap.weekLabel} · {formatDayMonth(recap.date)}
      </h3>
      <h2>{recap.title}</h2>
      <p className="mt-4 text-sm leading-relaxed text-white/75">{recap.intro}</p>
      <div className="mt-5 space-y-4">
        {recap.sections.map((section) => (
          <section key={section.heading}>
            <h3 className="text-xs tracking-wide text-white/40">{section.heading}</h3>
            <p className="mt-1 text-sm leading-relaxed text-white/80">{section.body}</p>
          </section>
        ))}
      </div>
      <blockquote className="mt-5 rounded-2xl bg-white/5 px-4 py-3 text-sm leading-relaxed text-white/80">
        {recap.arin}
      </blockquote>
      <div className="mt-5 border-t border-white/10 pt-4">
        <p className="text-[11px] tracking-wide text-white/35">Källor</p>
        <ul className="mt-2 space-y-1">
          {sources.map((source) => (
            <li key={source.id} className="text-[12px] text-white/50">
              {source.name}: {source.state === "example" ? "exempeldata" : "inte kopplad"}
            </li>
          ))}
        </ul>
        <button type="button" className="mt-3 text-[11px] text-white/40 underline-offset-2 hover:underline" onClick={reset}>
          Återställ exempeldata
        </button>
      </div>
    </section>
  );
}
