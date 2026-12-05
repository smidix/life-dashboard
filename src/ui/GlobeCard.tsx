import { useEffect, useState } from "react";
import { formatShort } from "../data/format.ts";
import type { PointKind } from "../data/types.ts";
import { useLife } from "../state/store.ts";

const KIND: Record<PointKind, string> = {
  bild: "Bild",
  resa: "Resa",
  sagt: "Sagt",
  koppling: "Koppling",
};

export function GlobeCard() {
  const id = useLife((state) => state.selectedPointId);
  const points = useLife((state) => state.data.globePoints);
  const close = useLife((state) => state.selectPoint);
  const point = points.find((item) => item.id === id);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setExpanded(false);
  }, [id]);

  if (!point) return null;

  return (
    <article className="mcard show pinned dock" role="dialog">
      {point.image && (
        <div className="mc-img">
          <img src={point.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          <span>{point.place}</span>
        </div>
      )}
      <div className="mc-b">
        <div className="mc-top">
          <span className="t">{KIND[point.kind]}</span>
          <span>{formatShort(point.date)}</span>
        </div>
        <h5>{point.title}</h5>
        {point.kind === "sagt" ? <q>{point.summary}</q> : <p>{expanded ? point.body : point.summary}</p>}
        <div className="act" style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <button type="button" className="key" onClick={() => setExpanded((value) => !value)}>
            {expanded ? "Dölj" : "Läs"}
          </button>
          <button type="button" className="key" onClick={() => close(null)}>
            Stäng
          </button>
        </div>
      </div>
    </article>
  );
}
