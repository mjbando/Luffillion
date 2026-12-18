"use client";

import { useState } from "react";

export type Season2PreviewTab = "lobby-paid" | "lobby-free" | "lobby-nika" | "finishers" | "characters";

const ITEMS: Array<{ id: Season2PreviewTab; label: string; href: string }> = [
  {
    id: "lobby-paid",
    label: "Lobby + Paid Pass (Lv 30)",
    href: "/preview-season2-lobby?dock=1&premium=1&xp=12000&char=beast-luffy",
  },
  {
    id: "lobby-nika",
    label: "Lobby · Sun God Nika",
    href: "/preview-season2-lobby?dock=1&premium=1&xp=12000&char=nika",
  },
  {
    id: "lobby-free",
    label: "Lobby + Free Pass (Veiled)",
    href: "/preview-season2-lobby?dock=1&premium=0&xp=2200&char=luffy",
  },
  {
    id: "finishers",
    label: "3 Victory Cinematics",
    href: "/preview-season2-finishers?dock=1&finisher=beast-storm-wrath&winner=left",
  },
  {
    id: "characters",
    label: "4 Character Sprites & Rigs",
    href: "/preview-season2-concepts?dock=1&char=beast-luffy",
  },
];

export default function Season2PreviewDock({ active }: { active: Season2PreviewTab }) {
  const [minimized, setMinimized] = useState(false);

  if (minimized) {
    return (
      <button
        type="button"
        onClick={() => setMinimized(false)}
        style={{
          position: "fixed",
          bottom: 12,
          right: 12,
          zIndex: 70,
          background: "linear-gradient(135deg, #0b1120 0%, #172038 100%)",
          color: "#fcd34d",
          border: "1px solid rgba(251, 191, 36, 0.55)",
          borderRadius: 999,
          padding: "7px 14px",
          fontSize: 12,
          fontWeight: 800,
          letterSpacing: "0.06em",
          boxShadow: "0 10px 28px rgba(0, 0, 0, 0.65)",
          cursor: "pointer",
        }}
      >
        ☀ SEASON 2 PREVIEW ▴
      </button>
    );
  }

  return (
    <nav
      aria-label="Season 2 preview navigation"
      style={{
        position: "fixed",
        bottom: 12,
        right: 12,
        zIndex: 70,
        maxWidth: "calc(100vw - 24px)",
        background: "linear-gradient(160deg, rgba(8, 13, 26, 0.96) 0%, rgba(19, 27, 50, 0.96) 100%)",
        border: "1px solid rgba(251, 191, 36, 0.5)",
        borderRadius: 12,
        padding: "10px 12px",
        boxShadow: "0 14px 36px rgba(0, 0, 0, 0.72), 0 0 24px rgba(245, 158, 11, 0.14)",
        backdropFilter: "blur(8px)",
        color: "#f8fafc",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 8,
          borderBottom: "1px solid rgba(148, 163, 184, 0.2)",
          paddingBottom: 6,
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: "0.09em",
            color: "#fcd34d",
            textTransform: "uppercase",
          }}
        >
          ☀ Season 2 · Void Century Preview
        </span>
        <button
          type="button"
          onClick={() => setMinimized(true)}
          aria-label="Minimize preview switcher"
          style={{
            background: "transparent",
            border: "none",
            color: "#94a3b8",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            padding: "0 4px",
          }}
        >
          Hide ▾
        </button>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {ITEMS.map((item) => {
          const isActive = item.id === active;
          return (
            <a
              key={item.id}
              href={item.href}
              style={{
                textDecoration: "none",
                fontSize: 12,
                fontWeight: 700,
                padding: "5px 10px",
                borderRadius: 7,
                background: isActive
                  ? "linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)"
                  : "rgba(30, 41, 59, 0.85)",
                color: isActive ? "#0f172a" : "#e2e8f0",
                border: isActive
                  ? "1px solid #fde68a"
                  : "1px solid rgba(148, 163, 184, 0.28)",
              }}
            >
              {item.label}
            </a>
          );
        })}
      </div>
    </nav>
  );
}
