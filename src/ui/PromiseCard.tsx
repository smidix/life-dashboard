import { promiseDetail, svInteger } from "../data/format.ts";
import { loggedToday } from "../state/scoring.ts";
import { useLife } from "../state/store.ts";

export function PromiseCard() {
  const data = useLife((state) => state.data);
  const keep = useLife((state) => state.keep);
  const markBroken = useLife((state) => state.markBroken);
  const pulse = useLife((state) => state.promisePulse);

  return (
    <aside className={`points glass${pulse ? " pulse-once" : ""}`}>
      <div className="pts-head">
        <span className="pts-label">Löftespoäng</span>
        <span className={`pts-num${pulse ? " bump" : ""}`}>{svInteger(data.promisePoints)}</span>
        <span className="pts-ratio">
          <b>{data.promisesKept}</b> av {data.promisesTotal} hållna
        </span>
      </div>
      <ul className="pts-list">
        {data.promises.map((promise) => {
          const logged = loggedToday(promise, data.today);
          const value = promise.status === "broken" ? `−${promise.penalty}` : `+${promise.reward}`;
          return (
            <li key={promise.id} className={promise.status}>
              <div>
                {promise.title}
                <small>{promiseDetail(promise)}</small>
                {promise.status === "active" && (
                  <div className="act">
                    {logged && promise.keptToday && <button type="button">Hållet idag</button>}
                    {logged && promise.brokenToday && <button type="button">Brutet idag</button>}
                    {!logged && (
                      <>
                        <button type="button" onClick={() => keep(promise.id)}>
                          Hållet idag
                        </button>
                        <button type="button" onClick={() => markBroken(promise.id)}>
                          Bröt det
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
              <span className="pv">{value}</span>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
