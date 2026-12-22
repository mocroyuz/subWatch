import { useState } from "react";

// Logos are served by the site itself, so no visitor address is sent to a third party.
// Source: Simple Icons (CC0). Services without an icon there show their initials.
const LOGO_SOURCES: Record<string, string[]> = {
  "Netflix": ["/logos/netflix.svg"],
  "Spotify": ["/logos/spotify.svg"],
  "Deezer": ["/logos/deezer.svg"],
  "YouTube Premium": ["/logos/youtube.svg"],
  "iCloud+": ["/logos/icloud.svg"],
  "Claude Pro": ["/logos/anthropic.svg"],
  "PlayStation Plus": ["/logos/playstation.svg"],
  "Dropbox": ["/logos/dropbox.svg"],
  "Notion": ["/logos/notion.svg"],
  "Audible": ["/logos/audible.svg"],
  "Crunchyroll": ["/logos/crunchyroll.svg"],
  "Gemini Advanced": ["/logos/googlegemini.svg"],
};

const FALLBACK_MARKS: Record<string, string> = {
  Netflix: "N", Spotify: "S", Deezer: "D", "YouTube Premium": "▶",
  "Disney+": "D+", "Amazon Prime": "a", "iCloud+": "☁", "ChatGPT Plus": "✳",
  "Claude Pro": "C", "Adobe Creative Cloud": "A", "Xbox Game Pass": "X",
  "PlayStation Plus": "PS", Dropbox: "D", Notion: "N", Audible: "a",
  "Fitness Park": "FP", "Basic-Fit": "B", Keepcool: "K",
  Crunchyroll: "CR", "Google One": "G1", "Canva Pro": "C", "Gemini Advanced": "G", Storytel: "S", Obsidian: "O",
};

export function SubscriptionLogo({ name, className = "" }: { name: string; className?: string }) {
  const [sourceIndex, setSourceIndex] = useState(0);
  const sources = LOGO_SOURCES[name] ?? [];
  const source = sources[sourceIndex];
  return (
    <span className={`relative grid h-11 w-11 flex-none place-items-center overflow-hidden rounded-[13px] bg-white ring-1 ring-black/[.06] ${className}`}>
      <span className="absolute inset-0 grid place-items-center text-[12px] font-black tracking-tight text-[#252525]" aria-hidden="true">
        {FALLBACK_MARKS[name] ?? name.slice(0, 2).toUpperCase()}
      </span>
      {source && (
        <img
          key={source}
          src={source}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          fetchPriority="low"
          width={44}
          height={44}
          onError={() => setSourceIndex((index) => index + 1)}
          className="relative z-10 h-[68%] w-[68%] object-contain"
        />
      )}
    </span>
  );
}
