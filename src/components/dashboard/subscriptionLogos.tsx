import { useState } from "react";

// Official Simple Icons brand marks and brand-published media assets; no hand-drawn substitutes.
const LOGO_SOURCES: Record<string, string[]> = {
  Netflix: ["/logos/netflix.svg"],
  Spotify: ["/logos/spotify.svg"],
  Deezer: ["/logos/deezer.svg"],
  "YouTube Premium": ["/logos/youtube.svg"],
  "Disney+": ["https://cdn.simpleicons.org/disneyplus/113CCF"],
  "Amazon Prime": ["https://cdn.simpleicons.org/amazonprime/00A8E1"],
  "iCloud+": ["/logos/icloud.svg"],
  "Google One": ["https://cdn.simpleicons.org/googleone/4285F4"],
  Dropbox: ["/logos/dropbox.svg"],
  "ChatGPT Plus": ["https://cdn.simpleicons.org/chatgpt/74AA9C"],
  "Claude Pro": ["/logos/anthropic.svg"],
  "Gemini Advanced": ["/logos/googlegemini.svg"],
  "Adobe Creative Cloud": ["https://cdn.simpleicons.org/adobecreativecloud/EB1000"],
  "Canva Pro": ["https://cdn.simpleicons.org/canva/00C4CC"],
  "Xbox Game Pass": ["https://cdn.simpleicons.org/xbox/107C10"],
  "PlayStation Plus": ["/logos/playstation.svg"],
  Notion: ["/logos/notion.svg"],
  Obsidian: ["https://cdn.simpleicons.org/obsidian/7C3AED"],
  Audible: ["/logos/audible.svg"],
  Storytel: ["https://s3-eu-west-1.amazonaws.com/cwsassets/sto-5bebd82ea1e8e/2022/12/13/63989ab76c6b0.png"],
  "Fitness Park": ["https://upload.wikimedia.org/wikipedia/commons/e/e4/Logo_Fitness_Park.svg"],
  "Basic-Fit": ["https://images.ctfassets.net/n2vcrsstbkc9/5N6jpBXxO3wAI944LKn6Yb/124236def0e45aa538d2f8ce107a2a6e/BF_Toolkit_Logo-Orange.png?w=600&fit=pad&fm=png"],
  Keepcool: ["https://cdn.prod.website-files.com/6a0452e9ac44e77c78355af8/6a0ccca7a40338bd13b40872_timer%202.svg"],
  Crunchyroll: ["/logos/crunchyroll.svg"],
};

export function SubscriptionLogo({ name, className = "" }: { name: string; className?: string }) {
  // Key the loading state by service name so changing services never reuses another logo's error state.
  const [imageState, setImageState] = useState({ name, sourceIndex: 0 });
  const sourceIndex = imageState.name === name ? imageState.sourceIndex : 0;
  const sources = LOGO_SOURCES[name] ?? [];
  const source = sources[sourceIndex];
  const imageClass = name === "Fitness Park"
    ? "relative z-10 h-[22%] w-[92%] object-contain"
    : name === "Basic-Fit"
      ? "relative z-10 h-[72%] w-[92%] object-contain"
      : "relative z-10 h-[68%] w-[68%] object-contain";
  const tileClass = name === "Fitness Park" ? "bg-[#3D4147]" : "bg-white";

  return (
    <span
      role="img"
      aria-label={`Logo ${name}`}
      className={`relative grid h-11 w-11 flex-none place-items-center overflow-hidden rounded-[13px] ring-1 ring-black/[.06] ${tileClass} ${className}`}
    >
      {source && (
        <img
          key={`${name}:${source}`}
          src={source}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          fetchPriority="low"
          referrerPolicy="no-referrer"
          width={44}
          height={44}
          onError={() => setImageState({ name, sourceIndex: sourceIndex + 1 })}
          className={imageClass}
        />
      )}
    </span>
  );
}
