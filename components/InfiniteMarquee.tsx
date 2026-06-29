"use client";

import { Link } from "@/i18n/routing";

interface FormatItem {
  label: string;
  icon: string;
  color: string;
  glow: string;
  href: string;
}

const formats: FormatItem[] = [
  { label: "PDF",        icon: "📄", color: "#D32F2F", glow: "rgba(211, 47, 47, 0.12)",   href: "/merge-pdf" },
  { label: "Word",       icon: "📝", color: "#1976D2", glow: "rgba(25, 118, 210, 0.12)",  href: "/word-to-pdf" },
  { label: "Excel",      icon: "📊", color: "#388E3C", glow: "rgba(56, 142, 60, 0.12)",   href: "/excel-to-pdf" },
  { label: "PowerPoint", icon: "📊", color: "#D84315", glow: "rgba(216, 67, 21, 0.12)",   href: "/powerpoint-to-pdf" },
  { label: "JPG",        icon: "🖼️", color: "#FBC02D", glow: "rgba(251, 192, 45, 0.12)",  href: "/jpg-to-pdf" },
  { label: "PNG",        icon: "🖼️", color: "#7B1FA2", glow: "rgba(123, 31, 162, 0.12)",  href: "/convert-image" },
  { label: "HTML",       icon: "🌐", color: "#E64A19", glow: "rgba(230, 74, 25, 0.12)",   href: "/html-to-pdf" },
  { label: "DOCX",       icon: "📄", color: "#1976D2", glow: "rgba(25, 118, 210, 0.12)",  href: "/word-to-pdf" },
  { label: "XLSX",       icon: "📊", color: "#388E3C", glow: "rgba(56, 142, 60, 0.12)",   href: "/excel-to-pdf" },
  { label: "PPTX",       icon: "🎯", color: "#D84315", glow: "rgba(216, 67, 21, 0.12)",   href: "/powerpoint-to-pdf" },
  { label: "WEBP",       icon: "🖼️", color: "#00796B", glow: "rgba(0, 121, 107, 0.12)",  href: "/convert-image" },
  { label: "GIF",        icon: "🎞️", color: "#512DA8", glow: "rgba(81, 45, 168, 0.12)",  href: "/convert-image" },
  { label: "TXT",        icon: "📝", color: "#455A64", glow: "rgba(69, 90, 100, 0.12)",   href: "/word-to-pdf" },
  { label: "SVG",        icon: "✏️", color: "#F57C00", glow: "rgba(245, 124, 0, 0.12)",  href: "/convert-image" },
  { label: "ZIP",        icon: "🗜️", color: "#5D4037", glow: "rgba(93, 64, 55, 0.12)",   href: "/coming-soon" },
  { label: "MP4",        icon: "🎬", color: "#C2185B", glow: "rgba(194, 24, 91, 0.12)",   href: "/coming-soon" },
];

const allItems = [...formats, ...formats, ...formats];

export default function InfiniteMarquee() {
  return (
    <section
      aria-label="Supported file formats"
      className="w-full py-12 md:py-16 overflow-hidden relative flex flex-col items-center"
      style={{
        background: "linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(247,246,242,0.8) 50%, rgba(255,255,255,0) 100%)",
      }}
    >
      {/* Soft gradient masks for the edges to make it fade organically */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-24 md:w-48 z-10"
        style={{ background: "linear-gradient(to right, #fdfdfc 0%, rgba(253,253,252,0) 100%)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-24 md:w-48 z-10"
        style={{ background: "linear-gradient(to left, #fdfdfc 0%, rgba(253,253,252,0) 100%)" }}
      />

      {/* Elegant, subtle typography */}
      <p className="text-center text-[10px] md:text-xs font-medium tracking-[0.2em] text-slate-400 uppercase mb-8 md:mb-10 px-4">
        Supports all industry-standard formats
      </p>

      {/* Scrolling track */}
      <div className="marquee-track flex gap-5 md:gap-7 w-max px-4">
        {allItems.map((item, i) => (
          <Link
            key={`${item.label}-${i}`}
            href={item.href}
            aria-label={`Use ${item.label} tool`}
            className="marquee-item group flex items-center gap-3 px-5 py-3 md:px-6 md:py-3.5 rounded-full bg-white transition-all select-none flex-shrink-0 no-underline"
            style={
              {
                boxShadow: "0 2px 10px rgba(0,0,0,0.02), inset 0 0 0 1px rgba(0,0,0,0.03)",
                "--glow": item.glow,
              } as React.CSSProperties
            }
          >
            <span className="text-xl md:text-2xl leading-none filter drop-shadow-sm transition-transform duration-500 ease-out group-hover:scale-110 group-hover:-rotate-6" role="img" aria-label={item.label}>
              {item.icon}
            </span>
            <span
              className="text-xs md:text-sm font-bold tracking-wide transition-colors duration-500 ease-out text-slate-500 group-hover:text-slate-900"
            >
              {item.label}
            </span>
          </Link>
        ))}
      </div>

      <style>{`
        .marquee-track {
          animation: marquee-scroll 55s linear infinite;
          will-change: transform;
        }
        .marquee-track:hover {
          animation-play-state: paused;
        }
        @keyframes marquee-scroll {
          0%   { transform: translateX(0); }
          100% { transform: translateX(calc(-100% / 3)); }
        }

        .marquee-item {
          /* Smooth, hand-crafted fluid transition */
          transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.6s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .marquee-item:hover {
          transform: translateY(-4px) scale(1.02);
          /* Realistic shadow stack: a soft tinted glow + a grounded drop shadow + an inner reflection */
          box-shadow: 0 12px 30px var(--glow), 0 4px 10px rgba(0,0,0,0.03), inset 0 1px 0 0 rgba(255,255,255,1);
          z-index: 20;
        }
      `}</style>
    </section>
  );
}
