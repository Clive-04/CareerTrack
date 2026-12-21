"use client";

import { useEffect, useRef } from "react";

/**
 * Bespoke fine-line editorial SVG artwork for CareerTrack's Bento surfaces.
 * Keeps visual richness high without stock clipart or AI-neon clichés.
 */

export function PineCompassArt() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 360 260"
      fill="none"
      className="app-float-slow pointer-events-none absolute -right-8 -top-6 h-[17rem] w-[22rem] opacity-85"
    >
      <circle cx="245" cy="110" r="118" stroke="rgba(243,201,91,0.16)" strokeWidth="1.2" />
      <circle cx="245" cy="110" r="82" stroke="rgba(255,255,255,0.14)" strokeWidth="1" strokeDasharray="4 6" />
      <circle cx="245" cy="110" r="46" stroke="rgba(110,231,183,0.24)" strokeWidth="1.2" />
      <path
        d="M90 210 C 155 190, 190 140, 245 110 C 280 90, 315 62, 345 28"
        stroke="url(#pineArc)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="245" cy="110" r="7" fill="#f3c95b" />
      <circle cx="245" cy="110" r="15" stroke="#f3c95b" strokeOpacity="0.4" strokeWidth="1.5" />
      <circle cx="164" cy="166" r="4" fill="#6ee7b7" />
      <defs>
        <linearGradient id="pineArc" x1="90" y1="210" x2="345" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6ee7b7" stopOpacity="0.1" />
          <stop offset="0.55" stopColor="#6ee7b7" stopOpacity="0.7" />
          <stop offset="1" stopColor="#f3c95b" stopOpacity="0.95" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function CobaltOrbitArt() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 260 240"
      fill="none"
      className="pointer-events-none absolute -bottom-10 -right-8 h-52 w-56 opacity-75"
    >
      <circle cx="170" cy="150" r="95" stroke="rgba(195,210,247,0.16)" strokeWidth="1.2" />
      <circle cx="170" cy="150" r="64" stroke="rgba(110,231,183,0.18)" strokeWidth="1" strokeDasharray="3 5" />
      <path d="M50 220 Q 130 145 245 120" stroke="rgba(195,210,247,0.22)" strokeWidth="1.4" />
    </svg>
  );
}

export function MarigoldWaveArt() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 180"
      fill="none"
      className="pointer-events-none absolute -bottom-6 -right-4 h-40 w-64 opacity-45"
    >
      <path d="M10 155 C 80 110, 140 165, 220 95 C 265 55, 295 42, 320 20" stroke="#171614" strokeWidth="1.4" />
      <path d="M40 175 C 110 130, 165 178, 245 112 C 282 80, 305 68, 325 52" stroke="#171614" strokeWidth="1" strokeDasharray="4 5" />
      <circle cx="220" cy="95" r="5" fill="#171614" />
    </svg>
  );
}

export type BackdropVariant =
  | "landing"
  | "dashboard"
  | "jobs"
  | "applications"
  | "interviews"
  | "materials";

const AMBIENT_POOLS: Record<
  BackdropVariant,
  {
    tint: string;
    a: { pos: string; color: string };
    b: { pos: string; color: string };
    c: { pos: string; color: string };
  }
