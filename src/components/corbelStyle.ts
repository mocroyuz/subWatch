/** Dashboard design tokens and classes, shared by every page that has to look like the dashboard. */
export const STYLE = `
.cb{
  --cb-bg:#ebebeb;--cb-mesh-a:#bcd9f2;--cb-mesh-b:#f5d247;--cb-mesh-c:#f6cfc7;
  --cb-glass:rgba(255,255,255,.5);--cb-glass-2:rgba(255,255,255,.66);--cb-glass-3:rgba(255,255,255,.86);--cb-rim:rgba(255,255,255,.82);
  --cb-float:#fbfcfd;--cb-surface:#fbfcfd;--cb-surface-2:rgba(255,255,255,.55);
  --cb-well:rgba(20,32,42,.06);--cb-line:rgba(20,32,42,.09);--cb-line-2:rgba(20,32,42,.16);
  --cb-shadow:0 1px 0 rgba(255,255,255,.7) inset,0 24px 48px -30px rgba(28,60,82,.3);
  --cb-shadow-lift:0 1px 2px rgba(20,32,42,.05),0 14px 30px -16px rgba(28,60,82,.3);
  --cb-shadow-pop:0 24px 60px -18px rgba(20,40,56,.34),0 2px 6px rgba(20,40,56,.08);
  --cb-text:#14202a;--cb-muted:#4c5a65;--cb-faint:#5f6d78;
  --cb-primary:#2a6f9a;--cb-primary-2:#8ec3ea;--cb-primary-ink:#1d5578;--cb-primary-soft:#d6e8f5;
  --cb-pill:#14202a;--cb-on-pill:#f5f5f5;--cb-dock:#14202a;--cb-on-dock:#f5f5f5;
  --cb-sky:#a9d2f1;--cb-mint:#f5d247;--cb-coral:#f6b4a3;--cb-lemon:#f1e08f;
  --cb-ocean:#1f4d6a;--cb-oc-1:#a9d2f1;--cb-oc-2:#f5d247;--cb-oc-3:#f1e08f;--cb-sat:1;
  --cb-c1:#2a6f9a;--cb-c2:#8ec3ea;--cb-c3:#d9b200;--cb-c4:#df7659;--cb-c5:#cf9426;
  --cb-hatch:rgba(42,111,154,.22);--cb-hatch-bg:rgba(42,111,154,.05);
  --cb-heat-0:#e3ebef;--cb-heat-1:#cbe1f0;--cb-heat-2:#98c5e5;--cb-heat-3:#5a9bc8;--cb-heat-4:#2a6f9a;
  --cb-up:#4a4a4a;--cb-up-soft:#fbf1c8;--cb-down:#b1412a;--cb-down-soft:#f8e1da;
  --cb-warn:#85580a;--cb-warn-soft:#f5ead2;--cb-sea:#4a4a4a;--cb-sea-soft:#faf0c7;
  --background:var(--cb-bg);--foreground:var(--cb-text);--muted-foreground:var(--cb-muted);--border:var(--cb-line);--card:var(--cb-float);
  color-scheme:light;color:var(--cb-text);background:var(--cb-bg);
  font-family:'Urbanist','Avenir Next','Avenir','Segoe UI Variable Display','Segoe UI','Helvetica Neue',ui-sans-serif,system-ui,-apple-system,sans-serif;
  font-size:14px;font-weight:500;line-height:1.45;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;
}
.cb[data-theme="dark"]{
  --cb-bg:#0c1216;--cb-mesh-a:rgba(70,140,200,.32);--cb-mesh-b:rgba(247,209,30,.24);--cb-mesh-c:rgba(230,120,95,.15);
  --cb-glass:rgba(255,255,255,.05);--cb-glass-2:rgba(255,255,255,.085);--cb-glass-3:#1d272e;--cb-rim:rgba(255,255,255,.075);
  --cb-float:#1a242b;--cb-surface:#172129;--cb-surface-2:rgba(255,255,255,.06);
  --cb-well:rgba(255,255,255,.065);--cb-line:rgba(255,255,255,.085);--cb-line-2:rgba(255,255,255,.16);
  --cb-shadow:0 1px 0 rgba(255,255,255,.05) inset,0 24px 48px -30px rgba(0,0,0,.7);
  --cb-shadow-lift:0 1px 2px rgba(0,0,0,.3),0 14px 32px -16px rgba(0,0,0,.75);
  --cb-shadow-pop:0 24px 60px -18px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.08);
  --cb-text:#ececec;--cb-muted:#a7b3bb;--cb-faint:#8d9aa3;
  --cb-primary:#79b6e3;--cb-primary-2:#a9d2f1;--cb-primary-ink:#a9d2f1;--cb-primary-soft:rgba(121,182,227,.15);
  --cb-pill:#ececec;--cb-on-pill:#0f171c;--cb-dock:rgba(255,255,255,.08);--cb-on-dock:#ececec;--cb-ocean:#24597a;
  --cb-c1:#79b6e3;--cb-c2:#b8daf3;--cb-c3:#f4ce35;--cb-c4:#f09a82;--cb-c5:#e7b552;
  --cb-hatch:rgba(140,195,235,.26);--cb-hatch-bg:rgba(140,195,235,.06);
  --cb-heat-0:#172128;--cb-heat-1:#1d3a50;--cb-heat-2:#27597b;--cb-heat-3:#3e83b4;--cb-heat-4:#8ec3ea;
  --cb-up:#f5d247;--cb-up-soft:rgba(247,209,30,.13);--cb-down:#f2937c;--cb-down-soft:rgba(242,147,124,.13);
  --cb-warn:#e8bd62;--cb-warn-soft:rgba(232,189,98,.13);--cb-sea:#f5d247;--cb-sea-soft:rgba(247,209,30,.13);
  color-scheme:dark;
}
.cb[data-palette="mono"]{
  --cb-bg:#efefed;--cb-mesh-a:#e1e1de;--cb-mesh-b:#f9f9f7;--cb-mesh-c:#e6e6e3;
  --cb-glass:rgba(255,255,255,.64);--cb-glass-2:rgba(255,255,255,.78);--cb-glass-3:rgba(255,255,255,.94);--cb-rim:rgba(255,255,255,.92);
  --cb-float:#fcfcfb;--cb-surface:#fcfcfb;
  --cb-well:rgba(17,17,17,.06);--cb-line:rgba(17,17,17,.09);--cb-line-2:rgba(17,17,17,.17);
  --cb-shadow:0 1px 0 rgba(255,255,255,.8) inset,0 22px 44px -30px rgba(0,0,0,.22);
  --cb-text:#121212;--cb-muted:#4f4f4c;--cb-faint:#636360;
  --cb-primary:#121212;--cb-primary-2:#a3a39e;--cb-primary-ink:#121212;--cb-primary-soft:#e4e4e1;
  --cb-pill:#121212;--cb-on-pill:#f6f6f4;--cb-dock:#121212;--cb-on-dock:#f6f6f4;
  --cb-sky:#121212;--cb-mint:#ffffff;--cb-lemon:#e2e2de;--cb-coral:#d2d2cd;
  --cb-ocean:#121212;--cb-oc-1:#ffffff;--cb-oc-2:#8e8e89;--cb-oc-3:#cfcfca;
  --cb-c1:#121212;--cb-c2:#b4b4af;--cb-c3:#6a6a66;--cb-c4:#8e8e89;--cb-c5:#c8c8c3;
  --cb-hatch:rgba(0,0,0,.16);--cb-hatch-bg:rgba(0,0,0,.035);
  --cb-heat-0:#e8e8e5;--cb-heat-1:#d0d0cc;--cb-heat-2:#a6a6a1;--cb-heat-3:#696965;--cb-heat-4:#121212;
  --cb-sea:#3f3f3c;--cb-sea-soft:#e4e4e1;--cb-sat:0;
  --cb-up:#7a5d00;--cb-up-soft:#fdefad;--cb-accent:#f7d11e;--cb-accent-soft:rgba(247,209,30,.28);
}
.cb[data-palette="mono"][data-theme="dark"]{
  --cb-bg:#000000;--cb-mesh-a:rgba(255,255,255,.018);--cb-mesh-b:rgba(255,255,255,.012);--cb-mesh-c:rgba(255,255,255,.01);
  --cb-glass:rgba(255,255,255,.018);--cb-glass-2:rgba(255,255,255,.03);--cb-glass-3:#101010;--cb-rim:rgba(255,255,255,.045);
  --cb-float:#080808;--cb-surface:#050505;
  --cb-well:rgba(255,255,255,.065);--cb-line:rgba(255,255,255,.085);--cb-line-2:rgba(255,255,255,.16);
  --cb-shadow:0 1px 0 rgba(255,255,255,.05) inset,0 24px 48px -30px rgba(0,0,0,.8);
  --cb-text:#ededeb;--cb-muted:#a9a9a5;--cb-faint:#8e8e8a;
  --cb-primary:#ededeb;--cb-primary-2:#6c6c68;--cb-primary-ink:#ffffff;--cb-primary-soft:rgba(255,255,255,.1);
  --cb-pill:#ededeb;--cb-on-pill:#111111;--cb-dock:rgba(255,255,255,.08);--cb-on-dock:#ededeb;
  --cb-sky:#f0f0ee;--cb-mint:#d6d6d2;--cb-lemon:#c2c2bd;--cb-coral:#ababa6;--cb-ocean:#222222;
  --cb-c1:#ededeb;--cb-c2:#6c6c68;--cb-c3:#a9a9a5;--cb-c4:#8e8e8a;--cb-c5:#c4c4bf;
  --cb-hatch:rgba(255,255,255,.2);--cb-hatch-bg:rgba(255,255,255,.04);
  --cb-heat-0:#1a1a1a;--cb-heat-1:#2e2e2e;--cb-heat-2:#4c4c4a;--cb-heat-3:#8a8a86;--cb-heat-4:#ededeb;
  --cb-sea:#c4c4bf;--cb-sea-soft:rgba(255,255,255,.1);
  --cb-up:#f7d11e;--cb-up-soft:rgba(247,209,30,.16);--cb-accent:#f7d11e;--cb-accent-soft:rgba(247,209,30,.18);
}
/* A layered graphite theme with a restrained botanical accent. */
.cb[data-theme="dark"]{
  --cb-bg:#111111;
  --cb-mesh-a:rgba(247,209,30,.075);--cb-mesh-b:rgba(117,159,181,.055);--cb-mesh-c:rgba(214,157,126,.025);
  --cb-glass:rgba(255,255,255,.026);--cb-glass-2:rgba(255,255,255,.045);--cb-glass-3:#262626;--cb-rim:rgba(232,232,232,.075);
  --cb-float:#202020;--cb-surface:#181818;--cb-surface-2:rgba(255,255,255,.04);
  --cb-well:rgba(235,235,235,.055);--cb-line:rgba(232,232,232,.09);--cb-line-2:rgba(232,232,232,.15);
  --cb-shadow:0 1px 0 rgba(255,255,255,.035) inset,0 22px 48px -30px rgba(0,0,0,.78);
  --cb-shadow-lift:0 1px 2px rgba(0,0,0,.32),0 16px 34px -18px rgba(0,0,0,.78);
  --cb-shadow-pop:0 24px 64px -22px rgba(0,0,0,.82),0 0 0 1px rgba(235,235,235,.07);
  --cb-text:#f0f0f0;--cb-muted:#b1b1b1;--cb-faint:#8c8c8c;
  --cb-primary:#f5d247;--cb-primary-2:#f5d247;--cb-primary-ink:#f5d247;--cb-primary-soft:rgba(247,209,30,.15);
  --cb-pill:#ececec;--cb-on-pill:#1a1a1a;--cb-dock:#1c1c1c;--cb-on-dock:#f0f0f0;--cb-ocean:#393939;
  --cb-sky:#f5d247;--cb-mint:#f5d247;--cb-lemon:#e5ca83;--cb-coral:#e79b87;
  --cb-c1:#f5d247;--cb-c2:#f5d247;--cb-c3:#f5d141;--cb-c4:#e79b87;--cb-c5:#dfbd78;
  --cb-hatch:rgba(247,209,30,.27);--cb-hatch-bg:rgba(247,209,30,.055);
  --cb-heat-0:#1d1d1d;--cb-heat-1:#333333;--cb-heat-2:#4c4c4c;--cb-heat-3:#d9b200;--cb-heat-4:#f5d247;
  --cb-up:#f5d247;--cb-up-soft:rgba(247,209,30,.14);--cb-down:#f09a88;--cb-down-soft:rgba(240,154,136,.14);
  --cb-warn:#e7c274;--cb-warn-soft:rgba(231,194,116,.14);--cb-sea:#f5d247;--cb-sea-soft:rgba(247,209,30,.14);
  --cb-sat:.82;
  color-scheme:dark;
}
@layer components{
.cb *,.cb *::before,.cb *::after{box-sizing:border-box}
.cb button{cursor:pointer}
.cb :focus-visible{outline:2px solid var(--cb-text);outline-offset:2px}
.cb ::selection{background:var(--cb-sky);color:#14202a}
.cb-muted{color:var(--cb-muted)}.cb-faint{color:var(--cb-faint)}
.cb-pane{position:relative;min-width:0;border-radius:22px;background:var(--cb-glass);box-shadow:inset 0 0 0 1px var(--cb-rim),var(--cb-shadow)}
.cb-float{background:var(--cb-float);box-shadow:var(--cb-shadow-pop),inset 0 0 0 1px var(--cb-line)}
.cb-well{background:var(--cb-well)}
.cb button,.cb a{transition-duration:.45s;transition-timing-function:cubic-bezier(.22,1,.36,1)}
.cb-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:40px;padding:0 16px;border-radius:999px;background:var(--cb-glass-2);box-shadow:inset 0 0 0 1px var(--cb-line-2);font-weight:600;font-size:13.5px;white-space:nowrap;transition:background-color .45s,color .45s,box-shadow .45s,transform .45s}
.cb-btn:hover{background:var(--cb-glass-3)}
.cb-btn-ink{background:var(--cb-pill);color:var(--cb-on-pill);box-shadow:none}
.cb-btn-ink:hover{background:color-mix(in srgb,var(--cb-pill) 84%,var(--cb-primary))}
.cb-btn-ghost{background:transparent;box-shadow:none;color:var(--cb-muted)}
.cb-btn-ghost:hover{background:var(--cb-well);color:var(--cb-text)}
.cb-btn-sm{height:34px;padding:0 13px;font-size:12.5px}
/* Settings: squarer controls than the rest of the dashboard. Dialogs open outside this block and keep their shape. */
.cb-settings .cb-btn,.cb-settings .cb-input{border-radius:10px}
.cb-input{width:100%;height:40px;padding:0 14px;border:0;border-radius:14px;background:var(--cb-glass-2);box-shadow:inset 0 0 0 1px var(--cb-line-2);color:var(--cb-text);font:inherit;transition:box-shadow .2s}
.cb-input::placeholder{color:var(--cb-faint)}
.cb-input:focus{outline:none;box-shadow:inset 0 0 0 1.5px var(--cb-text)}
.cb-av{display:inline-grid;place-items:center;flex:none;border-radius:50%;font-weight:700;letter-spacing:.02em;
  background:hsl(var(--h) calc(62% * var(--cb-sat)) 88%);color:hsl(var(--h) calc(45% * var(--cb-sat)) 24%)}
.cb[data-theme="dark"] .cb-av{background:hsl(var(--h) calc(32% * var(--cb-sat)) 28%);color:hsl(var(--h) calc(80% * var(--cb-sat)) 88%)}
.cb-thumb{display:inline-grid;place-items:center;flex:none;font-weight:700;
  background:hsl(var(--h) calc(52% * var(--cb-sat)) 85%);color:hsl(var(--h) calc(42% * var(--cb-sat)) 24%)}
.cb[data-theme="dark"] .cb-thumb{background:hsl(var(--h) calc(30% * var(--cb-sat)) 28%);color:hsl(var(--h) calc(75% * var(--cb-sat)) 88%)}
.cb-delta{display:inline-flex;align-items:center;gap:2px;height:20px;padding:0 7px 0 5px;border-radius:999px;background:var(--cb-up-soft);color:var(--cb-up);font-size:11px;font-weight:700}
.cb-delta.is-down{background:var(--cb-down-soft);color:var(--cb-down)}
.cb-delta.is-down svg{transform:rotate(180deg)}
/* solid tiles: a tile re-points the tokens its contents read */
.cb-tile{
  --cb-text:#14202a;--cb-muted:rgba(20,32,42,.76);--cb-faint:rgba(20,32,42,.7);
  --cb-well:rgba(20,32,42,.08);--cb-line:rgba(20,32,42,.12);--cb-line-2:rgba(20,32,42,.2);
  --cb-surface:rgba(255,255,255,.7);--cb-up:#3d3d3d;--cb-up-soft:rgba(255,255,255,.55);--cb-down:#8f3220;--cb-down-soft:rgba(255,255,255,.55);
  --cb-primary:#14202a;--cb-primary-ink:#14202a;--cb-c1:#14202a;--cb-c2:rgba(20,32,42,.32);--cb-c3:#14202a;--cb-rim:rgba(255,255,255,.4);
  color:var(--cb-text);border-radius:22px;
}
.cb-sky{background:var(--cb-sky)}.cb-mint{background:var(--cb-mint)}.cb-lemon{background:var(--cb-lemon)}.cb-coral{background:var(--cb-coral)}
.cb-ocean,.cb[data-palette="mono"]:not([data-theme="dark"]) .cb-sky{
  --cb-text:#f5f5f5;--cb-muted:rgba(243,247,248,.78);--cb-faint:rgba(243,247,248,.7);
  --cb-well:rgba(255,255,255,.12);--cb-line:rgba(255,255,255,.14);--cb-line-2:rgba(255,255,255,.24);
  --cb-surface:var(--cb-ocean);--cb-up:#f5d247;--cb-up-soft:rgba(247,209,30,.16);--cb-down:#ffb3a1;--cb-down-soft:rgba(255,179,161,.16);
  --cb-primary:#f5f5f5;--cb-primary-ink:#f5f5f5;--cb-c1:var(--cb-oc-1);--cb-c2:var(--cb-oc-2);--cb-c4:var(--cb-oc-3);--cb-rim:rgba(255,255,255,.1);
  color:var(--cb-text);
}
.cb-ocean{background:var(--cb-ocean);border-radius:22px}
.cb-hatch{background:var(--cb-hatch-bg)}
.cb-hatch-fc{border:1.5px dashed color-mix(in srgb,var(--cb-primary) 50%,transparent);background:var(--cb-hatch-bg)}
.cb-lens{background:var(--cb-primary);box-shadow:none}
.cb-lens.is-fc{background:var(--cb-primary)}
.cb-tip{background:var(--cb-pill);color:var(--cb-on-pill);box-shadow:var(--cb-shadow-pop)}
.cb-tip .is-up{color:#f5d247}.cb-tip .is-down{color:#ff9ea2}
.cb[data-theme="dark"] .cb-tip .is-up{color:#404040}.cb[data-theme="dark"] .cb-tip .is-down{color:#c22d34}
.cb-mesh i{position:absolute;border-radius:50%;filter:blur(60px);opacity:.95}
@keyframes cb-drift-a{to{transform:translate3d(8vmax,6vmax,0) scale(1.08)}}
@keyframes cb-drift-b{to{transform:translate3d(-7vmax,-5vmax,0) scale(1.1)}}
@keyframes cb-drift-c{to{transform:translate3d(-6vmax,7vmax,0) scale(.92)}}
.cb-ping::after{content:'';position:absolute;inset:-4px;border-radius:50%;border:1.5px solid currentColor;opacity:0;animation:cb-ping 2.2s cubic-bezier(.2,.6,.3,1) infinite}
@keyframes cb-ping{0%{transform:scale(.4);opacity:.9}80%,100%{transform:scale(1.5);opacity:0}}
.cb-dock-btn{position:relative;flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;opacity:.74;transition:opacity .2s,background-color .2s}
.cb-dock-btn:hover,.cb-dock-btn:focus-visible,.cb-dock-btn[aria-current="page"],.cb-dock-btn[aria-expanded="true"]{opacity:1;background:rgba(255,255,255,.13)}
.cb-dock-btn:focus-visible{outline-color:var(--cb-on-dock)}
/* Sidebar hover consistency: every nav control uses the same smooth easing. */
.cb-sidebar :where(a,button,[role="button"],[role="menuitem"]),
.cb-sidebar-motion :where(a,button,[role="button"],[role="menuitem"]){
  transition-property:color,background-color,border-color,box-shadow,opacity,transform,filter;
  transition-duration:.28s;
  transition-timing-function:cubic-bezier(.22,1,.36,1);
}
.cb-sidebar :where(a,button,[role="button"],[role="menuitem"]) svg,
.cb-sidebar-motion :where(a,button,[role="button"],[role="menuitem"]) svg{
  transition:color .28s cubic-bezier(.22,1,.36,1),opacity .28s cubic-bezier(.22,1,.36,1);
}
.cb-tipr{position:absolute;left:calc(100% + 14px);top:50%;translate:0 -50%;padding:6px 10px;border-radius:10px;background:var(--cb-float);color:var(--cb-text);box-shadow:var(--cb-shadow-pop);font-size:12.5px;font-weight:600;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .18s}
.cb-dock-btn:hover .cb-tipr,.cb-dock-btn:focus-visible .cb-tipr,.cb-add:hover .cb-tipr,.cb-add:focus-visible .cb-tipr{opacity:1}
.cb-add{place-items:center;width:44px;height:44px;justify-self:center;border-radius:50%;background:var(--cb-pill);color:var(--cb-on-pill);box-shadow:var(--cb-shadow-lift);transition:transform .45s cubic-bezier(.22,1,.36,1),box-shadow .45s cubic-bezier(.22,1,.36,1),background-color .45s ease}
.cb-add:hover{transform:translateY(-2px);box-shadow:var(--cb-shadow-pop)}
@media (max-width:1023.98px){
  .cb-tipr{display:none}
}
.cb-scroll{scrollbar-width:thin;scrollbar-color:var(--cb-line-2) transparent}
.cb-noscroll{scrollbar-width:none}.cb-noscroll::-webkit-scrollbar{display:none}
.cb-overview-scrollbar-hidden{scrollbar-width:none!important}
.cb-overview-scrollbar-hidden::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}
.cb-fade-x{-webkit-mask-image:none;mask-image:none}
.cb-row{transition:background-color .15s}
.cb-row:hover{background:var(--cb-surface-2)}
/* full-template pages: the info card and the page's skeleton side by side on xl */
.cb-locked{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}
@media (min-width:1280px){.cb-locked{grid-template-columns:minmax(320px,1fr) minmax(0,2fr);flex:1;min-height:560px;gap:18px}}
.cb-callout{color:#f5f5f5;background:#171717}
.cb[data-palette="mono"][data-theme="dark"] .cb-callout{background:#171717}
.cb-sk{--cb-glass-2:color-mix(in srgb,var(--cb-float) 88%,transparent)}
.cb-dock-btn[data-on="true"]{opacity:1;background:rgba(255,255,255,.13)}
@media (prefers-reduced-motion:reduce){.cb-ping::after{animation:none}}
}
::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}
`;
