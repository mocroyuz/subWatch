import { useState } from "react";

const LOGO_SOURCES: Record<string, string[]> = {
  Netflix: ["https://cdn.simpleicons.org/netflix/E50914"],
  Spotify: ["https://cdn.simpleicons.org/spotify/1DB954"],
  Deezer: ["https://cdn.simpleicons.org/deezer/FEAA2D"],
  "YouTube Premium": ["https://cdn.simpleicons.org/youtube/FF0033"],
  "Disney+": ["https://cdn.simpleicons.org/disneyplus/113CCF"],
  "Amazon Prime": ["https://cdn.simpleicons.org/amazonprime/00A8E1", "https://cdn.simpleicons.org/amazon/111111"],
  "iCloud+": ["https://cdn.simpleicons.org/icloud/3693F3"],
  "ChatGPT Plus": ["https://cdn.simpleicons.org/openai/111111", "https://www.google.com/s2/favicons?domain=openai.com&sz=128"],
  "Claude Pro": ["https://cdn.simpleicons.org/anthropic/D97757"],
  "Adobe Creative Cloud": ["https://cdn.simpleicons.org/adobecreativecloud/DA1F26", "https://cdn.simpleicons.org/adobe/DA1F26"],
  "Xbox Game Pass": ["https://cdn.simpleicons.org/xbox/107C10"],
  "PlayStation Plus": ["https://cdn.simpleicons.org/playstation/003791"],
  Dropbox: ["https://cdn.simpleicons.org/dropbox/0061FF"],
  Notion: ["https://cdn.simpleicons.org/notion/111111"],
  Audible: ["https://cdn.simpleicons.org/audible/F8991C"],
  "Fitness Park": ["https://www.google.com/s2/favicons?domain=fitnesspark.fr&sz=128"],
  "Basic-Fit": ["https://www.google.com/s2/favicons?domain=basic-fit.com&sz=128"],
  Keepcool: ["https://www.google.com/s2/favicons?domain=keepcool.fr&sz=128"],
  "Crunchyroll": ["https://cdn.simpleicons.org/crunchyroll/F47521", "https://www.google.com/s2/favicons?domain=crunchyroll.com&sz=128"],
  "Google One": ["https://cdn.simpleicons.org/googleone/4285F4", "https://www.google.com/s2/favicons?domain=one.google.com&sz=128"],
  "Canva Pro": ["https://cdn.simpleicons.org/canva/00C4CC", "https://www.google.com/s2/favicons?domain=canva.com&sz=128"],
  "Gemini Advanced": ["https://cdn.simpleicons.org/googlegemini/8E75B2", "https://www.google.com/s2/favicons?domain=gemini.google.com&sz=128"],
  "Storytel": ["https://www.google.com/s2/favicons?domain=storytel.com&sz=128"],
  "Obsidian": ["https://cdn.simpleicons.org/obsidianmd/7C3AED", "https://www.google.com/s2/favicons?domain=obsidian.md&sz=128"],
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