> = {
  landing: {
    tint: "rgba(243, 240, 232, 0)",
    a: { pos: "-left-28 -top-24 h-[32rem] w-[32rem]", color: "rgba(21, 56, 44, 0.14)" },
    b: { pos: "-right-24 top-16 h-[34rem] w-[34rem]", color: "rgba(30, 51, 105, 0.14)" },
    c: { pos: "-bottom-28 left-1/3 h-[30rem] w-[36rem]", color: "rgba(243, 201, 91, 0.24)" },
  },
  dashboard: {
    tint: "rgba(21, 56, 44, 0.025)",
    a: { pos: "-left-20 -top-28 h-[36rem] w-[36rem]", color: "rgba(21, 56, 44, 0.18)" },
    b: { pos: "right-0 -top-12 h-[30rem] w-[30rem]", color: "rgba(243, 201, 91, 0.26)" },
    c: { pos: "-bottom-32 left-1/4 h-[30rem] w-[38rem]", color: "rgba(30, 51, 105, 0.1)" },
  },
  jobs: {
    tint: "rgba(30, 51, 105, 0.03)",
    a: { pos: "-right-20 -top-24 h-[38rem] w-[38rem]", color: "rgba(30, 51, 105, 0.2)" },
    b: { pos: "-left-24 top-1/3 h-[30rem] w-[30rem]", color: "rgba(243, 201, 91, 0.22)" },
    c: { pos: "-bottom-24 right-1/4 h-[28rem] w-[34rem]", color: "rgba(21, 56, 44, 0.12)" },
  },
  applications: {
    tint: "rgba(21, 56, 44, 0.02)",
    a: { pos: "-left-24 top-12 h-[34rem] w-[36rem]", color: "rgba(30, 51, 105, 0.16)" },
    b: { pos: "-right-20 bottom-10 h-[34rem] w-[36rem]", color: "rgba(21, 56, 44, 0.18)" },
    c: { pos: "-top-24 left-1/3 h-[26rem] w-[34rem]", color: "rgba(243, 201, 91, 0.2)" },
  },
  interviews: {
    tint: "rgba(243, 201, 91, 0.04)",
    a: { pos: "-left-20 -top-16 h-[34rem] w-[34rem]", color: "rgba(243, 201, 91, 0.3)" },
    b: { pos: "-right-24 top-1/4 h-[34rem] w-[34rem]", color: "rgba(21, 56, 44, 0.16)" },
    c: { pos: "-bottom-28 left-1/3 h-[28rem] w-[34rem]", color: "rgba(180, 116, 8, 0.14)" },
  },
  materials: {
    tint: "rgba(30, 51, 105, 0.02)",
    a: { pos: "-left-24 -bottom-20 h-[36rem] w-[36rem]", color: "rgba(21, 56, 44, 0.17)" },
    b: { pos: "-right-16 -top-20 h-[36rem] w-[36rem]", color: "rgba(30, 51, 105, 0.18)" },
    c: { pos: "top-1/2 left-1/2 -translate-x-1/2 h-[28rem] w-[32rem]", color: "rgba(243, 201, 91, 0.18)" },
  },
};

