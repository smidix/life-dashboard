import { useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";
import type { PanelId, RoomId } from "../data/types.ts";
import { useLife } from "../state/store.ts";

interface Item {
  id: string;
  label: string;
  icon: ReactNode;
  badge?: string;
  room?: RoomId;
  panel?: PanelId;
}

function Ico({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      {children}
    </svg>
  );
}

export function LeftMenu() {
  const room = useLife((state) => state.room);
  const panel = useLife((state) => state.panel);
  const open = useLife((state) => state.menuOpen);
  const toggleMenu = useLife((state) => state.toggleMenu);
  const travel = useLife((state) => state.travel);
  const openPanel = useLife((state) => state.openPanel);
  const pulse = useLife((state) => state.pulsePromises);
  const level = useLife((state) => state.data.profile.level);
  const activePromises = useLife((state) => state.data.promises.filter((item) => item.status !== "kept").length);
  const shapeRef = useRef<SVGSVGElement>(null);
  const navRef = useRef<HTMLElement>(null);

  const items: Item[] = [
    {
      id: "oversikt",
      label: "Översikt",
      room: "globe",
      panel: "none",
      icon: (
        <Ico>
          <circle cx="10" cy="10" r="7" />
          <path d="M3 10h14M10 3c3 3.5 3 10.5 0 14M10 3c-3 3.5-3 10.5 0 14" />
        </Ico>
      ),
    },
    {
      id: "karaktar",
      label: "Karaktär",
      room: "character",
      badge: `LV ${level}`,
      icon: (
        <Ico>
          <circle cx="10" cy="6" r="3" />
          <path d="M4 18c.6-4 3-6 6-6s5.4 2 6 6" />
        </Ico>
      ),
    },
    {
      id: "loften",
      label: "Löften",
      badge: `${activePromises} aktiva`,
      icon: (
        <Ico>
          <path d="M5 10.5l3 3 7-7" />
          <rect x="2.5" y="2.5" width="15" height="15" rx="2" />
        </Ico>
      ),
    },
    {
      id: "bibliotek",
      label: "Biblioteket",
      room: "library",
      icon: (
        <Ico>
          <path d="M4 4h4v12H4zM8 4h4v12H8zM12 5h4v11h-4z" />
        </Ico>
      ),
    },
    {
      id: "halsa",
      label: "Hälsa",
      panel: "health",
      icon: (
        <Ico>
          <path d="M2 10h4l2-4 4 8 2-4h4" />
        </Ico>
      ),
    },
    {
      id: "anteckningar",
      label: "Anteckningar",
      panel: "notes",
      icon: (
        <Ico>
          <path d="M5 3h8l3 3v11H5zM8 9h5M8 12h5" />
        </Ico>
      ),
    },
    {
      id: "recap",
      label: "Söndagsrecap",
      panel: "recap",
      icon: (
        <Ico>
          <path d="M10 4a6 6 0 1 1-6 6M4 5v5h5" />
        </Ico>
      ),
    },
  ];

  useLayoutEffect(() => {
    const nav = navRef.current;
    const shape = shapeRef.current;
    if (!nav || !shape) return;
    const fill = shape.querySelector(".fill");
    const edge = shape.querySelector(".edge");
    const draw = () => {
      const width = nav.offsetWidth;
      const height = nav.offsetHeight;
      const radius = 70;
      const path = `M0,0 C0,${radius * 0.72} ${width},${radius * 0.28} ${width},${radius} L${width},${height - radius} C${width},${height - radius * 0.28} 0,${height - radius * 0.72} 0,${height}`;
      fill?.setAttribute("d", `${path} Z`);
      edge?.setAttribute("d", path);
      shape.setAttribute("viewBox", `0 0 ${width} ${height}`);
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [open]);

  const go = (item: Item) => {
    if (item.id === "loften") {
      travel("globe");
      pulse();
      return;
    }
    if (item.room) travel(item.room);
    if (item.panel) openPanel(item.panel);
  };

  const active = (item: Item) => {
    if (item.id === "loften") return false;
    if (item.panel && item.panel !== "none") return panel === item.panel;
    return item.room === room && panel === "none";
  };

  return (
    <nav ref={navRef} className={`fold${open ? "" : " closed"}`} aria-label="Meny">
      <svg ref={shapeRef} className="fold-shape" preserveAspectRatio="none">
        <defs>
          <linearGradient id="fg" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#1b1b1e" />
            <stop offset="1" stopColor="#2a2a2e" />
          </linearGradient>
          <linearGradient id="fs" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset=".3" stopColor="#fff" stopOpacity=".28" />
            <stop offset=".7" stopColor="#fff" stopOpacity=".28" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path className="fill" fill="url(#fg)" fillOpacity={0.82} />
        <path className="edge" fill="none" stroke="url(#fs)" strokeWidth={1} />
      </svg>
      <ul className="fold-items">
        {items.map((item) => (
          <li key={item.id}>
            <button type="button" className={active(item) ? "on" : ""} onClick={() => go(item)}>
              {item.icon}
              <span>{item.label}</span>
              {item.badge && <em>{item.badge}</em>}
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="fold-toggle"
        aria-label={open ? "Fäll ihop menyn" : "Fäll ut menyn"}
        onClick={toggleMenu}
      >
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="M8 2L4 6l4 4" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </button>
    </nav>
  );
}
