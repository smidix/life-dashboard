import { keptPercent, svInteger, svNumber } from "../data/format.ts";
import { useLife } from "../state/store.ts";

export function CharacterSheet() {
  const data = useLife((state) => state.data);
  const travel = useLife((state) => state.travel);
  const { profile, health, money, discipline, lastBroken } = data;
  const percent = keptPercent(data.promisesKept, data.promisesTotal);
  const [first, ...rest] = profile.name.split(" ");
  const xp = Math.round((profile.levelXp / profile.levelXpGoal) * 100);
  const left = profile.levelXpGoal - profile.levelXp;

  return (
    <>
      <div className="char-title">
        <span className="char-kicker">Din karaktär</span>
        <h1>
          {first} <b>{rest.join(" ")}</b>
        </h1>
        <p>
          {profile.age} år, {profile.role}. {profile.city}.
        </p>
      </div>
      <section className="spec">
        <div className="spec-lv">
          <div className="lvbig">
            <small>Level</small>
            <b>{profile.level}</b>
          </div>
          <div className="xp">
            <div className="xp-row">
              <span>XP</span>
              <span>
                <b>{svInteger(profile.levelXp)}</b> / {svInteger(profile.levelXpGoal)}
              </span>
            </div>
            <div className="xp-bar">
              <span style={{ ["--v" as string]: `${xp}%` }} />
            </div>
            <div className="xp-row dim">
              <span>Till level {profile.level + 1}</span>
              <span>{svInteger(left)} XP</span>
            </div>
          </div>
        </div>
        <div className="stats">
          <Stat
            label="Hälsa & träning"
            value={health.score}
            details={[`${health.sessionsThisYear} pass i år`, `Vilopuls ${health.restingHr}`, `Sömn ${health.sleepLabel}`]}
          />
          <Stat
            label="Pengar & bolag"
            value={money.score}
            details={[`MRR ${svInteger(money.mrrKr)} kr`, `Buffert ${svNumber(money.bufferMonths, 1)} mån`, `${money.customers} kunder`]}
          />
          <Stat
            label="Disciplin & tasks"
            value={discipline.score}
            details={[
              `${svInteger(discipline.tasksDone)} tasks klara`,
              `Streak ${discipline.streakDays} dagar`,
              `Snitt ${svNumber(discipline.deepFocusHoursPerWeek, 1)} h djupt fokus/v`,
            ]}
          />
        </div>
        <div className="ratio">
          <div className="ring">
            <svg viewBox="0 0 64 64">
              <circle cx="32" cy="32" r="27" className="bg" />
              <circle cx="32" cy="32" r="27" className="fg" style={{ ["--p" as string]: percent / 100 }} />
            </svg>
            <b>{percent}%</b>
          </div>
          <div className="ratio-t">
            <span>Löften hållna</span>
            <b>
              {data.promisesKept} av {data.promisesTotal}
            </b>
            <small>
              Senast brutet: {lastBroken.label}. {lastBroken.followUp}.
            </small>
          </div>
        </div>
      </section>
      <button type="button" className="back" onClick={() => travel("globe")}>
        <span className="key">Esc</span>Tillbaka till globen
      </button>
      <div className="turnhint">Dra för att snurra</div>
    </>
  );
}

function Stat({ label, value, details }: { label: string; value: number; details: string[] }) {
  return (
    <div className="stat">
      <div className="stat-h">
        <span>{label}</span>
        <b>{value}</b>
      </div>
      <div className="seg">
        <i style={{ ["--w" as string]: `${value}%` }} />
      </div>
      <div className="stat-d">
        {details.map((detail) => (
          <span key={detail}>{detail}</span>
        ))}
      </div>
    </div>
  );
}
