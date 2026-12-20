import { useState } from "react";

const LOGO_SLUGS: Record<string, string> = {
  Netflix: "netflix",
  Spotify: "spotify",
  Deezer: "deezer",
  "YouTube Premium": "youtube",
  "Disney+": "disneyplus",
  "Amazon Prime": "amazonprime",
  "iCloud+": "icloud",
  "ChatGPT Plus": "openai",
  "Claude Pro": "anthropic",
  "Adobe Creative Cloud": "adobe",
  "Xbox Game Pass": "xbox",
  "PlayStation Plus": "playstation",
  Dropbox: "dropbox",
  Notion: "notion",
  Audible: "audible",
  "Fitness Park": "fitnesspark",
  "Basic-Fit": "basicfit",
};

const FALLBACK_MARKS: Record<string, string> = {
  Netflix: "N", Spotify: "S", Deezer: "D", "YouTube Premium": "▶",
  "Disney+": "D+", "Amazon Prime": "a", "iCloud+": "☁", "ChatGPT Plus": "✳",
  "Claude Pro": "C", "Adobe Creative Cloud": "A", "Xbox Game Pass": "X",
  "PlayStation Plus": "PS", Dropbox: "D", Notion: "N", Audible: "a",
  "Fitness Park": "FP", "Basic-Fit": "B", Keepcool: "K",
};

export function SubscriptionLogo({ name, className = "" }: { name: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const slug = LOGO_SLUGS[name];
  return (
    <span className={`grid h-11 w-11 flex-none place-items-center overflow-hidden rounded-[13px] bg-white ring-1 ring-black/[.06] ${className}`}>
      {slug && !failed ? (
        <img
          src={`https://cdn.simpleicons.org/${slug}`}
          alt=""
          aria-hidden="true"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-[25px] w-[25px] object-contain"
        />
      ) : (
        <span className="text-[13px] font-black tracking-tight text-[#252525]">{FALLBACK_MARKS[name] ?? name.slice(0, 2).toUpperCase()}</span>
      )}
    </span>
  );
}