function LandingBackdropSvg() {
  return (
    <svg
      viewBox="0 0 1440 900"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      className="app-backdrop-scene absolute inset-0 h-full w-full"
    >
      {/* Main rising Career Track route */}
      <path
        d="M-40 790 C 160 760, 220 650, 390 610 C 560 570, 620 450, 800 410 C 980 370, 1080 240, 1260 185 C 1340 160, 1410 110, 1490 70"
        stroke="rgba(21, 56, 44, 0.2)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M-40 830 C 190 790, 260 690, 430 650 C 600 610, 670 495, 850 455 C 1020 415, 1130 285, 1310 230 C 1380 205, 1430 165, 1490 130"
        stroke="rgba(30, 51, 105, 0.18)"
        strokeWidth="1.5"
        strokeDasharray="6 8"
        strokeLinecap="round"
        className="app-track-flow"
      />

      {[
        { x: 115, y: 748, label: "01 SAVED", color: "#5e5a52" },
        { x: 390, y: 610, label: "02 APPLIED", color: "#1e3369" },
        { x: 640, y: 472, label: "03 ASSESSMENT", color: "#1e3369" },
        { x: 890, y: 374, label: "04 INTERVIEW", color: "#15382c" },
        { x: 1145, y: 230, label: "05 FINAL", color: "#15382c" },
        { x: 1345, y: 145, label: "06 OFFER", color: "#b47408" },
      ].map((stop) => (
        <g key={stop.label}>
          <circle cx={stop.x} cy={stop.y} r="14" stroke={stop.color} strokeOpacity="0.2" strokeWidth="1.2" />
          <circle cx={stop.x} cy={stop.y} r="5.5" fill="#f3f0e8" stroke={stop.color} strokeOpacity="0.45" strokeWidth="2.2" />
          <text
            x={stop.x + 18}
            y={stop.y + 4}
            fill={stop.color}
            fillOpacity="0.32"
            fontSize="10.5"
            fontWeight="700"
            letterSpacing="1.4"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            {stop.label}
          </text>
        </g>
      ))}

      {/* Bottom-left Résumé Dossier */}
      <g transform="translate(48, 520) rotate(-7)" opacity="0.22" stroke="#15382c" strokeWidth="1.5">
        <rect x="0" y="0" width="132" height="172" rx="14" fill="rgba(255,255,255,0.45)" />
        <circle cx="32" cy="34" r="12" />
        <line x1="54" y1="28" x2="108" y2="28" strokeLinecap="round" />
        <line x1="54" y1="40" x2="90" y2="40" strokeLinecap="round" strokeOpacity="0.65" />
        <line x1="20" y1="68" x2="112" y2="68" strokeLinecap="round" />
        <line x1="20" y1="84" x2="98" y2="84" strokeLinecap="round" />
        <line x1="20" y1="100" x2="106" y2="100" strokeLinecap="round" />
        <rect x="20" y="122" width="40" height="16" rx="8" />
        <rect x="68" y="122" width="44" height="16" rx="8" />
        <path d="M24 154 l5 5 l11 -11" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        <line x1="48" y1="154" x2="104" y2="154" strokeLinecap="round" />
      </g>

      {/* Top-right Interview Calendar */}
      <g transform="translate(1235, 290) rotate(6)" opacity="0.22" stroke="#1e3369" strokeWidth="1.5">
        <rect x="0" y="14" width="144" height="122" rx="14" fill="rgba(255,255,255,0.45)" />
        <line x1="0" y1="46" x2="144" y2="46" />
        <line x1="36" y1="4" x2="36" y2="24" strokeLinecap="round" strokeWidth="2" />
        <line x1="108" y1="4" x2="108" y2="24" strokeLinecap="round" strokeWidth="2" />
        <rect x="18" y="62" width="22" height="18" rx="4" />
        <rect x="52" y="62" width="22" height="18" rx="4" />
        <rect x="86" y="62" width="22" height="18" rx="4" fill="rgba(243, 201, 91, 0.7)" />
        <rect x="18" y="92" width="22" height="18" rx="4" />
        <rect x="52" y="92" width="22" height="18" rx="4" fill="rgba(21, 56, 44, 0.35)" />
        <rect x="86" y="92" width="22" height="18" rx="4" />
      </g>

      {/* Bottom-right Briefcase */}
      <g transform="translate(1190, 670) rotate(-5)" opacity="0.2" stroke="#15382c" strokeWidth="1.5">
        <rect x="12" y="32" width="124" height="84" rx="14" fill="rgba(255,255,255,0.4)" />
        <path d="M50 32 V 18 C 50 12, 54 10, 60 10 H 88 C 94 10, 98 12, 98 18 V 32" />
        <path d="M12 64 Q 74 78 136 64" />
        <circle cx="74" cy="70" r="5" fill="#f3c95b" />
      </g>
    </svg>
  );
}

