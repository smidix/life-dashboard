import { useLayoutEffect, useRef } from "react";
import { dayOfYear, daysInYear, formatShort } from "../data/format.ts";
import type { CalendarEvent, PointKind } from "../data/types.ts";
import { useLife } from "../state/store.ts";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Maj", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dec"] as const;
const MONTHS_LONG = [
  "Januari",
  "Februari",
  "Mars",
  "April",
  "Maj",
  "Juni",
  "Juli",
  "Augusti",
  "September",
  "Oktober",
  "November",
  "December",
] as const;
const MONTHS_TINY = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"] as const;

const LEGEND: { kind: PointKind; label: string; mark: string }[] = [
  { kind: "bild", label: "Bilder", mark: "foto" },
  { kind: "resa", label: "Resor", mark: "resa" },
  { kind: "sagt", label: "Sagt", mark: "citat" },
  { kind: "koppling", label: "Kopplingar", mark: "koppl" },
];

function monthOf(iso: string): number {
  return Number(iso.slice(5, 7)) - 1;
}

function dayOf(iso: string): number {
  return Number(iso.slice(8, 10));
}

function eventState(event: CalendarEvent, today: string): string {
  const text = `${event.title} ${event.detail}`.toLowerCase();
  if (text.includes("bröt") || text.includes("brutet")) return "broken";
  if (event.date > today) return "goal";
  if (event.date < today) return "kept";
  return "";
}

export function Legend() {
  return (
    <div className="legend">
      {LEGEND.map((item) => (
        <span key={item.kind}>
          <i className={`d ${item.mark}`} />
          {item.label}
        </span>
      ))}
    </div>
  );
}

export function LevelChip() {
  const profile = useLife((state) => state.data.profile);
  const travel = useLife((state) => state.travel);
  const xp = Math.min(100, (profile.levelXp / profile.levelXpGoal) * 100);
  return (
    <button type="button" className="lvchip glass" onClick={() => travel("character")}>
      <span className="lv">
        <small>Level</small>
        {profile.level}
      </span>
      <span className="lvxp">
        <span style={{ width: `${xp}%` }} />
      </span>
      <span className="lvtxt">
        {profile.levelXp.toLocaleString("sv-SE")} / {profile.levelXpGoal.toLocaleString("sv-SE")} XP
      </span>
    </button>
  );
}

export function TopBar() {
  const open = useLife((state) => state.calendarOpen);
  const toggle = useLife((state) => state.toggleCalendar);
  const today = useLife((state) => state.data.today);
  const events = useLife((state) => state.data.events);
  const year = Number(today.slice(0, 4));
  const progress = (dayOfYear(today) / daysInYear(year)) * 100;
  const todayMonth = monthOf(today);
  const upcoming = [...events].filter((event) => event.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  const barRef = useRef<HTMLButtonElement>(null);
  const shapeRef = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    const bar = barRef.current;
    const shape = shapeRef.current;
    if (!bar || !shape) return;
    const fill = shape.querySelector(".fill");
    const edge = shape.querySelector(".edge");
    const draw = () => {
      const width = bar.offsetWidth;
      const height = bar.offsetHeight;
      const radius = Math.min(70, height, width / 2 - 8);
      const path = open
        ? `M0,0 L${width},0 L${width},${height} L0,${height}`
        : `M0,0 C${radius * 0.72},0 ${radius * 0.28},${height} ${radius},${height} L${width - radius},${height} C${width - radius * 0.28},${height} ${width - radius * 0.72},0 ${width},0`;
      fill?.setAttribute("d", `${path} Z`);
      edge?.setAttribute("d", path);
      shape.setAttribute("viewBox", `0 0 ${width} ${height}`);
      shape.style.height = `${height}px`;
      bar.style.clipPath = `path('${path} Z')`;
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(bar);
    return () => observer.disconnect();
  }, [open]);

  return (
    <header className={`year${open ? " open" : ""}`}>
      <svg ref={shapeRef} className="year-shape" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="yg" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#1b1b1e" />
            <stop offset="1" stopColor="#2a2a2e" />
          </linearGradient>
          <linearGradient id="ys" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset=".22" stopColor="#fff" stopOpacity=".28" />
            <stop offset=".78" stopColor="#fff" stopOpacity=".28" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path className="fill" fill="url(#yg)" fillOpacity={0.82} />
        <path className="edge" fill="none" stroke="url(#ys)" strokeWidth={1} />
      </svg>
      <button
        ref={barRef}
        type="button"
        className="year-bar"
        aria-expanded={open}
        aria-controls="cal"
        onClick={toggle}
      >
        <span className="year-num">{year}</span>
        <span className="track">
          <span className="track-fill" style={{ width: `${progress}%` }} />
          <span className="ticks">
            {MONTHS.map((name, index) => {
              const left = (index / 12) * 100;
              return (
                <span key={name} className={index <= todayMonth ? "past" : ""} style={{ left: `${left}%` }}>
                  {name}
                </span>
              );
            })}
            {MONTHS.map((name, index) => (
              <i key={`${name}-tick`} style={{ left: `${(index / 12) * 100}%` }} />
            ))}
          </span>
          <span className="marks">
            {events.map((event) => (
              <i
                key={event.id}
                className={`mk ${eventState(event, today)}`}
                style={{ left: `${(dayOfYear(event.date) / daysInYear(year)) * 100}%` }}
                title={`${formatShort(event.date)}: ${event.title}`}
              />
            ))}
          </span>
          <span className="now" style={{ left: `${progress}%` }}>
            <i />
            <b>Idag {formatShort(today)}</b>
          </span>
        </span>
        <span className="year-meta">
          <b>Dag {dayOfYear(today)}</b>
          <small>av {daysInYear(year)}</small>
        </span>
        <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </button>
      <section className="cal" id="cal" aria-hidden={!open}>
        <div className="cal-grid">
          {MONTHS_LONG.map((name, index) => {
            const monthEvents = events.filter((event) => monthOf(event.date) === index);
            const state = index < todayMonth ? "past" : index === todayMonth ? "cur" : "";
            const kept = monthEvents.filter((event) => eventState(event, today) === "kept").length;
            return (
              <div key={name} className={`cm ${state}`}>
                <h4>
                  {name}
                  {state === "past" && monthEvents.length > 0 && (
                    <small>
                      {kept}/{monthEvents.length}
                    </small>
                  )}
                </h4>
                {monthEvents.slice(0, 3).map((event) => (
                  <div key={event.id} className={`ev ${eventState(event, today)}`}>
                    <i />
                    <span>
                      {event.title}
                      <small>
                        {dayOf(event.date)} {MONTHS_TINY[index]}
                        {eventState(event, today) === "broken"
                          ? ", brutet"
                          : eventState(event, today) === "kept"
                            ? ", hållet"
                            : ""}
                      </small>
                    </span>
                  </div>
                ))}
                {monthEvents.length > 3 && <div className="ev goal"><i /><span>+{monthEvents.length - 3} till</span></div>}
              </div>
            );
          })}
        </div>
        <div className="cal-side">
          <h3>Nästa på tur</h3>
          <ol className="next">
            {upcoming.map((event) => {
              const left = dayOfYear(event.date) - dayOfYear(today);
              return (
                <li key={event.id}>
                  <b>
                    {dayOf(event.date)}
                    <small>{MONTHS_TINY[monthOf(event.date)]}</small>
                  </b>
                  <span>
                    {event.title}
                    <em>{left === 0 ? "Idag" : `Om ${left} dagar`}</em>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </header>
  );
}
