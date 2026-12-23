import { useState } from "react";

// Official brand assets. Plan labels (Pro/Plus) resolve to the same original brand mark.
const LOGO_SOURCES: Record<string, string[]> = {
  netflix: ["/logos/netflix.svg"],
  spotify: ["/logos/spotify.svg"],
  deezer: ["/logos/deezer.svg"],
  youtubepremium: ["/logos/youtube.svg"],
  disney: ["https://upload.wikimedia.org/wikipedia/commons/3/3e/Disney%2B_logo.svg"],
  amazonprime: [
    "https://assets.aboutamazon.com/4b/7f/4a4a80724a5e9a6b4a1931e8bf99/prime-logo-rgb-prime-blue-master.png",
    "https://upload.wikimedia.org/wikipedia/commons/e/e3/Amazon_Prime_Logo.svg",
  ],
  icloud: ["/logos/icloud.svg"],
  googleone: [
    "https://ssl.gstatic.com/subscriptions/management/home/logo_one_48dp_1147f17d6d2f67ab3a9ce3c55600631b.svg",
    "https://cdn.jsdelivr.net/npm/simple-icons@v16/icons/googleone.svg",
  ],
  dropbox: ["/logos/dropbox.svg"],
  chatgpt: [
    "https://images.ctfassets.net/j22is2dtoxu1/intercom-img-fe08dc02edf9f564800bb7e2/32ef3f99095ebacc759568f0398d26cb/openai-logo_2B-282-29.png?fm=webp&q=80&w=960",
    "https://cdn.jsdelivr.net/npm/simple-icons@v16/icons/chatgpt.svg",
  ],
  claude: ["/logos/anthropic.svg"],
  geminiadvanced: ["/logos/googlegemini.svg"],
  adobecreativecloud: [
    "https://upload.wikimedia.org/wikipedia/commons/1/18/Adobe_Creative_Cloud_mark.svg",
    "https://cdn.jsdelivr.net/npm/simple-icons@v16/icons/adobecreativecloud.svg",
  ],
  canva: [
    "https://static.canva.com/domain-assets/canva/static/images/android-192x192-2.png",
    "https://static.canva.com/domain-assets/canva/static/images/favicon-1.ico",
    "https://cdn.simpleicons.org/canva/00C4CC",
  ],
  xboxgamepass: [
    "https://upload.wikimedia.org/wikipedia/commons/3/31/Xbox_Game_Pass_new_logo_-_colored_version.svg",
    "https://cdn.jsdelivr.net/npm/simple-icons@v16/icons/xbox.svg",
  ],
  playstation: ["/logos/playstation.svg"],
  notion: ["/logos/notion.svg"],
  obsidian: ["https://cdn.jsdelivr.net/npm/simple-icons@v16/icons/obsidian.svg"],
  audible: ["/logos/audible.svg"],
  storytel: ["https://s3-eu-west-1.amazonaws.com/cwsassets/sto-5bebd82ea1e8e/2022/12/13/63989ab76c6b0.png"],
  fitnesspark: ["https://upload.wikimedia.org/wikipedia/commons/e/e4/Logo_Fitness_Park.svg"],
  basicfit: ["https://images.ctfassets.net/n2vcrsstbkc9/5N6jpBXxO3wAI944LKn6Yb/124236def0e45aa538d2f8ce107a2a6e/BF_Toolkit_Logo-Orange.png?w=600&fit=pad&fm=png"],
  keepcool: ["https://cdn.prod.website-files.com/6a0452e9ac44e77c78355af8/6a0ccca7a40338bd13b40872_timer%202.svg"],
  crunchyroll: ["/logos/crunchyroll.svg"],
};

function normalizeLogoName(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .replace(/(?:pro|plus)$/, "");
}

export function SubscriptionLogo({ name, className = "" }: { name: string; className?: string }) {
  // Resolve by brand rather than plan name: ChatGPT+, ChatGPT Plus and ChatGPT Pro share one logo.
  const [imageState, setImageState] = useState({ name, sourceIndex: 0 });
  const sourceIndex = imageState.name === name ? imageState.sourceIndex : 0;
  const logoKey = normalizeLogoName(name);
  const sources = LOGO_SOURCES[logoKey] ?? [];
  const source = sources[sourceIndex];

  const imageClass =
    logoKey === "fitnesspark"
      ? "relative z-10 h-[22%] w-[92%] object-contain"
      : logoKey === "basicfit"
        ? "relative z-10 h-[72%] w-[92%] object-contain"
        : logoKey === "amazonprime" || logoKey === "disney"
          ? "relative z-10 h-[58%] w-[92%] object-contain"
          : logoKey === "xboxgamepass"
            ? "relative z-10 h-[86%] w-[86%] object-contain"
            : logoKey === "adobecreativecloud"
              ? "relative z-10 h-[74%] w-[74%] object-contain"
              : logoKey === "canva"
                ? "relative z-10 h-full w-full object-cover"
                : "relative z-10 h-[68%] w-[68%] object-contain";

  const tileClass = logoKey === "fitnesspark" ? "bg-[#3D4147]" : logoKey === "canva" ? "bg-transparent"
    // Black or navy marks: the tile stays white in the dark theme, or they would vanish.
    : source && (["notion", "chatgpt", "obsidian", "playstation"].includes(logoKey) || source.includes("simple-icons")) ? "bg-[#ffffff]"
      : "bg-white";

  return (
    <span
      role="img"
      aria-label={`Logo ${name}`}
      className={`relative grid h-11 w-11 flex-none place-items-center overflow-hidden rounded-[13px] ring-1 ring-black/[.06] ${tileClass} ${className}`}
    >
      {/* No known logo, or none that loads: the first letter. */}
      {!source && <span aria-hidden="true" className="text-[15px] font-semibold text-[#171717]">{name.trim().charAt(0).toUpperCase()}</span>}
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