function DashboardBackdropSvg() {
  return (
    <svg
      viewBox="0 0 1440 900"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      className="app-backdrop-scene absolute inset-0 h-full w-full"
    >
      {/* Layered paper-cut editorial hill/arch silhouettes at the bottom */}
      <path
        d="M-60 900 V 740 C 240 640, 520 790, 860 700 C 1140 625, 1310 660, 1500 590 V 900 Z"
        fill="rgba(21, 56, 44, 0.055)"
      />
      <path
        d="M-60 900 V 810 C 310 735, 620 845, 980 760 C 1220 705, 1360 735, 1500 685 V 900 Z"
        fill="rgba(243, 201, 91, 0.12)"
      />

      {/* Giant Architectural Botanical Sun-Dial / North-Star Emblem in top-right */}
      <g transform="translate(1310, 165)" opacity="0.26" stroke="#15382c">
        <circle cx="0" cy="0" r="190" strokeWidth="1" strokeDasharray="2 10" />
        <circle cx="0" cy="0" r="136" strokeWidth="1.2" />
        <circle cx="0" cy="0" r="78" strokeWidth="1" />
        <path d="M0 -110 L14 -14 L110 0 L14 14 L0 110 L-14 14 L-110 0 L-14 -14 Z" fill="rgba(243, 201, 91, 0.45)" stroke="#15382c" strokeWidth="1.2" />
        <circle cx="0" cy="0" r="10" fill="#15382c" />
      </g>

      {/* Subtle architectural dot matrix in top-left margin */}
      <g opacity="0.22" fill="#15382c">
        {[0, 1, 2, 3, 4].map((row) =>
          [0, 1, 2, 3].map((col) => (
            <circle key={`${row}-${col}`} cx={44 + col * 24} cy={130 + row * 24} r="2" />
          )),
        )}
      </g>

      {/* Bottom-left Milestone Pennant */}
      <g transform="translate(46, 635) rotate(-5)" opacity="0.24" stroke="#15382c" strokeWidth="1.6">
        <line x1="26" y1="12" x2="26" y2="164" strokeLinecap="round" strokeWidth="2.2" />
        <path d="M26 20 L 120 46 L 26 72 Z" fill="rgba(243, 201, 91, 0.65)" />
        <circle cx="26" cy="10" r="5" fill="#15382c" />
      </g>
    </svg>
  );
}

function JobsBackdropSvg() {
  return (
    <svg
      viewBox="0 0 1440 900"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      className="app-backdrop-scene absolute inset-0 h-full w-full"
    >
      {/* Oversized Deep Cobalt Opportunity Radar radiating from top-right */}
      <g transform="translate(1335, 195)" opacity="0.24" stroke="#1e3369">
        <circle cx="0" cy="0" r="420" strokeWidth="1" strokeDasharray="8 12" className="app-track-flow" />
        <circle cx="0" cy="0" r="310" strokeWidth="1.2" />
        <circle cx="0" cy="0" r="205" strokeWidth="1.2" />
        <circle cx="0" cy="0" r="108" strokeWidth="1.4" fill="rgba(30, 51, 105, 0.06)" />
        <line x1="-440" y1="0" x2="440" y2="0" strokeWidth="0.9" strokeOpacity="0.45" />
        <line x1="0" y1="-440" x2="0" y2="440" strokeWidth="0.9" strokeOpacity="0.45" />
        {/* Radar sweep wedge */}
        <path d="M0 0 L -215 -140 A 256 256 0 0 1 -65 -248 Z" fill="rgba(30, 51, 105, 0.1)" stroke="none" />
        {/* Pinned opportunity beacons */}
        <circle cx="-182" cy="-94" r="7" fill="#f3c95b" stroke="#1e3369" strokeWidth="2" />
        <circle cx="-250" cy="128" r="6" fill="#15382c" />
        <circle cx="-96" cy="182" r="5" fill="#1e3369" />
        <text x="-248" y="-108" fill="#1e3369" fontSize="11" fontWeight="700" letterSpacing="1.6" fontFamily="ui-sans-serif, system-ui, sans-serif">
          92% FIT
        </text>
        <text x="-316" y="148" fill="#15382c" fontSize="10" fontWeight="700" letterSpacing="1.4" fontFamily="ui-sans-serif, system-ui, sans-serif">
          SHORTLIST
        </text>
      </g>

      {/* Bottom-left Fanned Saved Job Cards */}
      <g transform="translate(28, 560)" opacity="0.24" stroke="#1e3369" strokeWidth="1.5">
        <g transform="rotate(-14 70 70)">
          <rect x="0" y="0" width="144" height="106" rx="16" fill="rgba(30, 51, 105, 0.08)" />
        </g>
        <g transform="translate(18, 12) rotate(-6 70 70)">
          <rect x="0" y="0" width="144" height="106" rx="16" fill="rgba(255, 255, 255, 0.55)" />
          <path d="M108 0 V 32 L 118 24 L 128 32 V 0" fill="rgba(243, 201, 91, 0.85)" />
          <line x1="20" y1="28" x2="86" y2="28" strokeLinecap="round" strokeWidth="2.2" />
          <line x1="20" y1="46" x2="70" y2="46" strokeLinecap="round" strokeOpacity="0.6" />
          <rect x="20" y="66" width="46" height="18" rx="9" />
          <rect x="72" y="66" width="48" height="18" rx="9" fill="rgba(30, 51, 105, 0.16)" />
        </g>
      </g>
    </svg>
  );
}

