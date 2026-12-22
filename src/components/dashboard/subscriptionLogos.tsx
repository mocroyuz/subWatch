import { useState } from "react";

// Logos are served by the site itself, so no visitor address is sent to a third party.
// Source: Simple Icons (CC0). Services without an icon there show their initials.
const LOGO_SOURCES: Record<string, string[]> = {
  Netflix: ["/logos/netflix.svg"],
  Spotify: ["/logos/spotify.svg"],
  Deezer: ["/logos/deezer.svg"],
  "YouTube Premium": ["/logos/youtube.svg"],
  "Disney+": ["/logos/disneyplus.svg"],
  "Amazon Prime": ["/logos/amazonprime.svg"],
  "iCloud+": ["/logos/icloud.svg"],
  "Google One": ["/logos/googleone.svg"],
  Dropbox: ["/logos/dropbox.svg"],
  "ChatGPT Plus": ["/logos/chatgpt.svg"],
  "Claude Pro": ["/logos/anthropic.svg"],
  "Gemini Advanced": ["/logos/googlegemini.svg"],
  "Adobe Creative Cloud": ["/logos/adobecreativecloud.svg"],
  "Canva Pro": ["/logos/canva.svg"],
  "Xbox Game Pass": ["/logos/xbox.svg"],
  "PlayStation Plus": ["/logos/playstation.svg"],
  Notion: ["/logos/notion.svg"],
  Obsidian: ["/logos/obsidian.svg"],
  Audible: ["/logos/audible.svg"],
  Storytel: ["/logos/storytel.svg"],
  "Fitness Park": ["/logos/fitnesspark.svg"],
  "Basic-Fit": ["/logos/basicfit.svg"],
  Keepcool: ["/logos/keepcool.svg"],
  Crunchyroll: ["/logos/crunchyroll.svg"],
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
  // Keep the fallback visible only when no local logo exists or every source failed.
  // Key the retry state by service name so changing a service never reuses another logo's error state.
  const [imageState, setImageState] = useState({ name, sourceIndex: 0 });
  const sourceIndex = imageState.name === name ? imageState.sourceIndex : 0;
  const sources = LOGO_SOURCES[name] ?? [];
  const source = sources[sourceIndex];
  const fallback = FALLBACK_MARKS[name] ?? name.slice(0, 2).toUpperCase();

  return (
    <span
      role="img"
      aria-label={`Logo ${name}`}
      className={`relative grid h-11 w-11 flex-none place-items-center overflow-hidden rounded-[13px] bg-white ring-1 ring-black/[.06] ${className}`}
    >
      {!source && (
        <span className="absolute inset-0 grid place-items-center text-[12px] font-black tracking-tight text-[#252525]" aria-hidden="true">
          {fallback}
        </span>
      )}
      {source && (
        <img
          key={`${name}:${source}`}
          src={source}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          fetchPriority="low"
          width={44}
          height={44}
          onError={() => setImageState({ name, sourceIndex: sourceIndex + 1 })}
          className="relative z-10 h-[68%] w-[68%] object-contain"
        />
      )}
    </span>
  );
}