function ApplicationsBackdropSvg() {
  return (
    <svg
      viewBox="0 0 1440 900"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      className="app-backdrop-scene absolute inset-0 h-full w-full"
    >
      {/* 4 Editorial Vertical Pipeline Swimlane Columns with Tall Watermark Numerals */}
      {[
        { x: 40, num: "01", label: "APPLIED", fill: "rgba(30, 51, 105, 0.04)", ink: "#1e3369" },
        { x: 390, num: "02", label: "SCREENING", fill: "rgba(21, 56, 44, 0.035)", ink: "#15382c" },
        { x: 740, num: "03", label: "INTERVIEW", fill: "rgba(243, 201, 91, 0.06)", ink: "#b47408" },
        { x: 1090, num: "04", label: "OFFER", fill: "rgba(21, 56, 44, 0.05)", ink: "#15382c" },
      ].map((col) => (
        <g key={col.num} transform={`translate(${col.x}, 95)`}>
          <rect x="0" y="0" width="310" height="770" rx="28" fill={col.fill} stroke={col.ink} strokeOpacity="0.09" strokeWidth="1.2" />
          <text
            x="24"
            y="84"
            fill={col.ink}
            fillOpacity="0.12"
            fontSize="74"
            fontWeight="700"
            fontFamily="Georgia, serif"
          >
            {col.num}
          </text>
          <text
            x="28"
            y="108"
            fill={col.ink}
            fillOpacity="0.22"
            fontSize="10.5"
            fontWeight="700"
            letterSpacing="2"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            {col.label}
          </text>
        </g>
      ))}

      {/* Subtle outer-margin stamped application folder */}
      <g transform="translate(1255, 690) rotate(6)" opacity="0.22" stroke="#15382c" strokeWidth="1.6">
        <path d="M0 18 C 0 10, 6 4, 14 4 H 54 L 68 18 H 126 C 134 18, 140 24, 140 32 V 104 C 140 112, 134 118, 126 118 H 14 C 6 118, 0 112, 0 104 Z" fill="rgba(255,255,255,0.5)" />
        <rect x="22" y="76" width="60" height="18" rx="9" fill="rgba(243, 201, 91, 0.65)" />
      </g>
    </svg>
  );
}

function InterviewsBackdropSvg() {
  return (
    <svg
      viewBox="0 0 1440 900"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      className="app-backdrop-scene absolute inset-0 h-full w-full"
    >
      {/* Oversized Editorial Calendar Grid Watermark on the Right Half */}
      <g transform="translate(860, 110) rotate(3)" opacity="0.2" stroke="#15382c" strokeWidth="1.3">
        <rect x="0" y="0" width="540" height="480" rx="28" fill="rgba(255,255,255,0.36)" />
        <line x1="0" y1="84" x2="540" y2="84" />
        {/* Vertical calendar column dividers */}
        {[135, 270, 405].map((x) => (
          <line key={x} x1={x} y1="84" x2={x} y2="480" strokeOpacity="0.45" />
        ))}
        {/* Horizontal calendar row dividers */}
        {[184, 284, 384].map((y) => (
          <line key={y} x1="0" y1={y} x2="540" y2={y} strokeOpacity="0.45" />
        ))}
        {/* Highlighted marigold & pine interview time blocks */}
        <rect x="150" y="102" width="106" height="64" rx="12" fill="rgba(243, 201, 91, 0.65)" />
        <rect x="286" y="202" width="106" height="64" rx="12" fill="rgba(21, 56, 44, 0.25)" />
        <rect x="420" y="302" width="104" height="64" rx="12" fill="rgba(243, 201, 91, 0.5)" />
        <text x="26" y="52" fill="#15382c" fontSize="14" fontWeight="700" letterSpacing="2.4" fontFamily="ui-sans-serif, system-ui, sans-serif">
          INTERVIEW SCHEDULE
        </text>
      </g>

      {/* Large Swiss-Style Clock Dial Arc Framing Bottom-Left */}
      <g transform="translate(115, 765)" opacity="0.24" stroke="#15382c">
        <circle cx="0" cy="0" r="230" strokeWidth="1.2" fill="rgba(243, 201, 91, 0.1)" />
        <circle cx="0" cy="0" r="196" strokeWidth="1.5" strokeDasharray="3 18" />
        <circle cx="0" cy="0" r="14" fill="#f3c95b" stroke="#15382c" strokeWidth="2" />
        <line x1="0" y1="0" x2="0" y2="-122" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="0" y1="0" x2="132" y2="-52" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function MaterialsBackdropSvg() {
  return (
    <svg
      viewBox="0 0 1440 900"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      className="app-backdrop-scene absolute inset-0 h-full w-full"
    >
      {/* Left-side Editorial Manuscript Folio Margin & Registration Marks */}
      <g opacity="0.22" stroke="#15382c" strokeWidth="1.2">
        <line x1="88" y1="70" x2="88" y2="850" />
        <line x1="98" y1="70" x2="98" y2="850" strokeDasharray="3 7" />
        {/* Crop registration crosshairs */}
        <path d="M56 150 H 78 M 67 139 V 161" />
        <path d="M56 760 H 78 M 67 749 V 771" />
        <text
          x="52"
          y="460"
          transform="rotate(-90 52 460)"
          fill="#15382c"
          fontSize="11"
          fontWeight="700"
          letterSpacing="3.2"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          DOSSIER · RESUME &amp; SKILLS
        </text>
      </g>

      {/* Right-side Geometric Skills Constellation Polygon Web */}
      <g transform="translate(1070, 145)" opacity="0.25" stroke="#1e3369" strokeWidth="1.4">
        <polygon points="150,30 295,125 250,295 80,315 20,165" fill="rgba(30, 51, 105, 0.05)" />
        <polygon points="150,82 245,148 214,255 104,268 66,172" strokeDasharray="4 6" />
        <line x1="150" y1="30" x2="150" y2="315" strokeOpacity="0.45" />
        <line x1="20" y1="165" x2="295" y2="125" strokeOpacity="0.45" />
        <line x1="250" y1="295" x2="20" y2="165" strokeOpacity="0.45" />

        <circle cx="150" cy="30" r="9" fill="#f3c95b" />
        <circle cx="295" cy="125" r="8" fill="#f3f0e8" strokeWidth="2.2" />
        <circle cx="250" cy="295" r="10" fill="#15382c" fillOpacity="0.45" />
        <circle cx="80" cy="315" r="7" fill="#f3f0e8" strokeWidth="2" />
        <circle cx="20" cy="165" r="8" fill="#1e3369" fillOpacity="0.35" />

        <text x="168" y="34" fill="#1e3369" fontSize="10" fontWeight="700" letterSpacing="1.6" fontFamily="ui-sans-serif, system-ui, sans-serif">
          CORE SKILLS
        </text>
        <text x="266" y="300" fill="#15382c" fontSize="10" fontWeight="700" letterSpacing="1.6" fontFamily="ui-sans-serif, system-ui, sans-serif">
          MATCHED
        </text>
      </g>

      {/* Bottom-right Subtle Layered Resume Blueprint Sheet */}
      <g transform="translate(1195, 625) rotate(-5)" opacity="0.22" stroke="#15382c" strokeWidth="1.5">
        <rect x="16" y="16" width="148" height="192" rx="14" fill="rgba(255,255,255,0.28)" strokeDasharray="4 4" />
        <rect x="0" y="0" width="148" height="192" rx="14" fill="rgba(255,255,255,0.55)" />
        <circle cx="34" cy="36" r="12" />
        <line x1="58" y1="30" x2="120" y2="30" strokeLinecap="round" strokeWidth="2.2" />
        <line x1="58" y1="44" x2="98" y2="44" strokeLinecap="round" strokeOpacity="0.6" />
        <line x1="22" y1="74" x2="126" y2="74" strokeLinecap="round" />
        <line x1="22" y1="92" x2="110" y2="92" strokeLinecap="round" />
        <rect x="22" y="116" width="48" height="18" rx="9" fill="rgba(243, 201, 91, 0.7)" />
        <rect x="78" y="116" width="48" height="18" rx="9" />
      </g>
    </svg>
  );
}

/**
 * Full-viewport bespoke CareerTrack backdrop that shifts atmosphere and
 * fine-line career artwork per route (landing, dashboard, jobs, applications,
 * interviews, and resumes/skills).
 */
export function EditorialBackdrop({ variant = "landing" }: { variant?: BackdropVariant }) {
  const pools = AMBIENT_POOLS[variant];
  const poolsRef = useRef<HTMLDivElement>(null);
  const svgLayerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let rafId = 0;
    const applyParallax = () => {
      rafId = 0;
      const y = Math.min(window.scrollY, 1800);
      if (poolsRef.current) {
        poolsRef.current.style.transform = `translate3d(0, ${-y * 0.08}px, 0)`;
      }
      if (svgLayerRef.current) {
        svgLayerRef.current.style.transform = `translate3d(0, ${-y * 0.045}px, 0)`;
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyParallax);
      }
    };

    applyParallax();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [variant]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-700 ease-out"
      style={{ backgroundColor: pools.tint }}
    >
      {/* Route-aware editorial daylight pools with gentle scroll parallax */}
      <div ref={poolsRef} className="absolute -inset-y-24 inset-x-0 will-change-transform">
        <div
          className={`absolute rounded-full blur-3xl transition-all duration-700 ease-out ${pools.a.pos}`}
          style={{ background: `radial-gradient(circle, ${pools.a.color} 0%, transparent 70%)` }}
        />
        <div
          className={`absolute rounded-full blur-3xl transition-all duration-700 ease-out ${pools.b.pos}`}
          style={{ background: `radial-gradient(circle, ${pools.b.color} 0%, transparent 70%)` }}
        />
        <div
          className={`absolute rounded-full blur-3xl transition-all duration-700 ease-out ${pools.c.pos}`}
          style={{ background: `radial-gradient(circle, ${pools.c.color} 0%, transparent 70%)` }}
        />
      </div>

      {/* Route-specific career-tracking editorial SVG scene with subtle scroll depth */}
      <div ref={svgLayerRef} className="absolute -inset-y-12 inset-x-0 will-change-transform">
        <div key={variant} className="absolute inset-0">
          {variant === "landing" && <LandingBackdropSvg />}
          {variant === "dashboard" && <DashboardBackdropSvg />}
          {variant === "jobs" && <JobsBackdropSvg />}
          {variant === "applications" && <ApplicationsBackdropSvg />}
          {variant === "interviews" && <InterviewsBackdropSvg />}
          {variant === "materials" && <MaterialsBackdropSvg />}
        </div>
      </div>
    </div>
  );
}
