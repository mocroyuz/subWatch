"use client";
/**
 * Corbel — Sales Analytics Dashboard, a free piece by Code and Chill.
 * Full Corbel app, every page: https://codeandchill.store/templates/corbel?utm_source=21st&utm_medium=code
 */

import { useLocation, useNavigate } from "react-router-dom";
import { CalendarView } from "./subscriptions/CalendarView";
import { SubscriptionsView } from "./SubscriptionViews";
import { useAuth } from "../context/AuthContext";
import { useLanguage, type AppLanguage } from "../context/LanguageContext";
import { localizeNotification } from "../lib/localization";
import { CorbelAddSubscriptionModal } from "./dashboard/CorbelAddSubscriptionModal";
import { GuidedProductTour } from "./dashboard/GuidedProductTour";
import { TOUR_STEPS } from "./dashboard/tourSteps";
import { SubscriptionLogo } from "./dashboard/subscriptionLogos";
import { features } from "./landing/Features";
import {
  deleteTrackedSubscription,
  listTrackedSubscriptions,
  updateTrackedSubscriptionPeriod, updateTrackedSubscriptionRenewal,
  saveTrackedSubscription,
  SubscriptionLimitError,
  type NewTrackedSubscriptionInput,
} from "../services/subscriptionService";
import type { TrackedSubscription } from "../types";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  ensureUpcomingRenewalNotifications,
  ensureCheaperAlternativeNotifications,
  getNotificationPreferences,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  saveNotificationPreferences,
  subscribeToNotifications,
  type AppNotification,
} from "../services/notificationService";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Bell,
  Camera,
  LoaderCircle,
  ChartColumn,
  Check,
  CircleHelp,
  Clock,
  Globe,
  Info,
  Kanban,
  LayoutGrid,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  MessageSquareHeart,
  Moon,
  MoreHorizontal,
  Package,
  Plug,
  Pencil,
  Plus,
  Trash2,
  Search,
  Settings,
  ShoppingCart,
  Store,
  Sun,
  UserRound,
  TriangleAlert,
  Users,
  X,
  Zap,
  type LucideIcon,
  House,
} from "lucide-react";

/* =========================================================================
   Corbel: a sales dashboard for a shop that sells online and in store.
   Working views in one component: the Dashboard (count-ups, the sales
   gauge, monthly bars with a travelling lens, a visits heatmap and a donut)
   and Orders (a status-filtered queue with a fulfilment sheet). Settings
   brings Profile, Appearance and Notifications together on one page.
   Every other page of the template sits in the nav as a preview of what it holds.
   ========================================================================= */

export type CorbelTheme = "light" | "dark";
const tr = (language: AppLanguage, english: string, french: string) => language === "fr" ? french : english;

export interface CorbelDashboardProps {
  /** Shop name in the top bar. */
  storeName?: string;
  /** The signed-in owner; initials are taken from it. */
  ownerName?: string;
  /** Starting theme; the dock button and Settings switch it afterwards. */
  theme?: CorbelTheme;
  className?: string;
}

/* ── motion vocabulary: things arrive fast and settle long ─────────────── */
const EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
const IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];
/* calm: no overshoot anywhere */
const BACK: [number, number, number, number] = [0.22, 1, 0.36, 1];

/* ── formatters ─────────────────────────────────────────────────────────── */
const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const money2 = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const num = (n: number) => Math.round(n).toLocaleString("en-US");
const initialsOf = (name: string) =>
  name.replace(/&/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("");
function relTime(min: number) {
  if (min < 1) return "just now";
  if (min < 60) return `${Math.round(min)} min ago`;
  if (min < 1440) return `${Math.round(min / 60)} h ago`;
  const d = Math.round(min / 1440);
  return d === 1 ? "yesterday" : `${d} days ago`;
}
/* the dashboard is pinned to one day, so every figure and date agrees */

/* ── the numbers behind the dashboard ───────────────────────────────────── */
type Scope = "all" | "online" | "store";
const MONTH = 9;
const REV: Record<"online" | "store", Record<"cur" | "prev", number[]>> = {
  online: {
    cur: [11.2, 13.4, 16.8, 14.1, 18.9, 25.4, 21.7, 19.6, 23.8, 26.1, 27.5, 31.2],
    prev: [8.4, 9.9, 12.1, 11.6, 14.2, 18.8, 16.4, 15.1, 17.9, 18.6, 21.3, 26.8],
  },
  store: {
    cur: [7.6, 8.1, 9.4, 9.9, 10.2, 13.1, 12.6, 11.8, 12.9, 13.4, 14.8, 18.6],
    prev: [6.9, 7.2, 8.8, 8.1, 9.6, 11.4, 10.9, 10.3, 11.2, 11.9, 13.6, 17.4],
  },
};
function revenue(scope: Scope, year: "cur" | "prev"): number[] {
  if (scope !== "all") return REV[scope][year].slice();
  return REV.online[year].map((v, i) => +(v + (REV.store[year][i] ?? 0)).toFixed(1));
}
const fillY = (v: number, max: number) => (1 - Math.min(1, v / max)) * 100;

/* ── orders ─────────────────────────────────────────────────────────────── */
type Channel = "online" | "store";
type OrderStatus = "pending" | "paid" | "packed" | "shipped" | "delivered";
const FLOW: OrderStatus[] = ["pending", "paid", "packed", "shipped", "delivered"];
const STATUS_LABEL: Record<OrderStatus, string> = { pending: "Pending", paid: "Paid", packed: "Packed", shipped: "Shipped", delivered: "Delivered" };
const STATUS_DOT: Record<OrderStatus, string> = { pending: "var(--cb-warn)", paid: "var(--cb-primary)", packed: "var(--cb-sea)", shipped: "var(--cb-primary)", delivered: "var(--cb-up)" };
const STAFF = ["Leo Tanaka", "Jonah Okafor"];
interface Line { name: string; qty: number; price: number; hue: number }
interface OrderEvent { status: OrderStatus; ago: number; by: string }
interface Order {
  id: string; customer: string; city: string; hue: number; channel: Channel; payment: string;
  status: OrderStatus; placed: number; lines: Line[]; address: string; history: OrderEvent[];
}
const PRODUCTS: Record<string, [number, number]> = {
  "Stoneware Mug, Fog": [24, 210], "Linen Tea Towels, set of 3": [32, 30], "Oak Serving Board": [58, 35],
  "Copper Watering Can": [74, 20], "Ceramic Planter, Sand": [38, 40], "Waffle Bath Towel": [42, 190],
  "Brass Desk Lamp": [129, 45], "Walnut Pen Tray": [36, 25], "Glass Carafe, 1 L": [28, 195],
  "Wool Throw, Moss": [118, 110], "Beeswax Candles, pair": [22, 48], "Cast Iron Skillet": [64, 230], "Pour-over Kettle": [89, 200],
};
const L = (name: string, qty: number): Line => ({ name, qty, price: PRODUCTS[name]?.[0] ?? 0, hue: PRODUCTS[name]?.[1] ?? 200 });
function seedOrder(id: string, customer: string, city: string, hue: number, placed: number, channel: Channel, payment: string, status: OrderStatus, lines: Line[], street: string): Order {
  const reach = FLOW.indexOf(status);
  const history: OrderEvent[] = FLOW.slice(0, reach + 1).map((s, i) => ({
    status: s,
    ago: Math.max(2, placed - i * (placed / (reach + 1.4))),
    by: i === 0 ? "Checkout" : i === 1 ? "Payment" : STAFF[(id.charCodeAt(id.length - 1) + i) % 2] ?? "Leo Tanaka",
  }));
  return { id, customer, city, hue, channel, payment, status, placed, lines, history, address: channel === "store" ? "Collected in store" : `${street}, ${city}` };
}
const SEED_ORDERS: Order[] = [
  seedOrder("#10482", "Sofia Bianchi", "Brooklyn, NY", 181, 22, "online", "Apple Pay", "pending", [L("Oak Serving Board", 1), L("Beeswax Candles, pair", 2)], "412 Willow St"),
  seedOrder("#10481", "Ravi Kapoor", "Phoenix, AZ", 60, 100, "online", "Card", "pending", [L("Stoneware Mug, Fog", 2)], "88 Cedar St"),
  seedOrder("#10480", "Hana Sato", "San Diego, CA", 350, 190, "online", "PayPal", "pending", [L("Wool Throw, Moss", 1)], "731 Maple St"),
  seedOrder("#10479", "Amara Okoye", "Austin, TX", 25, 300, "store", "Card", "paid", [L("Brass Desk Lamp", 1), L("Walnut Pen Tray", 1)], ""),
  seedOrder("#10478", "Wren & Field Café", "Denver, CO", 150, 420, "online", "Card", "packed", [L("Stoneware Mug, Fog", 24), L("Glass Carafe, 1 L", 12)], "19 Birch St"),
  seedOrder("#10477", "Theo Lindqvist", "Seattle, WA", 200, 560, "online", "Apple Pay", "paid", [L("Pour-over Kettle", 1)], "506 Alder St"),
  seedOrder("#10476", "Marcus Hale", "Chicago, IL", 215, 700, "store", "Cash", "delivered", [L("Cast Iron Skillet", 1), L("Linen Tea Towels, set of 3", 1)], ""),
  seedOrder("#10475", "Elena Marsh", "Portland, OR", 330, 900, "online", "Card", "shipped", [L("Wool Throw, Moss", 1), L("Beeswax Candles, pair", 1)], "240 Willow St"),
  seedOrder("#10474", "The Linen Room", "Charleston, SC", 209, 1150, "online", "Card", "shipped", [L("Waffle Bath Towel", 18)], "77 Maple St"),
  seedOrder("#10473", "Oliver Grant", "Boston, MA", 45, 1500, "store", "Card", "delivered", [L("Ceramic Planter, Sand", 2)], ""),
  seedOrder("#10472", "Kofi Mensah", "Atlanta, GA", 170, 1900, "online", "PayPal", "delivered", [L("Copper Watering Can", 1)], "903 Cedar St"),
  seedOrder("#10471", "Greta Novak", "Minneapolis, MN", 209, 2400, "store", "Apple Pay", "delivered", [L("Glass Carafe, 1 L", 1), L("Stoneware Mug, Fog", 2)], ""),
  seedOrder("#10470", "Ines Duarte", "Miami, FL", 10, 2900, "online", "Card", "packed", [L("Linen Tea Towels, set of 3", 1), L("Beeswax Candles, pair", 1)], "15 Alder St"),
  seedOrder("#10469", "Clara Jensen", "Madison, WI", 190, 3500, "store", "Card", "delivered", [L("Walnut Pen Tray", 1)], ""),
];
const subtotal = (o: Order) => o.lines.reduce((s, l) => s + l.qty * l.price, 0);
const shippingOf = (o: Order) => (o.channel === "store" || subtotal(o) > 75 ? 0 : 6.5);
const orderTotal = (o: Order) => subtotal(o) + shippingOf(o);
const itemsOf = (o: Order) => o.lines.reduce((s, l) => s + l.qty, 0);
;

/* ── notifications ──────────────────────────────────────────────────────── */
function notificationIcon(type: AppNotification["alert_type"]): LucideIcon {
  if (type === "price_decrease") return ArrowDown;
  if (type === "price_increase") return ArrowUp;
  if (type === "renewal") return Clock;
  if (type === "trial_ending") return TriangleAlert;
  if (type === "alternative_found") return Zap;
  return Bell;
}
function notificationTime(value: string) {
  return relTime(Math.max(0, (Date.now() - new Date(value).getTime()) / 60000));
}

/* =========================================================================
   Styles: tokens per theme, the tiles, a few keyframes.
   ========================================================================= */
const STYLE = `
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
.cb-dock-btn{position:relative;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;opacity:.74;transition:opacity .2s,background-color .2s}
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

/* =========================================================================
   Small pieces
   ========================================================================= */
function Logo({ className = "" }: { className?: string }) {
  return (
    <img
      src="/banana_logo.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`block object-contain object-center ${className}`}
    />
  );
}

interface Member { initials: string; name: string; hue: number }

function Avatar({ m, size = 36, ring = false }: { m: Member; size?: number; ring?: boolean }) {
  return (
    <span
      className="cb-av"
      style={{ ["--h" as string]: String(m.hue), width: size, height: size, fontSize: size <= 28 ? 11 : 12, boxShadow: ring ? "0 0 0 2px var(--cb-bg)" : undefined } as CSSProperties}
      aria-hidden="true"
    >
      {m.initials}
    </span>
  );
}

/** A figure that counts to its value, through a formatter, from where it is. */
function Count({ value, format, duration = 1.2, delay = 0, className }: { value: number; format: (n: number) => string; duration?: number; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => format(v));
  useEffect(() => {
    if (reduce) { mv.set(value); return; }
    const c = animate(mv, value, { duration, delay, ease: [0.33, 1, 0.68, 1] });
    return () => c.stop();
  }, [value, duration, delay, reduce, mv]);
  return <motion.span className={className}>{text}</motion.span>;
}

function InfoDot({ text }: { text: string }) {
  return (
    <span className="cb-faint inline-grid place-items-center rounded-full" tabIndex={0} role="note" aria-label={text} title={text}>
      <Info size={14} aria-hidden="true" />
    </span>
  );
}

/** Equal-column segmented control: the pill only ever moves on x. */
function Segmented<T extends string>({ items, value, onChange, label, small = false, tabs = false, counts }: {
  items: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string; small?: boolean; tabs?: boolean; counts?: Partial<Record<T, number>>;
}) {
  const i = Math.max(0, items.findIndex((x) => x.id === value));
  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = (i + (e.key === "ArrowRight" ? 1 : items.length - 1)) % items.length;
    const next = items[n];
    if (!next) return;
    onChange(next.id);
    const btn = e.currentTarget.querySelectorAll("button")[n];
    btn?.focus();
  };
  return (
    <div
      role={tabs ? "tablist" : "group"}
      aria-label={label}
      onKeyDown={onKey}
      className="cb-well relative inline-grid auto-cols-fr grid-flow-col rounded-full p-[3px]"
    >
      <span className="pointer-events-none absolute inset-y-[3px] left-[3px]" style={{ width: `calc((100% - 6px) / ${items.length})` }} aria-hidden="true">
        <motion.span
          className="block h-full rounded-full bg-[var(--cb-glass-3)] shadow-[0_2px_8px_rgba(20,40,56,.1)] [.cb[data-theme=dark]_&]:bg-white/15"
          initial={false}
          animate={{ x: `${i * 100}%` }}
          transition={{ duration: 0.5, ease: EXPO }}
        />
      </span>
      {items.map((it) => {
        const on = it.id === value;
        const n = counts?.[it.id];
        return (
          <button
            key={it.id}
            type="button"
            role={tabs ? "tab" : undefined}
            aria-selected={tabs ? on : undefined}
            aria-pressed={tabs ? undefined : on}
            tabIndex={tabs && !on ? -1 : 0}
            onClick={() => onChange(it.id)}
            className={`relative z-[1] inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition-colors ${small ? "h-7 px-[11px] text-xs" : "h-8 px-3.5 text-[12.5px]"} ${on ? "" : "cb-muted hover:text-[var(--cb-text)]"}`}
          >
            {it.label}
            {n !== undefined && (
              <span className={`min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold leading-[18px] transition-colors ${on ? "bg-[var(--cb-primary-soft)] text-[var(--cb-primary-ink)]" : "cb-well cb-faint"}`}>{n}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Tabs with a pill whose two edges travel on their own: it stretches toward
    the new tab, never scales, and the label turns light exactly at its edge. */
interface PillItem<T extends string> {
  id: T;
  label: string;
  count?: number;
  /** A page that lives only in the full template: a faint lock after the label. */
  locked?: boolean;
  /** Something drawn after the label, e.g. the More chevron. */
  trail?: ReactNode;
  /** Extra attributes for the button (aria-expanded on a menu trigger …). */
  attrs?: ButtonHTMLAttributes<HTMLButtonElement>;
  /** Replaces aria-current on this button (a menu trigger is not a page). */
  current?: boolean;
  /** Text for screen readers only, after the label. */
  sr?: string;
}

function PillTabs<T extends string>({ items, value, onSelect, label, variant }: {
  items: PillItem<T>[]; value: T | null; onSelect: (v: T) => void; label: string; variant: "ink" | "glass";
}) {
  const track = useRef<HTMLDivElement>(null);
  const l = useMotionValue(0);
  const r = useMotionValue(0);
  const t = useMotionValue(0);
  const b = useMotionValue(0);
  const op = useMotionValue(0);
  const clip = useTransform([l, r, t, b], ([a, c, d, e]) => `inset(${d}px ${c}px ${e}px ${a}px round 999px)`);
  const prev = useRef<[number, number] | null>(null);
  const reduce = useReducedMotion();
  const place = useCallback((animated: boolean) => {
    const box = track.current;
    if (!box) return;
    const el = value ? box.querySelector<HTMLElement>(`[data-tab="${value}"]`) : null;
    if (!el || !el.offsetWidth) { animate(op, 0, { duration: 0.2 }); prev.current = null; return; }
    const W = box.scrollWidth, H = box.offsetHeight;
    const L0 = el.offsetLeft, R0 = W - (el.offsetLeft + el.offsetWidth);
    t.set(el.offsetTop); b.set(H - (el.offsetTop + el.offsetHeight));
    const p = prev.current;
    prev.current = [L0, R0];
    if (!animated || reduce || !p) { l.set(L0); r.set(R0); animate(op, 1, { duration: p || !animated ? 0 : 0.25 }); return; }
    animate(op, 1, { duration: 0.2 });
    const right = L0 > p[0];
    animate(l, L0, { duration: right ? 0.55 : 0.36, ease: right ? IN_OUT : [0.22, 1, 0.36, 1] });
    animate(r, R0, { duration: right ? 0.36 : 0.55, ease: right ? [0.22, 1, 0.36, 1] : IN_OUT });
  }, [value, reduce, l, r, t, b, op]);
  useLayoutEffect(() => { place(true); }, [place]);
  useEffect(() => {
    const box = track.current;
    if (!box) return;
    const ro = new ResizeObserver(() => place(false));
    ro.observe(box);
    return () => ro.disconnect();
  }, [place]);
  const ink = variant === "ink";
  const labelRow = (copy: boolean) =>
    items.map((it) => {
      const on = it.id === value;
      const inner = (
        <>
          {it.label}
          {it.count ? (
            <span className={`min-w-5 rounded-full px-1.5 text-center text-[11px] font-bold leading-4 ${copy ? (ink ? "bg-white/20 [.cb[data-theme=dark]_&]:bg-black/15" : "cb-well") : "cb-well"}`}>{it.count}</span>
          ) : null}
          {it.locked ? <Lock size={12} strokeWidth={2.2} aria-hidden="true" className="-ml-0.5 flex-none opacity-55" /> : null}
          {it.trail}
          {!copy && it.locked ? <span className="sr-only">, full template page</span> : null}
          {!copy && it.sr ? <span className="sr-only">{it.sr}</span> : null}
        </>
      );
      const cls = `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold ${ink ? "px-4 py-2.5 text-[13.5px]" : "px-[15px] py-2 text-[13.5px]"}`;
      return copy ? (
        <span key={it.id} className={cls}>{inner}</span>
      ) : (
        <button
          key={it.id}
          type="button"
          data-tab={it.id}
          aria-current={(it.current ?? on) ? "page" : undefined}
          {...it.attrs}
          onClick={() => onSelect(it.id)}
          className={`${cls} relative z-[1] transition-colors ${ink ? (on ? "" : "hover:bg-[var(--cb-well)]") : on ? "" : "cb-muted hover:text-[var(--cb-text)]"}`}
        >
          {inner}
        </button>
      );
    });
  return (
    <nav aria-label={label} className={`cb-noscroll min-w-0 max-w-full overflow-x-auto rounded-full ${ink ? "bg-[var(--cb-glass)] shadow-[inset_0_0_0_1px_var(--cb-rim)]" : "bg-[var(--cb-glass)] shadow-[inset_0_0_0_1px_var(--cb-rim),var(--cb-shadow)] backdrop-blur-md"}`}>
      <div ref={track} className="relative flex w-max gap-0.5 p-1">
        {labelRow(false)}
        <motion.span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-[2] flex gap-0.5 p-1 ${ink ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "bg-[var(--cb-glass-3)] [.cb[data-theme=dark]_&]:bg-white/15"}`}
          style={{ clipPath: clip, opacity: op }}
        >
          {labelRow(true)}
        </motion.span>
      </div>
    </nav>
  );
}

/** Letters ride up out of a per-word mask. */
function RiseTitle({ text }: { text: string }) {
  const words = text.split(" ");
  let n = 0;
  return (
    <h1 aria-label={text} className="max-w-full whitespace-normal text-[28px] font-semibold leading-[1.04] tracking-[-0.025em] lg:text-[clamp(28px,2.4vw,38px)]">
      {words.map((w, wi) => (
        <span key={`${text}-${wi}`} aria-hidden="true">
          <span className="inline-block overflow-hidden pb-[.08em] align-top -mb-[.08em]">
            {[...w].map((c, ci) => {
              const d = n++ * 0.02;
              return (
                <motion.span key={ci} className="inline-block" initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: 0.8, ease: EXPO, delay: d }}>
                  {c}
                </motion.span>
              );
            })}
          </span>
          {wi < words.length - 1 ? " " : null}
        </span>
      ))}
    </h1>
  );
}

/** A card landing in reading order: up, a touch of scale, settle. */
function Land({ i = 0, className = "", children, as = "section", label }: { i?: number; className?: string; children: ReactNode; as?: "section" | "div"; label?: string }) {
  const Comp = as === "section" ? motion.section : motion.div;
  return (
    <Comp
      aria-label={label}
      className={className}
      initial={{ opacity: 0, y: 26, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.9, ease: EXPO, delay: 0.05 + i * 0.07 }}
    >
      {children}
    </Comp>
  );
}

/* =========================================================================
   Dashboard
   ========================================================================= */
function MiniBars({ values, delay }: { values: number[]; delay: number }) {
  const max = Math.max(...values);
  return (
    <span className="flex h-[42px] items-stretch gap-[5px]">
      {values.map((v, i) => (
        <span key={i} className="cb-well relative w-[13px] overflow-hidden rounded-[5px]">
          <motion.span
            className="absolute inset-0 rounded-[5px]"
            style={{ background: i === values.length - 1 ? "var(--cb-primary)" : "var(--cb-c2)" }}
            initial={{ y: "100%" }}
            animate={{ y: `${fillY(v * 0.92, max)}%` }}
            transition={{ duration: 1, ease: EXPO, delay: delay + i * 0.08 }}
          />
        </span>
      ))}
    </span>
  );
}

function Spark({ scope, delay }: { scope: Scope; delay: number }) {
  const id = useId().replace(/:/g, "");
  const r = revenue(scope, "cur");
  const pts = Array.from({ length: 8 }, (_, i) => r[(MONTH - 7 + i + 12) % 12] ?? 0);
  const lo = Math.min(...pts) * 0.9, hi = Math.max(...pts);
  const xy = pts.map((v, i) => [4 + i * (76 / 7), 34 - ((v - lo) / (hi - lo)) * 28] as const);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const end = xy[xy.length - 1] ?? [80, 20];
  return (
    <svg viewBox="0 0 84 40" className="h-10 w-[84px] overflow-visible" key={scope}>
      <defs>
        <linearGradient id={`${id}g`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--cb-c1)", stopOpacity: 0.28 }} />
          <stop offset="1" style={{ stopColor: "var(--cb-c1)", stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <motion.path d={`${line} L80 40 L4 40 Z`} fill={`url(#${id}g)`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: delay + 0.6 }} />
      <motion.path d={line} fill="none" stroke="var(--cb-c1)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.3, ease: IN_OUT, delay }} />
      <motion.circle cx={end[0]} cy={end[1]} r={3.2} fill="var(--cb-surface)" stroke="var(--cb-c1)" strokeWidth={2.2} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: 0.5, ease: BACK, delay: delay + 1.15 }} />
    </svg>
  );
}

function MiniRing({ share, delay }: { share: number; delay: number }) {
  return (
    <span className="relative h-[46px] w-[46px]">
      <svg viewBox="0 0 44 44" className="h-full w-full -rotate-90">
        <circle cx="22" cy="22" r="17" fill="none" strokeWidth={5} stroke="var(--cb-well)" />
        <motion.circle cx="22" cy="22" r="17" fill="none" strokeWidth={5} stroke="var(--cb-c3)" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: share }} transition={{ duration: 1.4, ease: IN_OUT, delay }} />
      </svg>
      <b className="absolute inset-0 grid place-items-center text-[11px] font-semibold"><Count value={share * 100} format={(n) => `${Math.round(n)}%`} duration={1.4} delay={delay} /></b>
    </span>
  );
}

/* ── Spending forecast: what the active subscriptions add up to over the next 12 months ─ */
const MONTHLY_FACTOR: Record<TrackedSubscription["frequency"], number | null> = {
  weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12, one_time: null,
};
const costFmt = (n: number, currency: string, digits = 2, language: AppLanguage = "en") =>
  new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-US", { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: digits }).format(n);
const niceMax = (top: number) => {
  const target = top * 1.12;
  const mag = 10 ** Math.floor(Math.log10(target));
  return ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * mag).find((v) => v >= target)) ?? target;
};

function SubscriptionCostChart({ subscriptions, onAdd, language }: { subscriptions: TrackedSubscription[]; onAdd: () => void; language: AppLanguage }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const months = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 12 }, (_, i) => new Date(now.getFullYear(), now.getMonth() + i, 1));
  }, []);
  const rows = useMemo(
    () =>
      subscriptions
        .filter((s) => s.status === "active")
        .flatMap((s) => {
          const f = MONTHLY_FACTOR[s.frequency];
          return f === null ? [] : [{ sub: s, monthly: s.amount * f }];
        })
        .sort((x, y) => y.monthly - x.monthly),
    [subscriptions],
  );

  if (rows.length === 0) {
    return (
      <div className="flex min-h-[238px] flex-1 flex-col items-start justify-center py-8">
        <h2 className="text-[15px] font-semibold">{tr(language, "Spending forecast", "Prévision des dépenses")}</h2>
        <p className="cb-muted mt-2 text-[12.5px]">{tr(language, "Add a subscription to see what you will spend over the next 12 months.", "Ajoutez un abonnement pour estimer vos dépenses sur les 12 prochains mois.")}</p>
        <button type="button" onClick={onAdd} className="cb-btn cb-btn-ink mt-4">
          {tr(language, "Add subscription", "Ajouter un abonnement")} <ArrowRight size={13} aria-hidden="true" />
        </button>
      </div>
    );
  }

  const currency = rows[0]!.sub.currency;
  const mixed = rows.some((r) => r.sub.currency !== currency);
  const top = rows[0]!;
  const monthly = rows.reduce((sum, r) => sum + r.monthly, 0);
  const yearTotal = monthly * 12;
  const max = niceMax(yearTotal);
  const shown = hovered ?? 11;
  const cum = (i: number) => (i + 1) * monthly;
  const px = (i: number) => (i / 11) * 100;
  const py = (i: number) => (cum(i) / max) * 100;
  const line = months.map((_, i) => `${i ? "L" : "M"}${px(i)} ${100 - py(i)}`).join(" ");
  const area = `${line} L100 100 L0 100 Z`;
  const digits = max < 5 ? 2 : 0;
  const perDay = monthly / (365 / 12);
  const topShare = Math.round((top.monthly / monthly) * 100);
  const monthLabel = (d: Date) => d.toLocaleDateString(language === "fr" ? "fr-FR" : "en-US", { month: "short" });
  const tipShift = 10 + (shown / 11) * 80;

  const onMove = (clientX: number) => {
    const box = plotRef.current?.getBoundingClientRect();
    if (!box || !box.width) return;
    setHovered(Math.max(0, Math.min(11, Math.round(((clientX - box.left) / box.width) * 11))));
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="mb-3.5 flex min-h-8 flex-wrap items-center gap-x-2.5 gap-y-1">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">
          {tr(language, "Spending forecast", "Prévision des dépenses")} <InfoDot text={tr(language, "What your active subscriptions add up to over the next 12 months, if nothing changes. Weekly, quarterly and yearly plans are converted to a monthly price.", "Estimation du coût total de vos abonnements actifs sur les 12 prochains mois, si rien ne change. Les forfaits hebdomadaires, trimestriels et annuels sont ramenés à un prix mensuel.")} />
        </h2>
        <span className="cb-faint text-[12.5px] max-sm:order-3 max-sm:w-full">
          {costFmt(yearTotal, currency, 0, language)} {tr(language, "over 12 months · about", "sur 12 mois · environ")} {costFmt(perDay, currency, 2, language)} {tr(language, "a day", "par jour")}
        </span>
        {rows.length > 1 && <span className="cb-delta ml-auto">{top.sub.name} {tr(language, "is", "représente")} {topShare}%</span>}
      </header>

      <div className="relative flex flex-1 flex-col pb-7">
        <div className="relative min-h-[238px] flex-1 max-sm:min-h-[210px]">
          {/* y axis: five dashed lines */}
          <div className="absolute inset-0 flex flex-col justify-between" aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="relative h-0 pl-11 max-sm:pl-[38px]">
                <i className="block border-t border-dashed border-[var(--cb-line-2)]" />
                <span className="cb-faint absolute left-0 -top-2 w-9 text-right text-[11px] max-sm:w-8">
                  {costFmt(max * (1 - i / 4), currency, digits, language)}
                </span>
              </div>
            ))}
          </div>

          <div className="absolute inset-y-0 left-11 right-0 max-sm:left-[38px]">
            <div
              ref={plotRef}
              role="group"
              aria-label={tr(language, "Cumulative spending over the next 12 months. Use the arrow keys to read each month.", "Dépenses cumulées sur les 12 prochains mois. Utilisez les flèches du clavier pour parcourir les mois.")}
              tabIndex={0}
              className="absolute inset-y-0 left-3 right-3 outline-offset-4"
              onPointerMove={(e) => { if (e.pointerType === "mouse") onMove(e.clientX); }}
              onPointerDown={(e) => onMove(e.clientX)}
              onPointerLeave={(e) => { if (e.pointerType === "mouse") setHovered(null); }}
              onFocus={() => setHovered((h) => h ?? 11)}
              onBlur={() => setHovered(null)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") { e.preventDefault(); setHovered(Math.min(11, shown + 1)); }
                else if (e.key === "ArrowLeft") { e.preventDefault(); setHovered(Math.max(0, shown - 1)); }
              }}
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
                <defs>
                  <linearGradient id="cb-forecast-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" style={{ stopColor: "var(--cb-primary)", stopOpacity: 0.28 }} />
                    <stop offset="100%" style={{ stopColor: "var(--cb-primary)", stopOpacity: 0 }} />
                  </linearGradient>
                </defs>
                <motion.path d={area} fill="url(#cb-forecast-fill)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.6 }} />
                <motion.path
                  d={line}
                  fill="none"
                  stroke="var(--cb-primary)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.2, ease: EXPO, delay: 0.3 }}
                />
              </svg>

              {/* the selected month: a guide, a dot and the tooltip */}
              <div className="pointer-events-none absolute inset-y-0 w-px bg-[var(--cb-line-2)]" style={{ left: `${px(shown)}%` }} aria-hidden="true" />
              <span
                className="pointer-events-none absolute z-[2] h-3.5 w-3.5 -translate-x-1/2 translate-y-1/2 rounded-full border-[3px] border-[var(--cb-float)] bg-[var(--cb-primary)] shadow-[0_0_0_1px_var(--cb-primary)]"
                style={{ left: `${px(shown)}%`, bottom: `${py(shown)}%` }}
                aria-hidden="true"
              />
              <div className="pointer-events-none absolute z-[3] w-0" style={{ left: `${px(shown)}%`, bottom: `calc(${py(shown)}% + 16px)` }} aria-hidden="true">
                <div className="cb-tip absolute bottom-0 left-0 min-w-[176px] rounded-xl px-3 py-2.5 text-xs" style={{ transform: `translateX(-${tipShift}%)` }}>
                  <p className="mb-[7px] font-semibold">{months[shown]!.toLocaleDateString(language === "fr" ? "fr-FR" : "en-US", { month: "long", year: "numeric" })}</p>
                  <dl className="m-0 grid gap-1">
                    <div className="flex justify-between gap-[18px]"><dt className="opacity-70">{tr(language, "Spent so far", "Dépensé à ce jour")}</dt><dd className="m-0 font-semibold">{costFmt(cum(shown), currency, 2, language)}</dd></div>
                    <div className="flex justify-between gap-[18px]"><dt className="opacity-70">{tr(language, "This month", "Ce mois-ci")}</dt><dd className="m-0 font-semibold">{costFmt(monthly, currency, 2, language)}</dd></div>
                    <div className="flex justify-between gap-[18px]"><dt className="opacity-70">{tr(language, "Biggest", "Le plus élevé")}</dt><dd className="m-0 truncate font-semibold">{top.sub.name}</dd></div>
                  </dl>
                </div>
              </div>

              {months.map((d, i) => (
                <span
                  key={i}
                  className={`absolute -bottom-[25px] -translate-x-1/2 text-[11px] transition-colors ${i === shown ? "font-semibold" : "cb-faint"}`}
                  style={{ left: `${px(i)}%` }}
                  aria-hidden="true"
                >
                  {monthLabel(d)}
                </span>
              ))}
            </div>
          </div>
        </div>
        <p className="sr-only" aria-live="polite">{months[shown]!.toLocaleDateString(language === "fr" ? "fr-FR" : "en-US", { month: "long", year: "numeric" })}: {costFmt(cum(shown), currency, 2, language)} {tr(language, "spent so far.", "dépensés à ce jour.")}</p>
        {mixed && <p className="cb-faint mt-2 text-[11px]">{tr(language, "Subscriptions in different currencies are not converted.", "Les abonnements dans des devises différentes ne sont pas convertis.")}</p>}
      </div>
    </div>
  );
}

/* ── Feature cards ──────────────────────────────────────────────────────── */
const FEATURE_CARDS = [
  { label: "Control", french: "Contrôle", image: "/features/mcp.webp", position: "object-[64%_top]" },
  { label: "Teamwork", french: "Équipe", image: "/features/team.webp", position: "object-[72%_top]" },
  { label: "Reminders", french: "Rappels", image: "/features/alerts.webp", position: "object-[70%_top]" },
];

function FeaturesSection({ i, language }: { i: number; language: AppLanguage }) {
  const navigate = useNavigate();
  return (
    <Land i={i} className="mt-3" label={tr(language, "Features", "Fonctionnalités")}>
      <div className="mb-4">
        <h2 className="text-[17px] font-semibold tracking-[-.035em]">{tr(language, "Features", "Fonctionnalités")}</h2>
        <p className="cb-muted mt-1 text-[12px]">{tr(language, "A clearer view of every recurring expense.", "Une vue plus claire de toutes vos dépenses récurrentes.")}</p>
      </div>

      <div className="grid grid-cols-1 gap-3 min-[560px]:grid-cols-2 lg:grid-cols-3">
        {features.slice(0, 3).map((feature, index) => {
          const localizedFeature = language === "fr" ? [
            { title: "Serveur MCP pour l’IA", description: "Connectez SubWatch à des assistants IA et accédez à vos données d’abonnement via MCP." },
            { title: "Collaboration d’équipe", description: "Partagez la visibilité sur les abonnements et gérez ensemble les coûts récurrents." },
            { title: "Alertes de renouvellement intelligentes", description: "Recevez des rappels avant les renouvellements et la fin des périodes d’essai pour ne pas être pris au dépourvu." },
          ][index] : feature;
          return (
          <motion.button
            key={feature.title}
            type="button"
            onClick={() => navigate("/features")}
            aria-label={tr(language, `Explore ${feature.title}`, `Découvrir ${localizedFeature.title}`)}
            className="relative isolate flex min-h-[300px] min-w-0 cursor-pointer flex-col justify-end overflow-hidden rounded-[19px] border-0 bg-black p-0 text-left shadow-[0_14px_34px_-25px_rgba(0,0,0,.8)] hover:cursor-pointer"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: EXPO, delay: 0.12 + index * 0.08 }}
          >
            <img src={FEATURE_CARDS[index]!.image} alt="" width={1100} height={716} loading="lazy" decoding="async" className={`absolute inset-0 -z-10 h-full w-full object-cover ${FEATURE_CARDS[index]!.position}`} />
            <div className="border-t border-white/10 bg-white/[.12] px-4 py-3.5 backdrop-blur-2xl backdrop-saturate-150 lg:min-h-[136px]">
              <p className="text-[11px] text-white/80">{language === "fr" ? FEATURE_CARDS[index]!.french : FEATURE_CARDS[index]!.label}</p>
              <h3 className="mt-1 text-[14px] font-semibold leading-tight tracking-[-.02em] text-white">{localizedFeature.title}</h3>
              <p className="mt-1.5 text-[11px] leading-[1.5] text-white/75">{localizedFeature.description}</p>
            </div>
          </motion.button>
          );
        })}
      </div>
    </Land>
  );
}

function AlternativePanel({ onAdd, subscriptions, language }: { onAdd: () => void; subscriptions: TrackedSubscription[]; language: AppLanguage }) {
  const activeSubscriptions = useMemo(
    () => subscriptions.filter((item) => item.status === "active"),
    [subscriptions],
  );

  return (
    <div className="col-span-12 grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,7fr)]">
      <Land
        i={1}
        className="cb-pane flex min-w-0 flex-col overflow-hidden p-5 max-sm:p-4 lg:h-0 lg:min-h-full"
        label={tr(language, "Active subscriptions", "Abonnements actifs")}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold tracking-[-.035em] text-[var(--cb-text)]">{tr(language, "Active apps", "Abonnements actifs")}</h2>
            <p className="cb-muted mt-1 text-[11px]">{activeSubscriptions.length} {tr(language, "active", "actifs")}</p>
          </div>
          <button
            type="button"
            onClick={onAdd}
            aria-label={tr(language, "Add subscription", "Ajouter un abonnement")}
            className="cb-muted grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[var(--cb-line)] transition-colors hover:bg-[var(--cb-well)]"
          >
            <Plus size={15} aria-hidden="true" />
          </button>
        </div>

        {activeSubscriptions.length > 0 ? (
          <ul className="m-0 min-h-0 flex-1 list-none divide-y divide-[var(--cb-line)] overflow-y-auto p-0">
            {activeSubscriptions.map((subscription) => (
              <li key={subscription.id} className="flex min-w-0 items-center gap-2.5 py-3 first:pt-1 last:pb-1">
                <SubscriptionLogo name={subscription.name} className="h-8 w-8 shrink-0 rounded-[10px]" />
                <span className="min-w-0 truncate text-[12px] font-medium text-[var(--cb-text)]">{subscription.name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-1 flex-col items-start justify-center py-8">
            <p className="text-[13px] font-medium text-[var(--cb-text)]">{tr(language, "No active subscriptions", "Aucun abonnement actif")}</p>
            <p className="cb-muted mt-1.5 text-[11px]">{tr(language, "Add an app to start tracking your subscriptions.", "Ajoutez un service pour commencer à suivre vos abonnements.")}</p>
            <button type="button" onClick={onAdd} className="cb-btn cb-btn-ink mt-4">
              {tr(language, "Add subscription", "Ajouter un abonnement")} <ArrowRight size={13} aria-hidden="true" />
            </button>
          </div>
        )}
      </Land>

      <Land i={1} className="cb-pane flex min-w-0 flex-col p-5 max-sm:p-4" label={tr(language, "Spending forecast", "Prévision des dépenses")}>
        <SubscriptionCostChart subscriptions={subscriptions} onAdd={onAdd} language={language} />
      </Land>
    </div>
  );
}

function DashboardView({ onAddSubscription, subscriptions, language }: { onAddSubscription: () => void; subscriptions: TrackedSubscription[]; language: AppLanguage }) {
  // Retain the original sample KPI visuals while the subscription panels use the signed-in user's data.
  const scope: Scope = "all";
  return (
    <div className="flex flex-col gap-4">
      <motion.div className="flex items-center justify-end gap-2.5" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }}>
        <p className="cb-faint flex items-center gap-1.5 text-[12.5px] max-md:hidden"><Clock size={15} aria-hidden="true" />{new Date().toLocaleDateString(language === "fr" ? "fr-FR" : "en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</p>
      </motion.div>

      <div className="@container">
        <div className="grid grid-cols-12 gap-4 max-sm:gap-3">
          <section aria-label={tr(language, "Subscription overview", "Vue d’ensemble des abonnements")} className="col-span-12 grid grid-cols-2 gap-4 max-sm:gap-2.5 @[760px]:grid-cols-3">
            {[
              { label: tr(language, "Monthly spending", "Dépenses mensuelles"), target: "overview-spending", tip: tr(language, "Total cost of your active subscriptions per month.", "Coût total mensuel de vos abonnements actifs."), value: 124.9, format: (n: number) => new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-GB", { style: "currency", currency: "EUR" }).format(n), meta: tr(language, "€1,498.80 / year", `${new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(1498.8)} / an`), tone: "sky" as const, chart: <MiniBars values={[92, 108, 124.9]} delay={0.45} /> },
              { label: tr(language, "Active subscriptions", "Abonnements actifs"), target: "overview-active", tip: tr(language, "Subscriptions that are currently active.", "Abonnements actuellement actifs."), value: 12, format: num, meta: tr(language, "Currently active", "Actuellement actifs"), tone: "mint" as const, chart: <MiniRing share={0.75} delay={0.45} /> },
              { label: tr(language, "Upcoming payments", "Paiements à venir"), target: "overview-upcoming", tip: tr(language, "Payments scheduled over the next seven days.", "Paiements prévus au cours des sept prochains jours."), value: 48.9, format: (n: number) => new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-GB", { style: "currency", currency: "EUR" }).format(n), meta: tr(language, "Next 7 days", "7 prochains jours"), tone: "lemon" as const, chart: <Spark scope={scope} delay={0.45} /> },
            ].map((item, i) => (
              <motion.article
                key={item.label}
                data-onboarding-target={item.target}
                className={`cb-tile cb-${item.tone} grid min-w-0 gap-3 px-5 pb-4 pt-[18px] max-sm:gap-2 max-sm:p-3.5`}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.27 + i * 0.08 }}
              >
                <h2 className="cb-muted flex items-center gap-1.5 text-[12.5px] font-semibold">{item.label} <InfoDot text={item.tip} /></h2>
                <div className="flex items-end justify-between gap-3">
                  <div className="grid min-w-0 gap-2">
                    <p className="whitespace-nowrap text-[26px] font-semibold leading-[1.1] tracking-[-0.025em] max-sm:text-[22px]">
                      <Count value={item.value} format={item.format} duration={1.3} delay={0.45} />
                    </p>
                    <p className="cb-faint text-[12.5px]">{item.meta}</p>
                  </div>
                  <div className="flex h-11 w-[84px] flex-none items-end justify-end max-sm:hidden" aria-hidden="true">{item.chart}</div>
                </div>
              </motion.article>
            ))}
          </section>

          <AlternativePanel onAdd={onAddSubscription} subscriptions={subscriptions} language={language} />
        </div>
      </div>

      <FeaturesSection i={3} language={language} />
    </div>
  );
}

/* =========================================================================
   Orders
   ========================================================================= */
type OrderTab = "all" | OrderStatus;
const ORDER_TABS: { id: OrderTab; label: string }[] = [
  { id: "all", label: "All" }, { id: "pending", label: "Pending" }, { id: "paid", label: "Paid" },
  { id: "packed", label: "Packed" }, { id: "shipped", label: "Shipped" }, { id: "delivered", label: "Delivered" },
];

function StatusDot({ s }: { s: OrderStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12.5px] font-medium">
      <span className="h-2 w-2 rounded-full" style={{ background: STATUS_DOT[s] }} aria-hidden="true" />
      {STATUS_LABEL[s]}
    </span>
  );
}

function OrdersView({ orders, onOpen }: { orders: Order[]; onOpen: (id: string) => void }) {
  const [tab, setTab] = useState<OrderTab>("all");
  const [ch, setCh] = useState<"all" | Channel>("all");
  const [q, setQ] = useState("");
  const counts = useMemo(() => {
    const c: Partial<Record<OrderTab, number>> = { all: orders.length };
    FLOW.forEach((s) => { c[s] = orders.filter((o) => o.status === s).length; });
    return c;
  }, [orders]);
  const shown = orders.filter((o) =>
    (tab === "all" || o.status === tab) && (ch === "all" || o.channel === ch) &&
    (!q.trim() || `${o.id} ${o.customer} ${o.city}`.toLowerCase().includes(q.trim().toLowerCase().replace(/^#/, ""))));
  const week = orders.filter((o) => o.placed < 7 * 1440);
  const weekRev = week.reduce((s, o) => s + orderTotal(o), 0);
  const stats = [
    { label: "Ready to ship", value: orders.filter((o) => o.status === "packed").length, f: num, meta: "Packed and labelled" },
    { label: "Sales, last 7 days", value: weekRev, f: money, meta: `${week.length} orders` },
    { label: "Average order", value: weekRev / Math.max(1, week.length), f: money2, meta: "Online and in store" },
  ];
  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Order figures" className="grid grid-cols-2 gap-4 max-sm:gap-2.5 xl:grid-cols-3">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            className="cb-pane grid min-w-0 content-start gap-1.5 rounded-[22px] px-5 py-[18px] max-sm:p-4"
            initial={{ opacity: 0, y: 26, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.9, ease: EXPO, delay: 0.1 + i * 0.07 }}
          >
            <p className="cb-muted text-[12.5px] font-semibold">{s.label}</p>
            <p className="text-[26px] font-semibold leading-[1.1] tracking-[-0.025em] max-sm:text-[22px]"><Count value={s.value} format={s.f} duration={1.1} delay={0.3} /></p>
            <p className="cb-faint truncate text-[12.5px]">{s.meta}</p>
          </motion.div>
        ))}
      </section>

      <motion.div className="grid gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}>
        <div className="cb-noscroll -m-[3px] overflow-x-auto p-[3px]">
          <div className="min-w-max">
            <Segmented tabs label="Order status" items={ORDER_TABS} value={tab} onChange={setTab} counts={counts} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Channel">
            {([["all", "All channels"], ["online", "Online"], ["store", "In store"]] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={ch === id}
                onClick={() => setCh(id)}
                className={`h-8 rounded-full px-[13px] text-[12.5px] font-semibold transition-colors ${ch === id ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "cb-muted bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line)] hover:text-[var(--cb-text)]"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="relative ml-auto min-w-0 flex-[1_1_220px] sm:max-w-[320px]">
            <span className="sr-only">Search orders</span>
            <Search size={16} className="cb-faint pointer-events-none absolute left-[13px] top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input className="cb-input rounded-full pl-9 max-md:text-base" placeholder="Order, customer or city" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        </div>
      </motion.div>

      <Land i={4} className="cb-pane overflow-hidden" label="Orders">
        <div className="cb-scroll overflow-x-auto">
          <table className="w-full border-collapse text-[13.5px]">
            <thead>
              <tr className="cb-muted bg-[var(--cb-surface-2)] text-left text-xs">
                <th scope="col" className="whitespace-nowrap border-b border-[var(--cb-line)] py-2.5 pl-5 pr-3.5 font-semibold max-sm:pl-4">Order</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--cb-line)] px-3.5 py-2.5 font-semibold">Customer</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--cb-line)] px-3.5 py-2.5 font-semibold max-md:hidden">Placed</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--cb-line)] px-3.5 py-2.5 font-semibold max-lg:hidden">Channel</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--cb-line)] px-3.5 py-2.5 text-right font-semibold max-md:hidden">Items</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--cb-line)] px-3.5 py-2.5 text-right font-semibold">Total</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--cb-line)] py-2.5 pl-3.5 pr-5 font-semibold max-sm:hidden">Status</th>
              </tr>
            </thead>
            <tbody key={`${tab}-${ch}`}>
              {shown.map((o, i) => (
                <motion.tr
                  key={o.id}
                  tabIndex={0}
                  aria-label={`Order ${o.id}, ${o.customer}, ${STATUS_LABEL[o.status]}`}
                  onClick={() => onOpen(o.id)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(o.id); } }}
                  className="cb-row cursor-pointer border-b border-[var(--cb-line)] last:border-b-0 focus-visible:outline-offset-[-2px]"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: Math.min(i, 10) * 0.035 + 0.1 }}
                >
                  <td className="h-[52px] whitespace-nowrap py-1.5 pl-5 pr-3.5 font-semibold tracking-[.01em] max-sm:pl-4">{o.id}</td>
                  <td className="whitespace-nowrap px-3.5 py-1.5">
                    <span className="flex items-center gap-2.5 leading-[1.3]">
                      <Avatar m={{ initials: initialsOf(o.customer), name: o.customer, hue: o.hue }} size={28} />
                      <span className="min-w-0"><b className="block font-semibold">{o.customer}</b><small className="cb-faint block text-xs">{o.city}</small></span>
                    </span>
                  </td>
                  <td className="cb-muted whitespace-nowrap px-3.5 py-1.5 max-md:hidden">{relTime(o.placed)}</td>
                  <td className="whitespace-nowrap px-3.5 py-1.5 max-lg:hidden">
                    <span className="cb-muted inline-flex items-center gap-1.5">{o.channel === "online" ? <Globe size={15} aria-hidden="true" /> : <Store size={15} aria-hidden="true" />}{o.channel === "online" ? "Online" : "In store"}</span>
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-1.5 text-right max-md:hidden">{itemsOf(o)}</td>
                  <td className="whitespace-nowrap px-3.5 py-1.5 text-right font-semibold">{money2(orderTotal(o))}<span className="block text-left sm:hidden"><StatusDot s={o.status} /></span></td>
                  <td className="whitespace-nowrap py-1.5 pl-3.5 pr-5 max-sm:hidden"><StatusDot s={o.status} /></td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          {!shown.length && (
            <div className="cb-muted grid place-items-center gap-1.5 px-4 py-14 text-center">
              <b className="font-semibold text-[var(--cb-text)]">No orders here</b>
              <span>Try another status or clear the search.</span>
            </div>
          )}
        </div>
      </Land>
    </div>
  );
}

/** A side sheet that floats inside the window, like a drawer card. */
function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!open) return;
    back.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const t = window.setTimeout(() => closeRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { window.clearTimeout(t); window.removeEventListener("keydown", onKey); back.current?.focus(); };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]">
          <motion.div className="absolute inset-0 bg-[rgba(14,24,32,.28)] backdrop-blur-[6px] [.cb[data-theme=dark]_&]:bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === "string" ? title : "Details"}
            className="cb-float absolute bottom-3 right-3 top-3 flex w-[min(460px,calc(100vw-24px))] flex-col overflow-hidden rounded-[28px] max-sm:inset-0 max-sm:w-full max-sm:rounded-none"
            initial={{ x: "105%" }}
            animate={{ x: 0 }}
            exit={{ x: "105%" }}
            transition={{ duration: 0.55, ease: EXPO }}
          >
            <div className="flex items-center gap-2.5 border-b border-[var(--cb-line)] px-[22px] py-5">
              <h2 className="text-[22px] font-bold tracking-[-0.02em]">{title}</h2>
              <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="cb-muted ml-auto grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"><X size={18} aria-hidden="true" /></button>
            </div>
            <div className="cb-scroll grid flex-1 content-start gap-[18px] overflow-y-auto p-[22px]">{children}</div>
            {footer && <div className="flex items-center justify-end gap-2 border-t border-[var(--cb-line)] px-[22px] py-3.5 max-sm:pb-[max(14px,env(safe-area-inset-bottom))]">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function OrderSheet({ order, onClose, onAdvance }: { order: Order | null; onClose: () => void; onAdvance: (id: string) => void }) {
  const [held, setHeld] = useState<Order | null>(order);
  useEffect(() => { if (order) setHeld(order); }, [order]);
  const o = order ?? held;
  const reach = o ? FLOW.indexOf(o.status) : 0;
  const next = o ? FLOW[reach + 1] : undefined;
  return (
    <Sheet
      open={!!order}
      onClose={onClose}
      title={o ? `Order ${o.id}` : "Order"}
      footer={o && (next ? (
        <button type="button" className="cb-btn cb-btn-ink" onClick={() => onAdvance(o.id)}>Mark as {STATUS_LABEL[next].toLowerCase()}</button>
      ) : (
        <button type="button" className="cb-btn cb-btn-ink" onClick={onClose}>Done</button>
      ))}
    >
      {o && (
        <>
          <div className="cb-faint flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px]">
            <StatusDot s={o.status} /><span>Placed {relTime(o.placed)}</span>
            <span className="inline-flex items-center gap-1.5">{o.channel === "online" ? <Globe size={14} aria-hidden="true" /> : <Store size={14} aria-hidden="true" />}{o.channel === "online" ? "Online" : "In store"}</span>
          </div>
          {/* the stepper: its line grows to the current step */}
          <ol className="relative m-0 grid list-none grid-cols-5 p-0" aria-label={`Fulfilment: ${STATUS_LABEL[o.status]}`}>
            <span className="cb-well absolute left-[10%] right-[10%] top-[13px] h-[3px] rounded-full" aria-hidden="true">
              <motion.span className="block h-full origin-left rounded-full bg-[var(--cb-primary)]" initial={{ scaleX: 0 }} animate={{ scaleX: reach / 4 }} transition={{ duration: 0.8, ease: EXPO, delay: 0.25 }} />
            </span>
            {FLOW.map((s, i) => {
              const done = i <= reach;
              return (
                <li key={s} className="relative grid justify-items-center gap-1.5 text-center" aria-current={i === reach ? "step" : undefined}>
                  <motion.span
                    className={`grid h-7 w-7 place-items-center rounded-full text-[11px] font-bold ${done ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "bg-[var(--cb-surface)] shadow-[inset_0_0_0_1.5px_var(--cb-line-2)] cb-faint"}`}
                    initial={false}
                    animate={{ scale: i === reach ? [0.7, 1.12, 1] : 1 }}
                    transition={{ duration: 0.6, ease: BACK, delay: 0.25 + i * 0.08 }}
                  >
                    {done ? <Check size={14} strokeWidth={2.6} aria-hidden="true" /> : i + 1}
                  </motion.span>
                  <span className={`text-[11px] ${i === reach ? "font-semibold" : "cb-faint"}`}>{STATUS_LABEL[s]}</span>
                </li>
              );
            })}
          </ol>
          <section className="grid gap-3 border-t border-[var(--cb-line)] pt-[18px]" aria-label="Items">
            <h3 className="text-[15px] font-semibold">Items</h3>
            <ul className="m-0 grid list-none gap-3 p-0">
              {o.lines.map((l) => (
                <li key={l.name} className="flex items-center gap-3">
                  <span className="cb-thumb h-10 w-10 rounded-xl text-[13px]" style={{ ["--h" as string]: String(l.hue) } as CSSProperties} aria-hidden="true">{initialsOf(l.name)}</span>
                  <span className="min-w-0 flex-1"><b className="block truncate font-semibold">{l.name}</b><small className="cb-faint text-xs">{l.qty} × {money2(l.price)}</small></span>
                  <b className="font-semibold">{money2(l.qty * l.price)}</b>
                </li>
              ))}
            </ul>
            <dl className="m-0 grid gap-1.5 text-[13.5px]">
              <div className="cb-muted flex justify-between"><dt>Subtotal</dt><dd className="m-0">{money2(subtotal(o))}</dd></div>
              <div className="cb-muted flex justify-between"><dt>Shipping</dt><dd className="m-0">{shippingOf(o) ? money2(shippingOf(o)) : "Free"}</dd></div>
              <div className="flex justify-between border-t border-dashed border-[var(--cb-line-2)] pt-2 text-[15px] font-semibold"><dt>Total</dt><dd className="m-0">{money2(orderTotal(o))}</dd></div>
            </dl>
          </section>
          <section className="grid grid-cols-2 gap-3" aria-label="Delivery and payment">
            <div className="cb-well rounded-[14px] p-3.5"><h3 className="cb-faint mb-1 text-xs font-semibold">{o.channel === "store" ? "Pickup" : "Ship to"}</h3><p className="text-[13px]">{o.customer}<br />{o.address}</p></div>
            <div className="cb-well rounded-[14px] p-3.5"><h3 className="cb-faint mb-1 text-xs font-semibold">Payment</h3><p className="text-[13px]">{o.payment}<br /><span className="cb-muted">{o.status === "pending" ? "Authorised, not captured" : "Captured"}</span></p></div>
          </section>
          <section className="grid gap-3 border-t border-[var(--cb-line)] pt-[18px]" aria-label="Activity">
            <h3 className="text-[15px] font-semibold">Activity</h3>
            <ol className="m-0 grid list-none gap-3 p-0">
              <AnimatePresence initial={false}>
                {[...o.history].reverse().map((h) => (
                  <motion.li key={h.status} layout className="flex gap-3" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
                    <span className="mt-1.5 h-2 w-2 flex-none rounded-full" style={{ background: STATUS_DOT[h.status] }} aria-hidden="true" />
                    <span className="grid"><b className="text-[13.5px] font-semibold">{h.status === "pending" ? "Order placed" : `Marked as ${STATUS_LABEL[h.status].toLowerCase()}`}</b><small className="cb-faint text-xs">{relTime(h.ago)} · {h.by}</small></span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ol>
          </section>
        </>
      )}
    </Sheet>
  );
}

/* =========================================================================
   Settings: Profile, Appearance and Notifications in one continuous page.
   Theme changes apply immediately; profile and notification preferences save together.
   ========================================================================= */
type NotifyKey =
  | "renewal_reminders"
  | "trial_ending_reminders"
  | "bill_due_reminders"
  | "price_increase_reminders"
  | "price_decrease_reminders"
  | "cheaper_alternative_reminders";
const NOTIFY: { id: NotifyKey; label: string; desc: string; frLabel: string; frDesc: string }[] = [
  {
    id: "renewal_reminders",
    label: "Upcoming renewals",
    desc: "A reminder when an active subscription is due within the next 3 days.",
    frLabel: "Renouvellements à venir",
    frDesc: "Un rappel lorsqu’un abonnement actif doit être renouvelé dans les 3 prochains jours.",
  },
  {
    id: "trial_ending_reminders",
    label: "Free trials ending",
    desc: "A reminder when a free trial ends within the next 3 days.",
    frLabel: "Fin de période d’essai",
    frDesc: "Un rappel lorsqu’une période d’essai se termine dans les 3 prochains jours.",
  },
  {
    id: "bill_due_reminders",
    label: "Household bills due",
    desc: "A reminder for an active household bill due within the next 3 days.",
    frLabel: "Factures du foyer à payer",
    frDesc: "Un rappel lorsqu’une facture active du foyer arrive à échéance dans les 3 prochains jours.",
  },
  {
    id: "price_increase_reminders",
    label: "Subscription price increases",
    desc: "An alert when an imported bank statement shows a recurring payment above its saved price.",
    frLabel: "Hausse du prix d’un abonnement",
    frDesc: "Une alerte lorsqu’un relevé bancaire importé montre un paiement récurrent supérieur au prix enregistré.",
  },
  {
    id: "price_decrease_reminders",
    label: "Subscription price decreases",
    desc: "An alert when an imported bank statement shows a recurring payment below its saved price.",
    frLabel: "Baisse du prix d’un abonnement",
    frDesc: "Une alerte lorsqu’un relevé bancaire importé montre un paiement récurrent inférieur au prix enregistré.",
  },
  {
    id: "cheaper_alternative_reminders",
    label: "Cheaper offers available",
    desc: "An alert when SubWatch finds a lower-cost public offer for one of your subscriptions.",
    frLabel: "Offres moins chères disponibles",
    frDesc: "Une alerte lorsque SubWatch repère une offre publique moins chère pour l’un de vos abonnements.",
  },
];
const CALM: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface SetDraft {
  notify: Record<NotifyKey, boolean>;
}

function Switch({ on, onChange, label, disabled = false }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`relative inline-flex h-7 w-12 flex-none items-center rounded-full p-[3px] transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-50 ${on ? "bg-[var(--cb-accent)]" : "bg-[var(--cb-line-2)]"}`}
    >
      <motion.span
        aria-hidden="true"
        className="block h-[22px] w-[22px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,.2)]"
        initial={false}
        animate={{ x: on ? 20 : 0 }}
        transition={{ duration: 0.4, ease: CALM }}
      />
    </button>
  );
}

function Stack({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <span className="text-[13px] font-semibold">{label}</span>
      {children}
      {hint ? <small className="cb-faint text-[12px]">{hint}</small> : null}
    </div>
  );
}

/** Light / dark theme cards: a small preview of the app in each theme, a check on the active one. */
function ThemePicker({ value, onChange, language }: { value: CorbelTheme; onChange: (t: CorbelTheme) => void; language: AppLanguage }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const options = [
    { id: "light" as const, label: tr(language, "Light", "Clair"), Icon: Sun },
    { id: "dark" as const, label: tr(language, "Dark", "Sombre"), Icon: Moon },
  ];

  const onKey = (index: number) => (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const direction =
      event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 :
      event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!direction) return;
    event.preventDefault();
    const nextIndex = (index + direction + options.length) % options.length;
    const next = options[nextIndex];
    if (!next) return;
    onChange(next.id);
    refs.current[nextIndex]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={tr(language, "Color theme", "Thème de couleur")}
      className="inline-flex items-center gap-1 rounded-xl border border-[var(--cb-line)] bg-[var(--cb-glass-2)] p-1"
    >
      {options.map(({ id, label, Icon }, index) => {
        const selected = id === value;
        return (
          <button
            key={id}
            ref={(element) => { refs.current[index] = element; }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(id)}
            onKeyDown={onKey(index)}
            className={`inline-flex min-w-[104px] items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-[13px] font-semibold transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cb-accent)] ${selected ? "border-[var(--cb-pill)] bg-[var(--cb-pill)] text-[var(--cb-on-pill)] shadow-sm" : "border-transparent text-[var(--cb-muted)] hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"}`}
          >
            <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
            {label}
            {selected && <Check size={14} strokeWidth={2.5} aria-label={tr(language, "Selected", "Sélectionné")} />}
          </button>
        );
      })}
    </div>
  );
}

function LanguagePicker({ value, onChange, language }: { value: AppLanguage; onChange: (language: AppLanguage) => void; language: AppLanguage }) {
  return (
    <div role="radiogroup" aria-label="Language" className="inline-flex items-center gap-1 rounded-xl border border-[var(--cb-line)] bg-[var(--cb-glass-2)] p-1">
      {([{ id: "en", label: "English" }, { id: "fr", label: "Français" }] as const).map((option) => {
        const selected = value === option.id;
        return (
          <button key={option.id} type="button" role="radio" aria-checked={selected} onClick={() => onChange(option.id)}
            className={`min-w-[112px] rounded-lg border px-4 py-2.5 text-[13px] font-semibold transition-colors duration-200 ${selected ? "border-[var(--cb-pill)] bg-[var(--cb-pill)] text-[var(--cb-on-pill)] shadow-sm" : "border-transparent text-[var(--cb-muted)] hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"}`}>
            {option.label}{selected && <Check size={14} className="ml-1 inline" aria-label={tr(language, "Selected", "Sélectionné")} />}
          </button>
        );
      })}
    </div>
  );
}

function SettingsView({ theme, onTheme, language, onLanguage, user, toast, onAvatarChange, onProfileSave }: {
  theme: CorbelTheme;
  language: AppLanguage;
  onLanguage: (language: AppLanguage) => void;
  onTheme: (t: CorbelTheme, el?: HTMLElement | null) => void;
  user: { id: string; name: string; firstName?: string; lastName?: string; email: string; avatarUrl?: string } | null;
  toast: (t: string) => void;
  onAvatarChange: (file: File) => Promise<unknown>;
  onProfileSave: (input: { firstName: string; lastName: string; email: string }) => Promise<{ emailChangeRequested: boolean }>;
}) {
  const text = (english: string, french: string) => tr(language, english, french);
  const seed = useCallback((): SetDraft => ({
    notify: { ...DEFAULT_NOTIFICATION_PREFERENCES },
  }), []);
  const [saved, setSaved] = useState<SetDraft>(seed);
  const [draft, setDraft] = useState<SetDraft>(seed);
  const [preferencesLoading, setPreferencesLoading] = useState(true);
  const [preferencesSaving, setPreferencesSaving] = useState(false);
  const [preferencesLoadError, setPreferencesLoadError] = useState("");
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const displayName = user?.name?.trim() || "SubWatch user";
  const displayEmail = user?.email?.trim() || "—";
  const initials = initialsOf(displayName) || "U";
  const [profileDraft, setProfileDraft] = useState(() => {
    const parts = displayName.split(/\s+/).filter(Boolean);
    return {
      firstName: user?.firstName ?? parts[0] ?? "",
      lastName: user?.lastName ?? parts.slice(1).join(" "),
      email: user?.email ?? "",
    };
  });
  const [savedProfile, setSavedProfile] = useState(profileDraft);
  const [profileSaving, setProfileSaving] = useState(false);
  const [emailNotice, setEmailNotice] = useState<string | null>(null);
  const profileDirty =
    profileDraft.firstName.trim() !== savedProfile.firstName.trim() ||
    profileDraft.lastName.trim() !== savedProfile.lastName.trim() ||
    profileDraft.email.trim().toLowerCase() !== savedProfile.email.trim().toLowerCase();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarSaving, setAvatarSaving] = useState(false);

  useEffect(() => {
    const parts = (user?.name ?? "").trim().split(/\s+/).filter(Boolean);
    const nextProfile = {
      firstName: user?.firstName ?? parts[0] ?? "",
      lastName: user?.lastName ?? parts.slice(1).join(" "),
      email: user?.email ?? "",
    };
    setProfileDraft(nextProfile);
    setSavedProfile(nextProfile);
    setEmailNotice(null);
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    if (!user?.id) {
      setPreferencesLoading(false);
      return () => { active = false; };
    }

    setPreferencesLoading(true);
    setPreferencesLoadError("");
    void getNotificationPreferences()
      .then((notify) => {
        if (!active) return;
        const next = { notify };
        setDraft(next);
        setSaved(next);
      })
      .catch((error) => {
        if (!active) return;
        setPreferencesLoadError(error instanceof Error
          ? error.message
          : tr(language, "Could not load notification preferences.", "Impossible de charger les préférences de notification."));
      })
      .finally(() => {
        if (active) setPreferencesLoading(false);
      });

    return () => { active = false; };
  }, [user?.id, language]);

  useEffect(() => {
    if (!avatarPreview) return;
    return () => URL.revokeObjectURL(avatarPreview);
  }, [avatarPreview]);

  const handleAvatarChange = async (file: File | undefined) => {
    if (!file) return;
    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      toast(text("Choose a JPG, PNG or WebP image", "Choisissez une image JPG, PNG ou WebP"));
      if (avatarInputRef.current) avatarInputRef.current.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast(text("Profile photos must be 5 MB or less", "La photo ne doit pas dépasser 5 Mo"));
      if (avatarInputRef.current) avatarInputRef.current.value = "";
      return;
    }

    setAvatarPreview(URL.createObjectURL(file));
    setAvatarSaving(true);
    try {
      await onAvatarChange(file);
      setAvatarPreview(null);
      toast(text("Profile photo updated", "Photo de profil mise à jour"));
    } catch (error) {
      setAvatarPreview(null);
      toast(error instanceof Error ? error.message : text("Could not update profile photo", "Impossible de mettre à jour la photo de profil"));
    } finally {
      setAvatarSaving(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  const saveProfile = async () => {
    if (profileSaving) return;
    const nextProfile = {
      firstName: profileDraft.firstName.trim(),
      lastName: profileDraft.lastName.trim(),
      email: profileDraft.email.trim(),
    };
    setProfileSaving(true);
    setEmailNotice(null);
    try {
      const result = await onProfileSave(nextProfile);
      setProfileDraft(nextProfile);
      setSavedProfile(nextProfile);
      if (result.emailChangeRequested) {
        setEmailNotice(text("Your name is saved. Check your current and new email inboxes for Supabase confirmation messages. The new address becomes active after confirmation.", "Votre nom est enregistré. Consultez vos boîtes e-mail actuelle et nouvelle pour confirmer le changement demandé par Supabase."));
        toast(text("Profile saved. Confirm your new email address.", "Profil enregistré. Confirmez votre nouvelle adresse e-mail."));
      } else {
        setEmailNotice(text("Your profile changes are saved to your SubWatch account.", "Les modifications de votre profil sont enregistrées sur votre compte SubWatch."));
        toast(text("Profile updated", "Profil mis à jour"));
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : text("Could not save your profile.", "Impossible d’enregistrer votre profil."));
    } finally {
      setProfileSaving(false);
    }
  };

  const set = <K extends keyof SetDraft>(k: K, v: SetDraft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const save = async () => {
    if (preferencesSaving || preferencesLoading || !dirty) return;
    setPreferencesSaving(true);
    try {
      await saveNotificationPreferences(draft.notify);
      setSaved(draft);
      setPreferencesLoadError("");
      toast(text("Notification preferences saved", "Préférences de notification enregistrées"));
    } catch (error) {
      toast(error instanceof Error
        ? error.message
        : text("Could not save notification preferences.", "Impossible d’enregistrer les préférences de notification."));
    } finally {
      setPreferencesSaving(false);
    }
  };

  const discard = () => {
    setDraft(saved);
    toast(text("Changes discarded", "Modifications annulées"));
  };

  return (
    <div className="w-full py-4 lg:py-6">
      <div className="mx-auto w-full max-w-[960px]">
        <header className="mb-7">
          <h1 className="text-[clamp(27px,3vw,34px)] font-semibold tracking-[-.045em]">{text("Settings", "Paramètres")}</h1>
          <p className="cb-faint mt-1.5 max-w-[480px] text-[13.5px]">{text("Manage your profile, notification preferences and appearance.", "Gérez votre profil, vos notifications et l’apparence de l’application.")}</p>
        </header>

        <div className="grid gap-8 sm:gap-9">
            <section aria-labelledby="settings-profile">
              <header className="flex items-start gap-3.5">
                <span className="grid size-10 flex-none place-items-center rounded-[13px] bg-[var(--cb-glass-2)] text-[var(--cb-muted)]">
                  <UserRound size={18} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div className="min-w-0 pt-0.5">
                  <h2 id="settings-profile" className="text-[16px] font-semibold tracking-[-.02em]">{text("Profile", "Profil")}</h2>
                  <p className="cb-faint mt-0.5 text-[12.5px]">{text("Update the personal details linked to your SubWatch account.", "Mettez à jour les informations personnelles liées à votre compte SubWatch.")}</p>
                </div>
              </header>

              <div className="mt-5 flex flex-wrap items-center gap-4">
                <span className="relative grid size-[68px] flex-none place-items-center overflow-hidden rounded-full bg-[var(--cb-pill)] text-[16px] font-bold tracking-[-.03em] text-[var(--cb-on-pill)] shadow-[0_5px_16px_-9px_rgba(0,0,0,.4)]">
                  {avatarPreview || user?.avatarUrl ? (
                    <img
                      src={avatarPreview ?? user?.avatarUrl ?? ""}
                      alt={text(`Profile photo of ${displayName}`, `Photo de profil de ${displayName}`)}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : initials}
                  {avatarSaving && (
                    <span className="absolute inset-0 grid place-items-center bg-black/45 text-white">
                      <LoaderCircle size={20} className="animate-spin" aria-label={text("Uploading photo", "Envoi de la photo")} />
                    </span>
                  )}
                </span>
                <div className="grid min-w-0 justify-items-start gap-1.5">
                  <span className="text-[13px] font-semibold">{displayName}</span>
                  <span className="cb-faint break-all text-[12px]">{displayEmail}</span>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    aria-label={text("Choose a profile photo", "Choisir une photo de profil")}
                    onChange={(event) => void handleAvatarChange(event.target.files?.[0])}
                  />
                  <button
                    type="button"
                    className="cb-btn cb-btn-ghost mt-1"
                    disabled={avatarSaving}
                    onClick={() => avatarInputRef.current?.click()}
                  >
                    {avatarSaving ? <LoaderCircle size={14} className="mr-1 animate-spin" aria-hidden="true" /> : <Camera size={14} className="mr-1" aria-hidden="true" />}
                    {avatarSaving ? text("Uploading...", "Envoi...") : text("Change photo", "Changer la photo")}
                  </button>
                  <span className="cb-faint text-[10.5px]">{text("JPG, PNG or WebP · Up to 5 MB", "JPG, PNG ou WebP · 5 Mo maximum")}</span>
                </div>
              </div>

              <form
                className="mt-6 grid max-w-[720px] grid-cols-1 gap-4 sm:grid-cols-2"
                onSubmit={(event) => { event.preventDefault(); void saveProfile(); }}
              >
                <Stack label={text("First name", "Prénom")} hint={text("Your first name on your account.", "Votre prénom sur votre compte.")}>
                  <input
                    type="text"
                    name="first-name"
                    autoComplete="given-name"
                    value={profileDraft.firstName}
                    onChange={(event) => setProfileDraft((current) => ({ ...current, firstName: event.target.value }))}
                    required
                    className="cb-input w-full"
                  />
                </Stack>

                <Stack label={text("Last name", "Nom")} hint={text("Your family name.", "Votre nom de famille.")}>
                  <input
                    type="text"
                    name="last-name"
                    autoComplete="family-name"
                    value={profileDraft.lastName}
                    onChange={(event) => setProfileDraft((current) => ({ ...current, lastName: event.target.value }))}
                    className="cb-input w-full"
                  />
                </Stack>

                <div className="sm:col-span-2">
                  <Stack label={text("Email address", "Adresse e-mail")} hint={text("Supabase may ask you to confirm an email change before it becomes active.", "Supabase peut vous demander de confirmer le changement d’adresse avant son activation.")}>
                    <input
                      type="email"
                      name="email"
                      autoComplete="email"
                      value={profileDraft.email}
                      onChange={(event) => setProfileDraft((current) => ({ ...current, email: event.target.value }))}
                      required
                      className="cb-input w-full"
                    />
                  </Stack>
                </div>

                <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="cb-faint text-[11.5px]" aria-live="polite">
                    {profileDirty ? text("You have unsaved profile changes.", "Vos modifications de profil ne sont pas enregistrées.") : text("Your profile is up to date.", "Votre profil est à jour.")}
                  </p>
                  <button
                    type="submit"
                    className="cb-btn cb-btn-ink disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={!profileDirty || profileSaving}
                  >
                    {profileSaving ? <LoaderCircle size={14} className="mr-1 animate-spin" aria-hidden="true" /> : <Check size={14} className="mr-1" aria-hidden="true" />}
                    {profileSaving ? text("Saving...", "Enregistrement...") : text("Save profile", "Enregistrer le profil")}
                  </button>
                </div>
              </form>
              {emailNotice && <p className="cb-faint mt-3 max-w-[720px] text-[12px]" role="status">{emailNotice}</p>}
            </section>

            <div aria-hidden="true" className="h-px bg-[var(--cb-line)]" />

            <section aria-labelledby="settings-notifications">
              <header className="flex items-start gap-3.5">
                <span className="grid size-10 flex-none place-items-center rounded-[13px] bg-[var(--cb-glass-2)] text-[var(--cb-muted)]">
                  <Bell size={18} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div className="min-w-0 pt-0.5">
                  <h2 id="settings-notifications" className="text-[16px] font-semibold tracking-[-.02em]">{text("Notifications", "Notifications")}</h2>
                  <p className="cb-faint mt-0.5 text-[12.5px]">{text("Choose which subscription alerts SubWatch creates. These are in-app notifications.", "Choisissez les alertes d’abonnement générées par SubWatch. Ce sont des notifications dans l’application.")}</p>
                </div>
              </header>

              {preferencesLoading && (
                <p className="cb-faint mt-4 text-[12px]" role="status">
                  {text("Loading your saved notification preferences…", "Chargement de vos préférences de notification…")}
                </p>
              )}
              {preferencesLoadError && (
                <p className="mt-3 text-[12px] text-red-500" role="alert">{preferencesLoadError}</p>
              )}
              <ul className="mt-5 m-0 grid list-none gap-1 p-0">
                {NOTIFY.map((n) => (
                  <li
                    key={n.id}
                    className="group flex items-center justify-between gap-4 rounded-[13px] px-3.5 py-3 transition-colors duration-200 hover:bg-[var(--cb-glass-2)] sm:px-4"
                  >
                    <span className="grid min-w-0 gap-0.5">
                      <b className="text-[13px] font-semibold">{text(n.label, n.frLabel)}</b>
                      <small className="cb-faint text-[11.5px] leading-relaxed">{text(n.desc, n.frDesc)}</small>
                    </span>
                    <Switch
                      on={draft.notify[n.id]}
                      label={text(n.label, n.frLabel)}
                      disabled={preferencesLoading || preferencesSaving}
                      onChange={(value) => set("notify", { ...draft.notify, [n.id]: value })}
                    />
                  </li>
                ))}
              </ul>
            </section>

            <div aria-hidden="true" className="h-px bg-[var(--cb-line)]" />

            <section aria-labelledby="settings-language">
              <header className="mb-4 flex items-start gap-3.5">
                <span className="grid size-10 flex-none place-items-center rounded-[13px] bg-[var(--cb-glass-2)] text-[var(--cb-muted)]">
                  <Globe size={18} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div className="min-w-0 pt-0.5">
                  <h2 id="settings-language" className="text-[15px] font-semibold tracking-[-.02em]">{text("Language", "Langue")}</h2>
                  <p className="cb-faint mt-0.5 text-[12px]">{text("Choose the language used across SubWatch.", "Choisissez la langue utilisée dans SubWatch.")}</p>
                </div>
              </header>
              <LanguagePicker value={language} onChange={onLanguage} language={language} />
            </section>

            <div aria-hidden="true" className="h-px bg-[var(--cb-line)]" />

            <section aria-labelledby="settings-appearance">
              <header className="mb-4">
                <h2 id="settings-appearance" className="text-[15px] font-semibold tracking-[-.02em]">{text("Appearance", "Apparence")}</h2>
                <p className="cb-faint mt-0.5 text-[12px]">{text("Choose your preferred theme.", "Choisissez votre thème préféré.")}</p>
              </header>
              <ThemePicker
                value={theme}
                language={language}
                onChange={(nextTheme) => onTheme(nextTheme, document.activeElement instanceof HTMLElement ? document.activeElement : null)}
              />
            </section>

            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cb-line)] pt-5">
              {dirty && (
                <p className="cb-faint text-[11.5px]">
                  {text("You have unsaved notification changes.", "Vos préférences de notification ne sont pas enregistrées.")}
                </p>
              )}
              <div className="flex items-center justify-end gap-2.5">
                <button type="button" className="cb-btn cb-btn-ghost disabled:cursor-not-allowed disabled:opacity-40" disabled={!dirty || preferencesLoading || preferencesSaving} onClick={discard}>{text("Discard", "Annuler")}</button>
                <button type="button" className="cb-btn cb-btn-ink disabled:cursor-not-allowed disabled:opacity-40" disabled={!dirty || preferencesLoading || preferencesSaving} onClick={() => void save()}>
                  {preferencesSaving ? text("Saving...", "Enregistrement...") : text("Save changes", "Enregistrer les modifications")}
                  {preferencesSaving ? <LoaderCircle size={14} className="ml-1 animate-spin" aria-hidden="true" /> : <Check size={14} className="ml-1" aria-hidden="true" />}
                </button>
              </div>
            </footer>
        </div>
      </div>
    </div>
  );
}

type View =
  | "dashboard" | "orders" | "products" | "customers" | "feedback" | "messages" | "email"
  | "analytics" | "automations" | "integrations" | "workspace" | "settings" | "help";
type FullView = Exclude<View, "dashboard" | "orders" | "settings">;

interface NavItem { id: View; label: string; icon: LucideIcon; full?: boolean }
/** Labels and icons as the template names them. */
const PAGES: Record<View, NavItem> = {
  dashboard: { id: "dashboard", label: "Dashboard", icon: LayoutGrid },
  orders: { id: "orders", label: "Orders", icon: ShoppingCart },
  products: { id: "products", label: "Products", icon: Package, full: true },
  customers: { id: "customers", label: "Customers", icon: Users, full: true },
  feedback: { id: "feedback", label: "Feedback", icon: MessageSquareHeart, full: true },
  messages: { id: "messages", label: "Messages", icon: MessageSquare, full: true },
  email: { id: "email", label: "Email", icon: Mail, full: true },
  analytics: { id: "analytics", label: "Analytics", icon: ChartColumn, full: true },
  automations: { id: "automations", label: "Automations", icon: Zap, full: true },
  integrations: { id: "integrations", label: "Integrations", icon: Plug, full: true },
  workspace: { id: "workspace", label: "Workspace", icon: Kanban, full: true },
  settings: { id: "settings", label: "Settings", icon: Settings },
  help: { id: "help", label: "Help center", icon: CircleHelp, full: true },
};
const isFull = (v: View): v is FullView => PAGES[v].full === true;
const TITLES: Record<View, string> = Object.fromEntries(Object.values(PAGES).map((p) => [p.id, p.label])) as Record<View, string>;

/** The three primary dashboard tabs. */
type TabId = "overview" | "subscriptions" | "calendar";
const TABS: { id: TabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "subscriptions", label: "Subscriptions" },
  { id: "calendar", label: "Calendar" },
];

/** The phone's More sheet: the template's two navs, grouped pages indented under their tab. */
const PHONE_MORE: { id: string; label: string; items: { id: View; sub?: boolean }[] }[] = [
  {
    id: "primary",
    label: "Pages",
    items: [
      { id: "products" }, { id: "customers" }, { id: "feedback", sub: true }, { id: "messages" }, { id: "email", sub: true },
      { id: "analytics" }, { id: "automations" }, { id: "integrations", sub: true },
    ],
  },
  { id: "tools", label: "Settings and help", items: [{ id: "settings" }, { id: "help" }] },
];

/* =========================================================================
   Full-template pages: what each holds, and a skeleton of its layout
   ========================================================================= */
/** Taken from the template's own pages (src/pages/*.ts). */
const FULL: Record<FullView, string[]> = {
  products: [
    "A strip of catalogue figures: stock value at cost, low stock, out of stock and average margin.",
    "Every product as a card or a table row, with search by name or SKU, category and status filters and five sorts.",
    "A product opens a side sheet with its numbers, a stock stepper, a 30-day sales line and its status.",
    "Stock meters show how many days of cover are left at the last 30 days' pace.",
  ],
  customers: [
    "A segment row, All, VIP, Wholesale, New and Subscribers, that also drives the four figures above the table.",
    "Customers, new this month, repeat rate and average lifetime value for the chosen segment.",
    "A table with search by name, email or city, ten sorts, CSV export and Add customer.",
    "A profile for each customer: about, monthly spend, order history, a private note and their conversations.",
  ],
  feedback: [
    "A form with Idea, Problem or Praise, a 1–5 star rating, the area, a message with a live count and an optional screenshot.",
    "Send wakes up once a rating, an area and ten characters are in, then a thank-you check draws itself.",
    "Your feedback lists each note you sent as In review, Planned or Shipped.",
    "Top requests from other shops, which you can upvote.",
  ],
  messages: [
    "Three panes on a wide screen: the inbox, the conversation and the customer.",
    "Threads from website chat, email and Instagram, filtered by all, unread or done.",
    "Quick replies, stars, tags and mark as unread, and the customer types back after you send.",
    "The customer pane shows their contact details, a note and their recent orders.",
  ],
  email: [
    "Subscribers, average open rate, average click rate and email revenue over 30 days.",
    "Newsletter campaigns filtered by Sent, Scheduled and Drafts, with search and New campaign.",
    "A campaign opens a sheet with a rendered preview of the email and its results as two rings.",
    "Drafts can be edited, scheduled, sent or deleted, and any campaign duplicated or test-sent.",
  ],
  analytics: [
    "Revenue, orders, average order value, conversion and returning customers against the period before.",
    "Ranges of 7, 30 and 90 days or 12 months, for all channels, online or in store.",
    "Revenue over time, online vs in store, the conversion funnel and traffic sources.",
    "When people buy, by weekday and hour, and the top products.",
  ],
  automations: [
    "Active automations, runs in 30 days, revenue influenced and conversions at a glance.",
    "A card per automation with an on/off switch, a mini flow preview, runs, conversion and when it was edited.",
    "A builder for each flow: a node graph of triggers, waits, emails, conditions, tags and tasks, edited in place.",
    "Templates to start from, such as Post-purchase thank-you and Win-back after 90 days.",
  ],
  integrations: [
    "A header that counts the connected apps, with a meter and a row of their tiles.",
    "Twelve apps for payments, point of sale, shipping, accounting, marketing and support, with category chips and search.",
    "Connect lists the permissions an app needs, syncs it and flips its card to Connected.",
    "Manage syncs an app now or disconnects it.",
  ],
  workspace: [
    "A board per project, such as Spring Launch and Retail Plan, with its brief, due date and a ring for the share of cards done.",
    "Four columns, To do, In progress, Review and Done: drag cards between them, or move them from a card's menu with the keyboard.",
    "Each card shows its tag, assignee, checklist progress, comments and a due date that turns amber when close and red when late.",
    "Show one teammate's cards, add a card to any column, and open a card to tick off its checklist.",
  ],
  help: [
    "One search box filters the articles and the FAQ as you type, with the matches marked.",
    "Six topic cards, from Getting started to Integrations, and a frequently asked questions accordion.",
    "Contact support and the system status with 90-day uptime bars.",
    "Each article is a readable page with steps, a tip, Was this helpful? and related articles.",
  ],
};

function Blk({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return <div className={`relative min-w-0 rounded-[16px] bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line)] ${className}`}>{children}</div>;
}
function Bone({ className = "" }: { className?: string }) {
  return <span className={`block rounded-full bg-[var(--cb-line-2)] ${className}`} />;
}
/** A darker bone for a figure. */
const VAL = "bg-[color-mix(in_srgb,var(--cb-text)_42%,transparent)]";
const INK = "bg-[var(--cb-pill)]";
const HUES = [210, 35, 190, 120, 45, 330, 160, 12];
const hue = (h: number) => ({ ["--h" as string]: String(h) }) as CSSProperties;

function SkPills({ n, first = 48, w = 64, hideFrom = 99 }: { n: number; first?: number; w?: number; hideFrom?: number }) {
  return (
    <span className="flex gap-1 rounded-full bg-[var(--cb-glass-2)] p-1 shadow-[inset_0_0_0_1px_var(--cb-line)]">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={`h-6 rounded-full ${i === 0 ? INK : "bg-[var(--cb-line)]"} ${i >= hideFrom ? "hidden sm:block" : ""}`} style={{ width: i === 0 ? first : w }} />
      ))}
    </span>
  );
}

function SkStats({ meter = false }: { meter?: boolean }) {
  return (
    <Blk className="grid grid-cols-2 sm:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`grid gap-2 p-3 ${i % 2 ? "border-l border-[var(--cb-line)]" : ""} ${i > 1 ? "border-t border-[var(--cb-line)] sm:border-t-0" : ""} ${i === 2 ? "sm:border-l" : ""}`}>
          <Bone className="h-2 w-3/5" />
          <Bone className={`h-4 w-2/5 ${VAL}`} />
          {meter && i === 3 ? (
            <span className="cb-well h-1.5 overflow-hidden rounded-full"><span className="block h-full w-[62%] rounded-full bg-[var(--cb-c1)]" /></span>
          ) : (
            <Bone className="h-1.5 w-4/5" />
          )}
        </div>
      ))}
    </Blk>
  );
}

function SkSearch({ className = "" }: { className?: string }) {
  return (
    <span className={`flex h-9 items-center gap-2 rounded-full bg-[var(--cb-glass-2)] px-3 shadow-[inset_0_0_0_1px_var(--cb-line-2)] ${className}`}>
      <span className="h-3.5 w-3.5 flex-none rounded-full shadow-[inset_0_0_0_1.5px_var(--cb-line-2)]" />
      <Bone className="h-2 flex-1" />
    </span>
  );
}

function Ring({ v }: { v: number }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 flex-none -rotate-90">
      <circle cx="12" cy="12" r="9" fill="none" strokeWidth="3.5" style={{ stroke: "var(--cb-line)" }} />
      <circle cx="12" cy="12" r="9" fill="none" strokeWidth="3.5" strokeLinecap="round" pathLength={100} strokeDasharray={`${v} 100`} style={{ stroke: "var(--cb-c1)" }} />
    </svg>
  );
}

function ProductsSketch() {
  const show = (i: number) => (i < 4 ? "flex" : i < 6 ? "hidden sm:flex" : "hidden 2xl:flex");
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <SkStats meter />
      <div className="flex items-center gap-2">
        <SkSearch className="w-full max-w-[220px]" />
        <span className="hidden h-9 w-24 rounded-full bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line-2)] sm:block" />
        <span className="hidden h-9 w-24 rounded-full bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line-2)] md:block" />
        <span className="ml-auto flex gap-1 rounded-full bg-[var(--cb-well)] p-1"><span className={`h-7 w-8 rounded-full ${INK}`} /><span className="h-7 w-8 rounded-full" /></span>
      </div>
      <div className="grid flex-1 auto-rows-fr grid-cols-2 gap-2.5 sm:grid-cols-3 2xl:grid-cols-4">
        {HUES.map((h, i) => (
          <Blk key={h} className={`${show(i)} flex-col p-2.5`}>
            <span className="cb-thumb min-h-[52px] w-full flex-1 rounded-[12px]" style={hue(h)} />
            <Bone className="mt-2.5 h-2.5 w-3/4" />
            <span className="mt-2 flex items-center justify-between gap-2"><Bone className={`h-2.5 w-1/3 ${VAL}`} /><Bone className="h-2 w-1/4" /></span>
            <span className="cb-well mt-2.5 h-1.5 overflow-hidden rounded-full">
              <span className="block h-full rounded-full" style={{ width: `${[78, 34, 92, 12, 60, 46, 84, 25][i]}%`, background: i === 3 || i === 7 ? "var(--cb-c4)" : i === 1 ? "var(--cb-c5)" : "var(--cb-c3)" }} />
            </span>
          </Blk>
        ))}
      </div>
    </div>
  );
}

function CustomersSketch() {
  const tags = ["var(--cb-sea-soft)", "var(--cb-warn-soft)", "var(--cb-up-soft)", "var(--cb-primary-soft)"];
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <div className="flex"><SkPills n={5} first={40} w={70} hideFrom={3} /></div>
      <SkStats />
      <Blk className="flex flex-1 flex-col p-3">
        <div className="flex items-center gap-2">
          <Bone className={`h-3 w-28 ${VAL}`} />
          <SkSearch className="ml-auto hidden w-40 sm:flex" />
          <span className="h-9 w-24 rounded-full bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line-2)]" />
        </div>
        <div className="mt-3 grid flex-1 content-evenly gap-2">
          {[206, 162, 12, 181, 330, 45, 120].map((h, i) => (
            <span key={h} className={`flex items-center gap-3 border-t border-[var(--cb-line)] pt-2 ${i > 4 ? "hidden sm:flex" : ""}`}>
              <span className="cb-av h-8 w-8" style={hue(h)} />
              <span className="grid flex-1 gap-1.5"><Bone className="h-2.5 w-2/5" /><Bone className="h-2 w-3/5" /></span>
              <span className="hidden h-5 w-16 rounded-full sm:block" style={{ background: tags[i % 4] }} />
              <Bone className={`h-2.5 w-12 ${VAL}`} />
            </span>
          ))}
        </div>
      </Blk>
    </div>
  );
}

function Stars({ n }: { n: number }) {
  return (
    <span className="flex gap-1">
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className="h-6 w-6">
          <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" strokeWidth="1.6" strokeLinejoin="round" style={{ fill: i < n ? "var(--cb-c5)" : "transparent", stroke: i < n ? "var(--cb-c5)" : "var(--cb-line-2)" }} />
        </svg>
      ))}
    </span>
  );
}

function FeedbackSketch() {
  const status = ["var(--cb-primary-soft)", "var(--cb-warn-soft)", "var(--cb-up-soft)"];
  return (
    <div className="grid flex-1 gap-2.5 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <Blk className="flex flex-col gap-3 p-4">
        <Bone className={`h-3 w-1/3 ${VAL}`} />
        <div className="flex"><SkPills n={3} first={56} w={64} /></div>
        <Stars n={4} />
        <span className="h-9 rounded-[12px] bg-[var(--cb-well)]" />
        <span className="cb-well flex min-h-[96px] flex-1 flex-col justify-between rounded-[12px] p-3">
          <span className="grid gap-2"><Bone className="h-2 w-4/5" /><Bone className="h-2 w-3/5" /></span>
          <Bone className="h-1.5 w-12 self-end" />
        </span>
        <div className="flex items-center gap-2">
          <span className="h-9 w-28 rounded-[12px] border-[1.5px] border-dashed border-[var(--cb-line-2)]" />
          <span className={`ml-auto h-9 w-32 rounded-full ${INK}`} />
        </div>
      </Blk>
      <div className="grid auto-rows-fr gap-2.5">
        <Blk className="flex flex-col p-3.5">
          <Bone className={`h-2.5 w-1/3 ${VAL}`} />
          <div className="mt-2 grid flex-1 content-evenly gap-2">
            {[0, 1, 2].map((i) => (
              <span key={i} className="flex items-center gap-2.5 border-t border-[var(--cb-line)] pt-2">
                <span className="cb-well h-7 w-7 flex-none rounded-full" />
                <span className="grid flex-1 gap-1.5"><Bone className="h-2 w-4/5" /><Bone className="h-1.5 w-2/5" /></span>
                <span className="h-5 w-14 rounded-full" style={{ background: status[i] }} />
              </span>
            ))}
          </div>
        </Blk>
        <Blk className="flex flex-col p-3.5">
          <Bone className={`h-2.5 w-1/3 ${VAL}`} />
          <div className="mt-2 grid flex-1 content-evenly gap-2">
            {[143, 128, 96, 71].map((v, i) => (
              <span key={v} className={`flex items-center gap-2.5 ${i > 2 ? "hidden sm:flex" : ""}`}>
                <span className={`grid h-10 w-10 flex-none place-items-center rounded-[11px] ${i === 0 ? `${INK}` : "cb-well"}`}>
                  <span className={`h-1.5 w-4 rounded-full ${i === 0 ? "bg-[var(--cb-on-pill)] opacity-70" : "bg-[var(--cb-line-2)]"}`} />
                </span>
                <span className="grid flex-1 gap-1.5"><Bone className="h-2 w-11/12" /><Bone className="h-1.5 w-1/3" /></span>
              </span>
            ))}
          </div>
        </Blk>
      </div>
    </div>
  );
}

function MessagesSketch() {
  return (
    <div className="grid flex-1 gap-2.5 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.5fr)] xl:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,0.9fr)]">
      <Blk className="flex flex-col p-2.5">
        <div className="flex items-center justify-between px-1"><Bone className={`h-3 w-14 ${VAL}`} /><span className="h-7 w-7 rounded-full bg-[var(--cb-well)]" /></div>
        <div className="mt-2.5 flex"><SkPills n={3} first={34} w={50} /></div>
        <div className="mt-2 grid flex-1 content-evenly gap-1">
          {[206, 162, 12, 181, 330, 45].map((h, i) => (
            <span key={h} className={`flex items-center gap-2.5 rounded-[12px] p-2 ${i === 0 ? "bg-[var(--cb-primary-soft)]" : ""} ${i > 4 ? "hidden sm:flex" : ""}`}>
              <span className="cb-av h-8 w-8" style={hue(h)} />
              <span className="grid flex-1 gap-1.5"><Bone className={`h-2 w-1/2 ${i < 2 ? VAL : ""}`} /><Bone className="h-1.5 w-4/5" /></span>
              {i < 2 ? <span className="h-2 w-2 flex-none rounded-full bg-[var(--cb-primary)]" /> : <Bone className="h-1.5 w-5" />}
            </span>
          ))}
        </div>
      </Blk>
      <Blk className="hidden flex-col p-3 sm:flex">
        <div className="flex items-center gap-2.5 border-b border-[var(--cb-line)] pb-2.5">
          <span className="cb-av h-9 w-9" style={hue(206)} />
          <span className="grid flex-1 gap-1.5"><Bone className={`h-2.5 w-1/3 ${VAL}`} /><Bone className="h-1.5 w-1/4" /></span>
          <span className="h-7 w-7 rounded-full bg-[var(--cb-well)]" /><span className="h-7 w-7 rounded-full bg-[var(--cb-well)]" />
        </div>
        <div className="flex flex-1 flex-col justify-evenly gap-2 py-3">
          {[[0, 62], [0, 44], [1, 56], [0, 38], [1, 48]].map(([me, w], i) => (
            <span key={i} className={`h-9 rounded-[16px] ${me ? `self-end ${INK} opacity-85` : "cb-well self-start"}`} style={{ width: `${w}%` }} />
          ))}
        </div>
        <div className="flex gap-1.5 pb-2">
          {[70, 88, 64].map((w) => <span key={w} className="h-6 rounded-full shadow-[inset_0_0_0_1px_var(--cb-line-2)]" style={{ width: w }} />)}
        </div>
        <span className="flex h-10 items-center rounded-full bg-[var(--cb-glass-2)] pl-4 pr-1 shadow-[inset_0_0_0_1px_var(--cb-line-2)]">
          <Bone className="h-2 w-1/3" /><span className={`ml-auto h-8 w-8 rounded-full ${INK}`} />
        </span>
      </Blk>
      <Blk className="hidden flex-col items-stretch p-3 xl:flex">
        <span className="cb-av mx-auto mt-1 h-12 w-12" style={hue(206)} />
        <Bone className={`mx-auto mt-2.5 h-2.5 w-1/2 ${VAL}`} />
        <Bone className="mx-auto mt-1.5 h-1.5 w-1/3" />
        <div className="mt-3 grid flex-1 content-evenly gap-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} className={`grid gap-1.5 ${i % 2 ? "" : "border-t border-[var(--cb-line)] pt-2"}`}>
              <Bone className={`h-1.5 ${i % 2 ? "w-4/5" : "w-1/3"}`} />
              {i % 2 ? null : <Bone className="h-2 w-2/3" />}
            </span>
          ))}
        </div>
      </Blk>
    </div>
  );
}

function EmailSketch() {
  const st = ["var(--cb-up-soft)", "var(--cb-up-soft)", "var(--cb-primary-soft)", "var(--cb-well)", "var(--cb-up-soft)", "var(--cb-well)"];
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <SkStats />
      <div className="flex items-center gap-2">
        <SkPills n={4} first={36} w={60} hideFrom={3} />
        <SkSearch className="hidden w-40 md:flex" />
        <span className={`ml-auto h-9 w-28 rounded-full ${INK}`} />
      </div>
      <Blk className="flex flex-1 flex-col p-3">
        <Bone className={`h-3 w-24 ${VAL}`} />
        <div className="mt-2 grid flex-1 content-evenly gap-2">
          {[196, 35, 330, 120, 210, 160].map((h, i) => (
            <span key={h} className={`flex items-center gap-3 border-t border-[var(--cb-line)] pt-2 ${i > 4 ? "hidden sm:flex" : ""}`}>
              <span className="cb-thumb h-9 w-9 rounded-[11px]" style={hue(h)} />
              <span className="grid flex-1 gap-1.5"><Bone className="h-2.5 w-2/5" /><Bone className="h-1.5 w-3/5" /></span>
              <span className="hidden h-5 w-16 rounded-full sm:block" style={{ background: st[i] }} />
              <span className="hidden gap-1.5 md:flex">{i < 2 || i === 4 ? <><Ring v={[48, 41, 0, 0, 52][i] ?? 40} /><Ring v={[12, 9, 0, 0, 14][i] ?? 10} /></> : <span className="h-6 w-[54px]" />}</span>
              <Bone className={`h-2.5 w-12 ${VAL}`} />
            </span>
          ))}
        </div>
      </Blk>
    </div>
  );
}

function AnalyticsSketch() {
  const tones = ["cb-sky", "cb-mint", "cb-lemon", "cb-coral", ""];
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2"><SkPills n={4} first={34} w={38} /><SkPills n={3} first={30} w={50} hideFrom={2} /></div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {tones.map((t, i) => {
          const cls = t ? `cb-tile ${t} relative min-w-0 rounded-[16px]` : "relative min-w-0 rounded-[16px] bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line)]";
          return (
            <div key={i} className={`${cls} p-3 ${i === 4 ? "hidden sm:block" : ""}`}>
              <Bone className="h-2 w-3/5" />
              <Bone className={`mt-2.5 h-4 w-1/2 ${VAL}`} />
              <svg viewBox="0 0 100 24" preserveAspectRatio="none" className="mt-2.5 h-5 w-full">
                <path d={["M0 20 L20 14 L40 16 L60 8 L80 10 L100 3", "M0 16 L20 18 L40 10 L60 12 L80 6 L100 8", "M0 12 L20 10 L40 14 L60 6 L80 8 L100 4", "M0 6 L20 10 L40 8 L60 14 L80 12 L100 16", "M0 18 L20 12 L40 14 L60 9 L80 11 L100 6"][i]} fill="none" strokeWidth={2} vectorEffect="non-scaling-stroke" style={{ stroke: "var(--cb-text)", opacity: 0.55 }} />
              </svg>
            </div>
          );
        })}
      </div>
      <div className="grid flex-1 gap-2.5 sm:grid-cols-3">
        <Blk className="flex flex-col p-3 sm:col-span-2">
          <span className="flex items-center gap-2"><Bone className={`h-2.5 w-1/4 ${VAL}`} /><Bone className="ml-auto h-2 w-16" /></span>
          <svg viewBox="0 0 300 100" preserveAspectRatio="none" className="mt-3 min-h-[100px] w-full flex-1">
            <path d="M0 78 C40 70 60 44 100 52 S160 24 200 36 S260 12 300 20 V100 H0Z" style={{ fill: "var(--cb-hatch-bg)" }} />
            <path d="M0 70 C40 76 70 60 110 66 S170 52 210 58 S270 46 300 50" fill="none" strokeWidth={2} strokeDasharray="5 5" vectorEffect="non-scaling-stroke" style={{ stroke: "var(--cb-line-2)" }} />
            <path d="M0 78 C40 70 60 44 100 52 S160 24 200 36 S260 12 300 20" fill="none" strokeWidth={2.5} vectorEffect="non-scaling-stroke" style={{ stroke: "var(--cb-c1)" }} />
          </svg>
        </Blk>
        <Blk className="hidden place-items-center p-3 sm:grid">
          <svg viewBox="0 0 100 100" className="aspect-square w-[min(72%,170px)] -rotate-90" aria-hidden="true">
            <circle cx="50" cy="50" r="42" pathLength="100" fill="none" stroke="var(--cb-c2)" strokeWidth="16" />
            <circle cx="50" cy="50" r="42" pathLength="100" fill="none" stroke="var(--cb-c1)" strokeWidth="16" strokeDasharray="58 42" />
          </svg>
        </Blk>
      </div>
      <div className="grid flex-1 gap-2.5 sm:grid-cols-3">
        <Blk className="grid content-evenly gap-2 p-3">
          {[100, 64, 38, 21, 12].map((w) => (
            <span key={w} className="flex items-center gap-2">
              <span className="h-4 rounded-[6px] bg-[var(--cb-c1)]" style={{ width: `${w * 0.7}%`, opacity: 0.35 + w / 160 }} />
              <Bone className="h-1.5 w-6" />
            </span>
          ))}
        </Blk>
        <Blk className="hidden content-center p-3 sm:grid">
          <div className="grid grid-cols-8 gap-[3px]">
            {Array.from({ length: 56 }, (_, i) => {
              const l = (i * 37 + (i % 7) * 11) % 5;
              return <span key={i} className="aspect-square rounded-[4px]" style={{ background: `var(--cb-heat-${l})` }} />;
            })}
          </div>
        </Blk>
        <Blk className="hidden content-evenly gap-2 p-3 sm:grid">
          {[210, 35, 190, 120].map((h, i) => (
            <span key={h} className="flex items-center gap-2">
              <span className="cb-thumb h-6 w-6 rounded-[8px]" style={hue(h)} />
              <Bone className="h-2 flex-1" />
              <Bone className={`h-2 w-7 ${i === 0 ? VAL : ""}`} />
            </span>
          ))}
        </Blk>
      </div>
    </div>
  );
}

function AutomationsSketch() {
  const flows = [[0, 1, 2, 1, 2], [0, 2, 1, 3, 2, 4], [0, 1, 2], [0, 2, 1, 2]];
  const node = ["var(--cb-c1)", "var(--cb-c5)", "var(--cb-c2)", "var(--cb-c3)", "var(--cb-c4)"];
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <SkStats />
      <div className="grid flex-1 auto-rows-fr gap-2.5 sm:grid-cols-2">
        {flows.map((f, i) => (
          <Blk key={i} className={`${i > 1 ? "hidden sm:flex" : "flex"} flex-col p-3.5`}>
            <span className="flex items-start gap-2.5">
              <span className="cb-thumb h-9 w-9 rounded-[11px]" style={hue([208, 195, 328, 38][i] ?? 208)} />
              <span className="grid flex-1 gap-1.5 pt-0.5"><Bone className={`h-2.5 w-3/5 ${VAL}`} /><Bone className="h-1.5 w-4/5" /></span>
              <span className={`flex h-5 w-9 flex-none items-center rounded-full p-0.5 ${i === 2 ? "justify-start bg-[var(--cb-line-2)]" : `justify-end ${INK}`}`}>
                <span className={`h-4 w-4 rounded-full ${i === 2 ? "bg-[var(--cb-float)]" : "bg-[var(--cb-on-pill)]"}`} />
              </span>
            </span>
            <span className="flex min-h-[44px] flex-1 items-center py-3">
              {f.map((k, j) => (
                <span key={j} className="contents">
                  {j > 0 ? <span className="h-[2px] flex-1 bg-[var(--cb-line-2)]" /> : null}
                  <span className="h-6 w-6 flex-none rounded-[8px]" style={{ background: `color-mix(in srgb,${node[k] ?? node[0]} ${j === 0 ? 90 : 45}%,transparent)` }} />
                </span>
              ))}
            </span>
            <span className="grid grid-cols-3 gap-2 border-t border-dashed border-[var(--cb-line-2)] pt-2.5">
              {[0, 1, 2].map((c) => <span key={c} className="grid gap-1.5"><Bone className="h-1.5 w-3/4" /><Bone className={`h-2.5 w-1/2 ${VAL}`} /></span>)}
            </span>
          </Blk>
        ))}
      </div>
    </div>
  );
}

function IntegrationsSketch() {
  const show = (i: number) => (i < 3 ? "flex" : i === 3 ? "hidden sm:flex" : "hidden xl:flex");
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <Blk className="flex flex-wrap items-center gap-x-4 gap-y-3 p-3.5">
        <span className="grid gap-1.5"><Bone className={`h-5 w-14 ${VAL}`} /><Bone className="h-1.5 w-20" /></span>
        <span className="cb-well h-2 min-w-[120px] flex-1 overflow-hidden rounded-full"><span className="block h-full w-5/12 rounded-full bg-[var(--cb-c1)]" /></span>
        <span className="flex">
          {[210, 160, 30, 181, 45].map((h, i) => <span key={h} className="cb-thumb -ml-1.5 h-7 w-7 rounded-[9px] shadow-[0_0_0_2px_var(--cb-float)] first:ml-0" style={{ ...hue(h), zIndex: 5 - i }} />)}
        </span>
      </Blk>
      <div className="flex gap-1.5 overflow-hidden">
        {[34, 70, 86, 70, 80, 72, 62].map((w, i) => (
          <span key={i} className={`h-7 flex-none rounded-full ${i === 0 ? INK : "bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line-2)]"} ${i > 3 ? "hidden md:block" : ""}`} style={{ width: w }} />
        ))}
      </div>
      <div className="grid flex-1 auto-rows-fr gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {[210, 160, 30, 140, 181, 350].map((h, i) => {
          const on = i === 0 || i === 1 || i === 4;
          return (
            <Blk key={h} className={`${show(i)} flex-col p-3.5`}>
              <span className="flex items-center gap-2.5">
                <span className="cb-thumb h-10 w-10 rounded-[12px]" style={hue(h)} />
                <span className="grid flex-1 gap-1.5"><Bone className={`h-2.5 w-1/2 ${VAL}`} /><Bone className="h-1.5 w-1/3" /></span>
                {on ? <span className="h-5 w-[72px] rounded-full bg-[var(--cb-up-soft)]" /> : null}
              </span>
              <span className="mt-3 grid flex-1 content-start gap-1.5"><Bone className="h-2 w-full" /><Bone className="h-2 w-2/3" /></span>
              <span className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--cb-line)] pt-2.5">
                <Bone className="h-1.5 w-1/3" />
                <span className={`h-8 w-20 rounded-full ${on ? "bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line-2)]" : INK}`} />
              </span>
            </Blk>
          );
        })}
      </div>
    </div>
  );
}

function HelpSketch() {
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <div className="cb-ocean grid gap-2.5 p-4">
        <Bone className="h-4 w-2/5 bg-[var(--cb-text)] opacity-80" />
        <Bone className="h-2 w-1/2" />
        <span className="mt-1 flex h-10 items-center gap-2 rounded-full bg-white/90 px-3.5 [.cb[data-theme=dark]_&]:bg-white/15">
          <span className="h-3.5 w-3.5 rounded-full shadow-[inset_0_0_0_1.5px_rgba(20,32,42,.35)] [.cb[data-theme=dark]_&]:shadow-[inset_0_0_0_1.5px_rgba(255,255,255,.4)]" />
          <span className="h-2 w-1/3 rounded-full bg-[rgba(20,32,42,.2)] [.cb[data-theme=dark]_&]:bg-white/25" />
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {[208, 30, 45, 190, 160, 330].map((h, i) => (
          <Blk key={h} className={`flex items-center gap-2.5 p-2.5 ${i > 3 ? "max-sm:hidden" : ""}`}>
            <span className="cb-thumb h-8 w-8 rounded-[10px]" style={hue(h)} />
            <span className="grid flex-1 gap-1.5"><Bone className="h-2 w-4/5" /><Bone className="h-1.5 w-1/2" /></span>
          </Blk>
        ))}
      </div>
      <div className="grid flex-1 gap-2.5 sm:grid-cols-3">
        <Blk className="flex flex-col p-3.5 sm:col-span-2">
          <Bone className={`h-2.5 w-1/3 ${VAL}`} />
          <div className="mt-2 grid flex-1 content-evenly gap-2">
            {[78, 64, 84, 58, 70, 62].map((w, i) => (
              <span key={w} className={`flex items-center gap-3 border-t border-[var(--cb-line)] pt-2 ${i > 3 ? "hidden sm:flex" : ""}`}>
                <span className="h-2.5 rounded-full bg-[var(--cb-line-2)]" style={{ width: `${w}%` }} />
                <span className="ml-auto h-6 w-6 flex-none rounded-full bg-[var(--cb-well)]" />
              </span>
            ))}
          </div>
        </Blk>
        <div className="hidden grid-rows-[auto_1fr] gap-2.5 sm:grid">
          <Blk className="grid gap-2 p-3.5">
            <Bone className={`h-2.5 w-1/2 ${VAL}`} />
            <Bone className="h-1.5 w-4/5" />
            <span className={`mt-1 h-8 rounded-full ${INK}`} />
          </Blk>
          <Blk className="flex flex-col p-3.5">
            <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[var(--cb-up)]" /><Bone className="h-2 w-1/2" /></span>
            <div className="mt-3 grid flex-1 content-evenly gap-2.5">
              {[0, 1, 2].map((r) => (
                <span key={r} className="grid gap-1.5">
                  <Bone className="h-1.5 w-1/3" />
                  <span className="flex h-5 gap-[2px]">
                    {Array.from({ length: 24 }, (_, i) => (
                      <span key={i} className="flex-1 rounded-[2px]" style={{ background: (i * 7 + r * 5) % 23 === 4 ? "var(--cb-c5)" : "var(--cb-up)", opacity: 0.75 }} />
                    ))}
                  </span>
                </span>
              ))}
            </div>
          </Blk>
        </div>
      </div>
    </div>
  );
}

const WS_COLS: { dot: string; cards: number; tags: string[] }[] = [
  { dot: "var(--cb-faint)", cards: 3, tags: ["var(--cb-c2)", "var(--cb-c3)", "var(--cb-c5)"] },
  { dot: "var(--cb-primary)", cards: 2, tags: ["var(--cb-c1)", "var(--cb-c4)"] },
  { dot: "var(--cb-c5)", cards: 1, tags: ["var(--cb-c4)"] },
  { dot: "var(--cb-up)", cards: 2, tags: ["var(--cb-faint)", "var(--cb-c3)"] },
];

function WorkspaceSketch() {
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <div className="flex items-center gap-2">
        <SkPills n={2} first={92} w={76} />
      </div>
      <Blk className="flex flex-wrap items-center gap-x-4 gap-y-3 p-3.5">
        <span className="flex min-w-0 flex-[1_1_200px] items-start gap-2.5">
          <span className="mt-1 h-2.5 w-2.5 flex-none rounded-[3px] bg-[var(--cb-c1)]" />
          <span className="grid flex-1 gap-2"><Bone className={`h-2.5 w-4/5 ${VAL}`} /><Bone className="h-1.5 w-2/5" /></span>
        </span>
        <span className="flex items-center gap-3">
          <span className="hidden sm:flex">
            {[206, 162, 12, 181, 330].map((h) => <span key={h} className="cb-thumb -ml-1 h-6 w-6 rounded-full shadow-[0_0_0_2px_var(--cb-surface)] first:ml-0" style={hue(h)} />)}
          </span>
          <Ring v={25} />
          <span className={`h-8 w-24 rounded-full ${INK}`} />
        </span>
      </Blk>
      <div className="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-4">
        {WS_COLS.map((col, ci) => (
          <div key={col.dot} className={`flex min-w-0 flex-col rounded-[16px] bg-[var(--cb-well)] p-1.5 ${ci > 1 ? "hidden sm:flex" : ""}`}>
            <span className="flex h-7 items-center gap-2 px-1.5">
              <span className="h-2 w-2 flex-none rounded-full" style={{ background: col.dot }} />
              <Bone className={`h-2 w-1/2 ${VAL}`} />
              <span className="ml-auto h-4 w-4 rounded-[5px] bg-[var(--cb-line)]" />
            </span>
            <div className="mt-1 grid flex-1 auto-rows-fr gap-1.5">
              {[0, 1, 2].map((r) =>
                r < col.cards ? (
                  <Blk key={r} className="flex flex-col justify-between gap-2 bg-[var(--cb-surface)] p-2.5">
                    <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full" style={{ background: col.tags[r] }} /><Bone className="h-1.5 w-1/4" /></span>
                    <span className="grid gap-1.5"><Bone className="h-2 w-11/12" /><Bone className="h-2 w-3/5" /></span>
                    <span className="h-1 overflow-hidden rounded-full bg-[var(--cb-line)]"><span className="block h-full rounded-full bg-[var(--cb-primary)]" style={{ width: `${[40, 65, 100][(ci + r) % 3]}%` }} /></span>
                    <span className="flex items-center gap-1.5"><span className="cb-thumb h-5 w-5 rounded-full" style={hue(HUES[(ci * 3 + r) % HUES.length] ?? 210)} /><Bone className="h-1.5 w-1/3" /></span>
                  </Blk>
                ) : (
                  <span key={r} className="rounded-[14px] border border-dashed border-[var(--cb-line-2)]" />
                ),
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const SKETCH: Record<FullView, () => ReactNode> = {
  workspace: WorkspaceSketch,
  products: ProductsSketch,
  customers: CustomersSketch,
  feedback: FeedbackSketch,
  messages: MessagesSketch,
  email: EmailSketch,
  analytics: AnalyticsSketch,
  automations: AutomationsSketch,
  integrations: IntegrationsSketch,
  help: HelpSketch,
};

const FULL_FR: Record<FullView, string[]> = {
  products: [
    "Un aperçu du catalogue : valeur du stock au prix d’achat, stock faible, ruptures et marge moyenne.",
    "Chaque produit sous forme de carte ou de ligne, avec recherche par nom ou référence, filtres de catégorie et de statut, et cinq tris.",
    "Une fiche latérale par produit avec ses chiffres, le niveau de stock, les ventes sur 30 jours et son statut.",
    "Les indicateurs de stock montrent le nombre de jours de couverture au rythme des 30 derniers jours.",
  ],
  customers: [
    "Des segments Tous, VIP, Professionnels, Nouveaux et Abonnés, qui déterminent aussi les quatre indicateurs affichés.",
    "Le nombre de clients, les nouveaux clients du mois, le taux de fidélisation et la valeur moyenne d’un client pour le segment choisi.",
    "Un tableau avec recherche par nom, e-mail ou ville, dix tris, export CSV et ajout de client.",
    "Une fiche par client : informations, dépenses mensuelles, historique des commandes, note privée et conversations.",
  ],
  feedback: [
    "Un formulaire avec les catégories Idée, Problème ou Compliment, une note de 1 à 5, la rubrique concernée, un message avec compteur et une capture facultative.",
    "Le bouton d’envoi s’active après la saisie d’une note, d’une rubrique et de dix caractères, puis affiche une confirmation.",
    "Vos retours sont classés : À l’étude, Prévu ou Déployé.",
    "Les demandes les plus populaires des autres boutiques, que vous pouvez soutenir.",
  ],
  messages: [
    "Trois panneaux sur grand écran : la boîte de réception, la conversation et le client.",
    "Les discussions du chat du site, les e-mails et Instagram, filtrés par Tout, Non lus ou Terminés.",
    "Réponses rapides, favoris, étiquettes et possibilité de marquer un message comme non lu ; le client peut répondre après l’envoi.",
    "Le panneau client affiche ses coordonnées, une note et ses commandes récentes.",
  ],
  email: [
    "Abonnés, taux moyen d’ouverture, taux moyen de clic et revenus générés par e-mail sur 30 jours.",
    "Campagnes de newsletter filtrées par Envoyées, Programmées et Brouillons, avec recherche et création de campagne.",
    "Une campagne s’ouvre dans un panneau avec l’aperçu de l’e-mail et deux graphiques de résultats.",
    "Les brouillons peuvent être modifiés, programmés, envoyés ou supprimés ; chaque campagne peut être dupliquée ou envoyée en test.",
  ],
  analytics: [
    "Chiffre d’affaires, commandes, panier moyen, conversion et clients récurrents, comparés à la période précédente.",
    "Périodes de 7, 30 ou 90 jours, ou 12 mois, pour tous les canaux, en ligne ou en boutique.",
    "Évolution du chiffre d’affaires, comparaison en ligne/boutique, entonnoir de conversion et sources de trafic.",
    "Répartition des achats par jour et par heure, ainsi que les produits les plus vendus.",
  ],
  automations: [
    "Automatisations actives, exécutions sur 30 jours, chiffre d’affaires influencé et conversions.",
    "Une carte par automatisation avec interrupteur, aperçu du flux, exécutions, conversions et date de modification.",
    "Un éditeur pour chaque flux : déclencheurs, délais, e-mails, conditions, étiquettes et tâches, modifiables directement.",
    "Des modèles de départ comme Remerciement après achat et Relance après 90 jours.",
  ],
  integrations: [
    "Un en-tête indiquant le nombre d’applications connectées, avec une jauge et leurs cartes.",
    "Douze applications pour les paiements, la caisse, la livraison, la comptabilité, le marketing et l’assistance, avec catégories et recherche.",
    "Le bouton Connecter présente les autorisations nécessaires, lance la synchronisation et indique que l’application est connectée.",
    "Le bouton Gérer permet de synchroniser une application ou de la déconnecter.",
  ],
  workspace: [
    "Un tableau par projet, par exemple Lancement du printemps et Plan boutique, avec résumé, échéance et progression des tâches.",
    "Quatre colonnes : À faire, En cours, À vérifier et Terminé. Déplacez les cartes à la souris ou depuis leur menu au clavier.",
    "Chaque carte affiche son étiquette, son responsable, l’avancement de sa liste, les commentaires et une échéance signalée à l’approche ou en retard.",
    "Affichez les cartes d’un membre, ajoutez une carte à une colonne et ouvrez-la pour cocher sa liste.",
  ],
  help: [
    "Une recherche filtre les articles et la FAQ au fur et à mesure de la saisie, avec les correspondances mises en évidence.",
    "Six catégories, de Premiers pas à Intégrations, ainsi qu’une liste de questions fréquentes.",
    "Contactez l’assistance et consultez l’état du service avec un historique de disponibilité sur 90 jours.",
    "Chaque article est une page lisible avec des étapes, un conseil, la question « Cet article vous a-t-il aidé ? » et des articles associés.",
  ],
};

function LockedView({ id, language }: { id: FullView; language: AppLanguage }) {
  const text = (english: string, french: string) => tr(language, english, french);
  const page = PAGES[id];
  const pageLabel = text(page.label, ({ products: "Produits", customers: "Clients", feedback: "Avis", messages: "Messages", email: "E-mail", analytics: "Analyses", automations: "Automatisations", integrations: "Intégrations", workspace: "Espace de travail", help: "Centre d’aide" } as const)[id]);
  const Icon = page.icon;
  const Sketch = SKETCH[id];
  return (
    <div className="cb-locked">
      <Land i={0} className="cb-pane flex flex-col p-3 sm:p-4" label={text(`${page.label} in the full template`, `${pageLabel} dans le modèle complet`)}>
        <div className="cb-callout relative overflow-hidden rounded-[18px] p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="grid h-10 w-10 flex-none place-items-center rounded-[12px] bg-white/15">
              <Icon size={20} strokeWidth={1.9} aria-hidden="true" />
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[12.5px] font-semibold tracking-[0.01em]">
              <Lock size={14} strokeWidth={2.2} aria-hidden="true" />
              {text("Included in the full Corbel template", "Inclus dans le modèle complet de Corbel")}
            </span>
          </div>
          <h2 className="mt-4 text-[26px] font-semibold leading-[1.12] tracking-[-0.03em] sm:text-[30px]">{text("What this page holds in the full template", "Ce que contient cette page dans le modèle complet")}</h2>
          <p className="mt-2 text-[15px] leading-[1.45] text-white/80">{text(`${page.label} is one of the pages in the complete Corbel app. Here is what it does:`, `${pageLabel} fait partie de l’application Corbel complète. Voici ce que cette page permet de faire :`)}</p>
        </div>
        <ul className="m-0 mt-5 grid list-none gap-3.5 px-1.5 pb-1.5">
          {(language === "fr" ? FULL_FR[id] : FULL[id]).map((pt, i) => (
            <motion.li key={pt} className="flex gap-3 text-[15.5px] font-medium leading-[1.5]" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EXPO, delay: 0.2 + i * 0.06 }}>
              <span aria-hidden="true" className="mt-[8px] h-2.5 w-2.5 flex-none rounded-full bg-[var(--cb-primary)]" />
              {pt}
            </motion.li>
          ))}
        </ul>
      </Land>
      <motion.div
        aria-hidden="true"
        className="cb-pane flex min-h-[440px] min-w-0 flex-col overflow-hidden p-3 sm:p-4"
        initial={{ opacity: 0, y: 26, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.9, ease: EXPO, delay: 0.12 }}
      >
        <div className="cb-sk cb-well pointer-events-none flex flex-1 select-none flex-col rounded-[18px] p-2.5 sm:p-3">
          <Sketch />
        </div>
      </motion.div>
    </div>
  );
}

/* ── The phone's More sheet ────────────────────────────────────────────── */
function MoreSheet({ view, onGo, onClose, triggerRef, language }: { view: View; onGo: (v: View) => void; onClose: () => void; triggerRef: RefObject<HTMLButtonElement | null>; language: AppLanguage }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => { onClose(); triggerRef.current?.focus(); }, [onClose, triggerRef]);
  useEffect(() => {
    (ref.current?.querySelector<HTMLElement>("[aria-current=page]") ?? ref.current?.querySelector<HTMLElement>("[data-sheet-item]"))?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab" || !ref.current) return;
      const els = [...ref.current.querySelectorAll<HTMLElement>("button")];
      const first = els[0], last = els[els.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    const mq = window.matchMedia("(min-width: 1024px)");
    const wide = () => { if (mq.matches) onClose(); };
    document.addEventListener("keydown", onKey);
    mq.addEventListener("change", wide);
    return () => { document.removeEventListener("keydown", onKey); mq.removeEventListener("change", wide); };
  }, [close, onClose]);
  return (
    <>
      <motion.button
        type="button"
        tabIndex={-1}
        aria-label={tr(language, "Close more pages", "Fermer les autres pages")}
        onClick={close}
        className="fixed inset-0 z-[44] cursor-default bg-[rgba(10,16,20,.32)] backdrop-blur-[2px] lg:hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.div
        ref={ref}
        id="cb-more-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={tr(language, "More pages", "Autres pages")}
        className="cb-sidebar-motion cb-float cb-scroll fixed inset-x-3 bottom-[calc(max(12px,env(safe-area-inset-bottom))+68px)] z-[45] mx-auto max-h-[calc(100dvh-110px)] max-w-[380px] overflow-y-auto rounded-[24px] p-2 text-[var(--cb-text)] lg:hidden"
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98, transition: { duration: 0.16 } }}
        transition={{ duration: 0.35, ease: BACK }}
        style={{ transformOrigin: "bottom center" }}
      >
        <div className="flex items-center justify-between px-2.5 pb-0.5 pt-1">
          <p className="text-[15px] font-bold">{tr(language, "More", "Plus")}</p>
          <button type="button" onClick={close} aria-label={tr(language, "Close", "Fermer")} className="cb-muted grid h-9 w-9 place-items-center rounded-full hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {PHONE_MORE.map((g) => (
          <nav key={g.id} aria-labelledby={`cb-more-${g.id}`} className="mt-0.5">
            <p id={`cb-more-${g.id}`} className="cb-faint px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.06em]">{tr(language, g.label, g.id === "tools" ? "Paramètres et aide" : "Pages")}</p>
            <ul className="m-0 grid list-none gap-0.5 p-0">
              {g.items.map(({ id, sub }) => {
                const p = PAGES[id];
                const on = id === view;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      data-sheet-item=""
                      aria-current={on ? "page" : undefined}
                      onClick={() => { onGo(id); close(); }}
                      className={`flex h-11 w-full items-center gap-3 rounded-[14px] pr-3 text-left text-[14.5px] font-semibold transition-colors ${sub ? "pl-9" : "pl-3"} ${on ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "hover:bg-[var(--cb-well)]"}`}
                    >
                      <p.icon size={sub ? 16 : 18} aria-hidden="true" className={on ? "" : "cb-muted"} />
                      {tr(language, p.label, ({ dashboard: "Vue d’ensemble", orders: "Commandes", products: "Produits", customers: "Clients", feedback: "Avis", messages: "Messages", email: "E-mail", analytics: "Analyses", automations: "Automatisations", integrations: "Intégrations", workspace: "Espace de travail", settings: "Paramètres", help: "Centre d’aide" } as const)[id])}
                      {p.full ? <><Lock size={13} strokeWidth={2.2} aria-hidden="true" className="ml-auto opacity-55" /><span className="sr-only">, full template page</span></> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        ))}
      </motion.div>
    </>
  );
}

/* =========================================================================
   The shell
   ========================================================================= */

export default function CorbelDashboard({
  storeName: storeProp = "Banana Sub",
  ownerName: ownerProp = "",
  theme: themeProp = "light",
  className = "",
}: CorbelDashboardProps) {
  const reduce = useReducedMotion();
  const navigate = useNavigate();
  const location = useLocation();
  const onSettingsPath = /\/app\/settings\/?$/.test(location.pathname);
  /* Subscriptions and Calendar are tabs with their own address. */
  const onSubscriptionsPath = /\/app\/subscriptions\/?$/.test(location.pathname);
  const onCalendarPath = /\/app\/calendar\/?$/.test(location.pathname);
  const activeTab: TabId = onSubscriptionsPath ? "subscriptions" : onCalendarPath ? "calendar" : "overview";
  const openTab = (id: TabId) => navigate(id === "overview" ? "/app" : `/app/${id}`);
  const { user, logout, updateAvatar, updateProfile } = useAuth();
  const rootRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const [theme, setTheme] = useState<CorbelTheme>(() => {
    try {
      const saved = window.localStorage.getItem("subwatch-theme");
      return saved === "dark" || saved === "light" ? saved : themeProp;
    } catch {
      return themeProp;
    }
  });
  const { language, setLanguage } = useLanguage();
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.body.dataset.theme = theme;
  }, [theme]);
  /* The authenticated Supabase user is the source of truth for the account name. */
  const [ownerName, setOwnerName] = useState(user?.name?.trim() || ownerProp || "SubWatch user");
  useEffect(() => {
    setOwnerName(user?.name?.trim() || ownerProp || "SubWatch user");
  }, [user?.name, ownerProp]);

  /* `navigate` changes with every page: read it from a ref so changing tab does not restart the guide. */
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  useEffect(() => {
    if (!user?.id) {
      setTourStep(null);
      return;
    }

    const key = `subwatch.guided-tour.v2:${user.id}`;
    try {
      if (window.localStorage.getItem(key) === "completed") {
        setTourStep(null);
        return;
      }
    } catch {
      // Continue with the guide when browser storage is unavailable.
    }

    if (window.location.pathname !== "/app") navigateRef.current("/app", { replace: true });
    setTourStep(0);
  }, [user?.id]);

  const completeProductTour = () => {
    if (user?.id) {
      try { window.localStorage.setItem(`subwatch.guided-tour.v2:${user.id}`, "completed"); }
      catch { /* the guide can still be dismissed when storage is unavailable */ }
    }
    setTourStep(null);
  };

  const openAddSubscription = () => {
    /* Opened from the first step, the form explains itself and the guide waits behind it. */
    const fromGuidedTour = tourStep === 0;
    setBell(false);
    setProfileMenu(false);
    setOnboardingAddFlow(fromGuidedTour);
    if (tourStep !== null && !fromGuidedTour) completeProductTour();
    setAddOpen(true);
  };

  const goToTourStep = (next: number) => {
    openTab(TOUR_STEPS[next]!.page);
    setTourStep(next);
  };

  const advanceProductTour = () => {
    if (tourStep === null) return;
    if (tourStep === 0) return openAddSubscription();
    if (tourStep < TOUR_STEPS.length - 1) return goToTourStep(tourStep + 1);
    completeProductTour();
    /* The plan choice comes once the user has seen what the app does. */
    if (createdInTour.current) navigate("/pricing", { state: { fromOnboarding: true } });
  };
  const [storeName, setStoreName] = useState(storeProp);
  useEffect(() => { setStoreName(storeProp); }, [storeProp]);
  const [view, setView] = useState<View>(onSettingsPath ? "settings" : "dashboard");
  /* the address decides: /app/settings opens Settings, /app leaves it (also on back and forward) */
  useEffect(() => { setView(onSettingsPath ? "settings" : "dashboard"); }, [onSettingsPath]);
  /* Hide the native page scrollbar on Overview without disabling scrolling. */
  useEffect(() => {
    const shouldHide = view === "dashboard";
    if (!shouldHide) return;
    const targets = [document.documentElement, document.body];
    targets.forEach((target) => target.classList.add("cb-overview-scrollbar-hidden"));
    return () => targets.forEach((target) => target.classList.remove("cb-overview-scrollbar-hidden"));
  }, [view]);
  const [orders, setOrders] = useState<Order[]>(SEED_ORDERS);
  const [subscriptions, setSubscriptions] = useState<TrackedSubscription[]>([]);
  const [openOrder, setOpenOrder] = useState<string | null>(null);
  const [bell, setBell] = useState(false);
  const [profileMenu, setProfileMenu] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notificationFilter, setNotificationFilter] = useState<"all" | "subscriptions" | "team">("all");
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const [moreSheet, setMoreSheet] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [onboardingAddFlow, setOnboardingAddFlow] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TrackedSubscription | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [hoverSub, setHoverSub] = useState<{ sub: TrackedSubscription; top: number; left: number; placement: "side" | "above" } | null>(null);
  const [editTarget, setEditTarget] = useState<TrackedSubscription | null>(null);
  const [tourStep, setTourStep] = useState<number | null>(null);
  const createdInTour = useRef(false);
  const [loadingSubs, setLoadingSubs] = useState(true);
  const sheetBtnRef = useRef<HTMLButtonElement | null>(null);
  const addBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeSheet = useCallback(() => setMoreSheet(false), []);
  const closeAdd = useCallback(() => {
    setAddOpen(false);
    setEditTarget(null);
    setOnboardingAddFlow(false);
    /* Once the first subscription is saved, the guide moves on to the pages. */
    if (createdInTour.current) setTourStep((current) => current === 0 ? 1 : current);
  }, []);
  const closeManage = useCallback(() => { setDeleteTarget(null); setConfirmText(""); }, []);
  const openSubMenu = useCallback((sub: TrackedSubscription, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const opensAbove = window.innerWidth < 1024;
    const left = opensAbove
      ? Math.min(Math.max(r.left + r.width / 2, 96), window.innerWidth - 96)
      : r.right;
    setHoverSub({
      sub,
      top: opensAbove ? Math.max(12, r.top - 10) : r.top + r.height / 2,
      left,
      placement: opensAbove ? "above" : "side",
    });
  }, []);


  const toast = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);

  useEffect(() => {
    let active = true;
    if (!user?.id) {
      setSubscriptions([]);
      return () => { active = false; };
    }

    setSubscriptions([]);
    listTrackedSubscriptions()
      .then((rows) => {
        if (!active) return;
        setSubscriptions(rows);
        void ensureCheaperAlternativeNotifications(rows).catch(() => undefined);
      })
      .catch((error) => {
        if (!active) return;
        setSubscriptions([]);
        toast(error instanceof Error ? `${tr(language, "Could not load subscriptions", "Impossible de charger les abonnements")}: ${error.message}` : tr(language, "Could not load subscriptions.", "Impossible de charger les abonnements."));
      })
      .finally(() => { if (active) setLoadingSubs(false); });

    return () => { active = false; };
  }, [user?.id, toast]);

  useEffect(() => {
    if (!user?.id) {
      setNotifications([]);
      return;
    }
    let active = true;
    setLoadingNotifications(true);
    const refresh = async () => {
      await ensureUpcomingRenewalNotifications();
      const rows = await listNotifications();
      if (active) setNotifications(rows);
    };
    void refresh()
      .catch((error) => {
        if (active) toast(error instanceof Error ? error.message : tr(language, "Could not load notifications.", "Impossible de charger les notifications."));
      })
      .finally(() => { if (active) setLoadingNotifications(false); });
    const unsubscribe = subscribeToNotifications(user.id, () => {
      void listNotifications().then((rows) => { if (active) setNotifications(rows); }).catch(() => undefined);
    });
    return () => { active = false; unsubscribe(); };
  }, [user?.id, toast]);

  const handleMarkNotificationRead = useCallback(async (id: string) => {
    const current = notifications.find((item) => item.id === id);
    if (!current || current.read_at) return;
    setNotifications((items) => items.map((item) => item.id === id ? { ...item, read_at: new Date().toISOString() } : item));
    try {
      await markNotificationRead(id);
    } catch (error) {
      setNotifications((items) => items.map((item) => item.id === id ? current : item));
      toast(error instanceof Error ? error.message : tr(language, "Could not update notification.", "Impossible de mettre à jour la notification."));
    }
  }, [notifications, toast]);

  const handleMarkAllNotificationsRead = useCallback(async () => {
    const previous = notifications;
    setNotifications((items) => items.map((item) => ({ ...item, read_at: item.read_at ?? new Date().toISOString() })));
    try {
      await markAllNotificationsRead();
    } catch (error) {
      setNotifications(previous);
      toast(error instanceof Error ? error.message : tr(language, "Could not update notifications.", "Impossible de mettre à jour les notifications."));
    }
  }, [notifications, toast]);

  const handleSetRenewal = useCallback(async (id: string, date: string | null) => {
    try {
      const saved = await updateTrackedSubscriptionRenewal(id, date);
      setSubscriptions((current) => current.map((item) => item.id === id ? saved : item));
      toast(date ? `${tr(language, "Renewal date saved for", "Date de renouvellement enregistrée pour")} ${saved.name}` : `${tr(language, "Renewal date removed for", "Date de renouvellement supprimée pour")} ${saved.name}`);
    } catch (error) {
      toast(error instanceof Error ? `${tr(language, "Could not save the date", "Impossible d’enregistrer la date")}: ${error.message}` : tr(language, "Could not save the date.", "Impossible d’enregistrer la date."));
    }
  }, [toast]);

  const handleSetPeriod = useCallback(async (id: string, dates: { startDate?: string | null; endDate?: string | null }) => {
    try {
      const saved = await updateTrackedSubscriptionPeriod(id, dates);
      setSubscriptions((current) => current.map((item) => item.id === id ? saved : item));
      toast(`${tr(language, "Dates saved for", "Dates enregistrées pour")} ${saved.name}`);
    } catch (error) {
      toast(error instanceof Error ? `${tr(language, "Could not save the date", "Impossible d’enregistrer la date")}: ${error.message}` : tr(language, "Could not save the date.", "Impossible d’enregistrer la date."));
    }
  }, [toast, language]);

  const handleSaveSubscription = useCallback(async (entry: NewTrackedSubscriptionInput) => {
    let result;
    try {
      result = await saveTrackedSubscription(entry);
    } catch (error) {
      if (error instanceof SubscriptionLimitError) {
        const message = error.planKey === "pro"
          ? tr(language, "The Pro plan allows up to 3 managed subscriptions. Upgrade to Premium to manage an unlimited number.", "L’offre Pro permet de gérer jusqu’à 3 abonnements. Passe à Premium pour en gérer un nombre illimité.")
          : tr(language, "The Free plan allows up to 5 managed subscriptions. Remove an existing subscription or choose another plan.", "L’offre Free permet de gérer jusqu’à 5 abonnements. Supprime un abonnement existant ou choisis une autre offre.");
        throw new Error(message);
      }
      throw error;
    }
    setSubscriptions((current) => {
      if (current.some((item) => item.id === result.subscription.id)) {
        return current.map((item) => item.id === result.subscription.id ? result.subscription : item);
      }
      return [...current, result.subscription];
    });
    return { replaced: result.replaced };
  }, [language]);

  const handleGuidedSave = useCallback(async (entry: NewTrackedSubscriptionInput) => {
    const result = await handleSaveSubscription(entry);
    createdInTour.current = true;
    try {
      /* The pricing page recalls the first subscription. */
      window.sessionStorage.setItem(`subwatch.pending-subscription:${user?.id}`, JSON.stringify(entry));
    } catch { /* only a reminder: the subscription is already saved */ }
    return result;
  }, [handleSaveSubscription, user?.id]);

  const handleDeleteSubscription = useCallback(async () => {
    if (!deleteTarget || deleting || confirmText.trim().toLowerCase() !== "confirm") return;
    setDeleting(true);
    try {
      await deleteTrackedSubscription(deleteTarget.id);
      setSubscriptions((current) => current.filter((item) => item.id !== deleteTarget.id));
      toast(`${deleteTarget.name} ${tr(language, "deleted", "supprimé")}`);
      closeManage();
    } catch (error) {
      toast(error instanceof Error ? `${tr(language, "Could not delete", "Impossible de supprimer")}: ${error.message}` : tr(language, "Could not delete this subscription.", "Impossible de supprimer cet abonnement."));
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, deleting, confirmText, toast, closeManage]);

  const go = useCallback((v: View) => {
    setView(v);
    if (v === "settings") navigate("/app/settings");
    else if (onSettingsPath || activeTab !== "overview") navigate("/app");
    setBell(false);
    mainRef.current?.scrollTo({ top: 0 });
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 1023.98px)").matches) {
      const top = rootRef.current?.getBoundingClientRect().top ?? 0;
      if (top < 0) window.scrollBy({ top, behavior: reduce ? "auto" : "smooth" });
    }
  }, [reduce, navigate, onSettingsPath, activeTab]);

  const toggleTheme = (btn: HTMLElement | null) => setThemeTo(theme === "dark" ? "light" : "dark", btn);
  const setThemeTo = (next: CorbelTheme, btn?: HTMLElement | null) => {
    if (next === theme) return;
    const flip = () => {
      if (rootRef.current) rootRef.current.dataset.theme = next;
      document.documentElement.dataset.theme = next;
      document.documentElement.style.colorScheme = next;
      document.body.dataset.theme = next;
      setTheme(next);
      try { window.localStorage.setItem("subwatch-theme", next); } catch { /* storage may be unavailable */ }
    };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (!doc.startViewTransition || reduce || !btn) { flip(); return; }
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    doc.startViewTransition(flip).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 620, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" },
      );
    }).catch(() => { /* the wipe is decoration */ });
  };

  const advance = (id: string) => {
    let label = "";
    setOrders((os) => os.map((o) => {
      if (o.id !== id) return o;
      const next = FLOW[FLOW.indexOf(o.status) + 1];
      if (!next) return o;
      label = STATUS_LABEL[next].toLowerCase();
      return { ...o, status: next, history: [...o.history, { status: next, ago: 0, by: ownerName }] };
    }));
    window.setTimeout(() => { if (label) toast(`Order ${id} marked as ${label}`); }, 0);
  };

  /* close the bell on Esc or an outside click */
  useEffect(() => {
    if (!bell) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setBell(false); };
    const onDown = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest("[data-cb-bell]")) setBell(false); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("pointerdown", onDown); };
  }, [bell]);

  /* close the account menu when clicking outside it or pressing Esc */
  useEffect(() => {
    if (!profileMenu) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setProfileMenu(false); };
    const onDown = (e: PointerEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest("[data-cb-profile]")) {
        setProfileMenu(false);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [profileMenu]);

  const handleLogout = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      toast(error instanceof Error ? error.message : tr(language, "Unable to sign out. Please try again.", "Impossible de vous déconnecter. Réessayez."));
    } finally {
      setIsSigningOut(false);
      setProfileMenu(false);
    }
  };

  const unreadN = notifications.filter((item) => !item.read_at).length;
  const visibleNotifications = notifications.filter((item) => {
    if (notificationFilter === "team") return false;
    if (notificationFilter === "subscriptions") {
      return ["renewal", "trial_ending", "alternative_found"].includes(item.alert_type);
    }
    return true;
  });

  const locked = isFull(view);
  const localizedTabs = TABS.map((item) => ({ ...item, label: tr(language, item.label, ({ overview: "Vue d’ensemble", subscriptions: "Abonnements", calendar: "Calendrier" } as const)[item.id]) }));

  /* phones: the pages that are not on the dock live behind More */
  const dockBtns: { id: string; label: string; icon: LucideIcon; onClick: (el: HTMLButtonElement) => void; current?: boolean; expanded?: boolean; count?: number; bell?: boolean; locked?: boolean; className?: string }[] = [
    { id: "home", label: tr(language, "Home", "Accueil"), icon: House, onClick: () => go("dashboard"), current: view === "dashboard" && activeTab === "overview" },
    { id: "settings", label: tr(language, "Settings", "Paramètres"), icon: Settings, onClick: () => go("settings"), current: view === "settings" },
    { id: "help", label: tr(language, "Help center", "Centre d’aide"), icon: CircleHelp, onClick: () => go("help"), current: view === "help", locked: true },
    { id: "bell", label: tr(language, "Notifications", "Notifications"), icon: Bell, onClick: () => setBell((b) => !b), expanded: bell, bell: true },
    { id: "theme", label: theme === "dark" ? tr(language, "Switch to light theme", "Passer au thème clair") : tr(language, "Switch to dark theme", "Passer au thème sombre"), icon: theme === "dark" ? Sun : Moon, onClick: (el) => toggleTheme(el) },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={rootRef}
        data-theme={theme}
        data-palette="mono"
        className={`cb relative isolate w-full min-w-0 overflow-x-clip lg:h-[100dvh] lg:overflow-hidden ${className}`}
      >
        <style>{STYLE}</style>


        <div className="relative mx-auto flex w-full max-w-[100rem] flex-col lg:h-full">
          {/* the dock: a dark pill at the left edge (lg+), a bar at the bottom below */}
          <div className="cb-sidebar fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 flex justify-center px-3 lg:absolute lg:inset-x-auto lg:bottom-0 lg:left-5 lg:top-0 lg:items-center lg:px-0">
            <div className="relative">
            {/* add a subscription: a button as wide as the dock, right above it (lg+), black in light theme, white in dark */}
            <motion.button
              ref={addBtnRef}
              type="button"
              onClick={openAddSubscription}
              aria-label={tr(language, "Add subscription", "Ajouter un abonnement")}
              data-onboarding-target="add-subscription"
              aria-haspopup="dialog"
              aria-expanded={addOpen}
              className="cb-add absolute left-1/2 bottom-[calc(100%+12px)] grid -translate-x-1/2"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ scale: 1.025, transition: { duration: 0.28, ease: EXPO } }}
              whileTap={{ scale: 0.985, transition: { duration: 0.16, ease: EXPO } }}
              transition={{ duration: 0.7, ease: EXPO, delay: 0.2 }}
            >
              <Plus size={18} strokeWidth={2.2} aria-hidden="true" />
              <span className="cb-tipr">{tr(language, "Add subscription", "Ajouter un abonnement")}</span>
            </motion.button>
            <motion.nav
              aria-label={tr(language, "Workspace and tools", "Espace de travail et outils")}
              data-cb-bell=""
              className="relative flex max-w-full flex-none gap-1 overflow-x-auto rounded-full bg-[var(--cb-dock)] p-1.5 text-[var(--cb-on-dock)] shadow-[0_20px_40px_-18px_rgba(10,20,30,.5)] lg:flex-col lg:overflow-visible lg:p-2 [.cb[data-theme=dark]_&]:shadow-[inset_0_0_0_1px_var(--cb-line),0_20px_40px_-18px_rgba(0,0,0,.6)] [.cb[data-theme=dark]_&]:backdrop-blur-[18px]"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: EXPO, delay: 0.1 }}
            >

              {dockBtns.map((b, i) => (
                <div key={b.id} className="contents">
                  {b.id === "bell" && <span className="mx-1 my-2.5 w-px bg-white/15 lg:mx-2.5 lg:my-1 lg:h-px lg:w-auto" aria-hidden="true" />}
                  <button
                    type="button"
                    
                    onClick={(e) => b.onClick(e.currentTarget)}
                    aria-label={b.count ? `${b.label}, ${b.count} ${tr(language, "open cards", "éléments ouverts")}` : b.locked ? `${b.label}, ${tr(language, "full template page", "page complète du modèle")}` : b.label}
                    aria-current={b.current ? "page" : undefined}
                    aria-expanded={b.bell ? b.expanded : undefined}
                    aria-haspopup={b.bell ? "dialog" : undefined}
                    
                    
                    className="cb-dock-btn"
                  >
                    <motion.span key={b.id === "theme" ? theme : b.id} className="inline-flex" initial={b.id === "theme" ? { opacity: 0, scale: 0.8 } : false} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45, ease: BACK }}>
                      <b.icon size={18} aria-hidden="true" />
                    </motion.span>
                    {b.count ? <span className="absolute right-px top-0.5 h-[18px] min-w-[18px] rounded-full bg-[var(--cb-coral)] px-[5px] text-center text-[11px] font-bold leading-[18px] text-[#14202a]">{b.count}</span> : null}
                    {b.bell && unreadN > 0 && <span className="absolute right-[11px] top-[10px] h-2 w-2 rounded-full bg-[var(--cb-down)] shadow-[0_0_0_2px_var(--cb-dock)]" aria-hidden="true" />}
                    {b.locked && <Lock size={9} strokeWidth={2.6} aria-hidden="true" className="absolute bottom-[8px] right-[8px] opacity-60" />}
                    <span className="cb-tipr">{b.id === "theme" ? tr(language, "Theme", "Thème") : b.label}</span>
                  </button>
                </div>
              ))}

              <span className="mx-1 my-2.5 w-px bg-white/15 lg:mx-2.5 lg:my-1 lg:h-px lg:w-auto" aria-hidden="true" />
{subscriptions.length > 0 && (
                <div
                  role="list"
                  aria-label={tr(language, "Your subscriptions", "Vos abonnements")}
                  className="flex max-h-[min(34dvh,280px)] flex-col items-center gap-1 overflow-y-auto overscroll-contain py-1 max-lg:max-h-none max-lg:flex-row max-lg:overflow-visible lg:flex"
                  onScroll={() => setHoverSub(null)}
                >
                  {subscriptions.map((subscription) => (
                    <div key={subscription.id} role="listitem" className="group relative h-9 w-9 flex-none rounded-xl" title={subscription.name}>
                      <span className="grid h-full w-full place-items-center rounded-xl">
                        <SubscriptionLogo name={subscription.name} className="!h-8 !w-8 !rounded-[10px]" />
                      </span>
                      <button
                        type="button"
                        aria-label={tr(language, `${subscription.name}: more actions`, `${subscription.name} : plus d’actions`)}
                        aria-haspopup="menu"
                        aria-expanded={hoverSub?.sub.id === subscription.id}
                        onClick={(e) => openSubMenu(subscription, e.currentTarget.parentElement ?? e.currentTarget)}
                        className="absolute -right-0.5 -top-0.5 z-10 grid size-[19px] place-items-center rounded-full border border-white/70 bg-[#D1D5DB] text-[#171717] opacity-0 shadow-sm transition-opacity duration-300 ease-out group-hover:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 max-lg:opacity-100"
                      >
                        <MoreHorizontal size={12} strokeWidth={2.8} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <span className="mx-1 my-2.5 w-px bg-white/15 lg:mx-2.5 lg:my-1 lg:h-px lg:w-auto" aria-hidden="true" />
              <div className="relative" data-cb-profile="">
                <button
                  type="button"
                  onClick={() => { setBell(false); setProfileMenu((open) => !open); }}
                  aria-label={tr(language, "Open account menu", "Ouvrir le menu du compte")}
                  aria-expanded={profileMenu}
                  aria-haspopup="menu"
                  className="cb-dock-btn"
                >
                  <span className="grid h-7 w-7 place-items-center overflow-hidden rounded-full bg-white/15 text-[10px] font-bold text-white ring-1 ring-white/25">
                    {user?.avatarUrl ? <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : initialsOf(user?.name || ownerName) || <UserRound size={15} />}
                  </span>
                  <span className="cb-tipr">{tr(language, "Account", "Compte")}</span>
                </button>
                <AnimatePresence>
                  {profileMenu && (
                    <motion.div
                      role="menu"
                      aria-label={tr(language, "Account", "Compte")}
                      className="cb-float absolute bottom-[calc(100%+10px)] left-1/2 z-50 min-w-[210px] -translate-x-1/2 overflow-hidden rounded-[16px] p-1.5 text-[var(--cb-text)] lg:bottom-0 lg:left-[calc(100%+12px)] lg:translate-x-0"
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.18 }}
                    >
                      <div className="border-b border-[var(--cb-line)] px-3 py-2.5">
                        <b className="block truncate text-[13px]">{user?.name || ownerName}</b>
                        <span className="cb-faint block truncate text-[11px]">{user?.email || ""}</span>
                      </div>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        disabled={isSigningOut}
                        className="mt-1 flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-left text-[13px] font-semibold transition-colors hover:bg-[var(--cb-well)] disabled:cursor-wait disabled:opacity-60"
                      >
                        <LogOut size={15} aria-hidden="true" />
                        {isSigningOut ? tr(language, "Signing out…", "Déconnexion…") : tr(language, "Sign out", "Se déconnecter")}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

                            {/* notifications */}
              <AnimatePresence>
                {bell && (
                  <div className="absolute bottom-[calc(100%+10px)] left-1/2 w-[min(360px,calc(100vw-24px))] -translate-x-1/2 lg:bottom-auto lg:left-[calc(100%+14px)] lg:top-1/2 lg:translate-x-0 lg:-translate-y-1/2">
                    <motion.div
                      role="dialog"
                      aria-label={tr(language, "Notifications", "Notifications")}                      className="cb-float overflow-hidden rounded-[22px] text-[var(--cb-text)]"
                      initial={{ opacity: 0, scale: 0.95, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.97, y: 4, transition: { duration: 0.15 } }}
                      transition={{ duration: 0.35, ease: BACK }}
                    >
                      <div className="flex items-center justify-between border-b border-[var(--cb-line)] px-4 py-3.5">
                        <b className="text-sm font-bold">{tr(language, "Notifications", "Notifications")}</b>
                        <button type="button" disabled={unreadN === 0} className="text-[12.5px] font-semibold text-[var(--cb-primary-ink)] hover:underline disabled:opacity-40" onClick={() => void handleMarkAllNotificationsRead()}>{tr(language, "Mark all read", "Tout marquer comme lu")}</button>
                      </div>
                      <div className="flex gap-1 border-b border-[var(--cb-line)] px-3 py-2">
                        {(["all", "subscriptions", "team"] as const).map((filter) => (
                          <button key={filter} type="button" onClick={() => setNotificationFilter(filter)} className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${notificationFilter === filter ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "cb-faint hover:bg-[var(--cb-glass-2)]"}`}>
                            {filter === "all" ? tr(language, "All", "Tout") : filter === "subscriptions" ? tr(language, "Subscriptions", "Abonnements") : tr(language, "Team", "Équipe")}
                          </button>
                        ))}
                      </div>
                      <ul className="m-0 max-h-[min(60vh,420px)] list-none overflow-y-auto p-0">
                        {loadingNotifications && notifications.length === 0 ? (
                          <li className="px-4 py-8 text-center text-[12px] cb-faint">{tr(language, "Loading notifications…", "Chargement des notifications…")}</li>
                        ) : visibleNotifications.length === 0 ? (
                          <li className="px-4 py-8 text-center">
                            <span className="mx-auto mb-2 grid h-9 w-9 place-items-center rounded-full bg-[var(--cb-glass-2)]"><Bell size={16} /></span>
                            <p className="text-[13px] font-semibold">{notificationFilter === "team" ? tr(language, "No team activity yet", "Aucune activité d’équipe pour le moment") : tr(language, "You're all caught up", "Vous êtes à jour")}</p>
                            <p className="cb-faint mt-1 text-[11.5px]">{notificationFilter === "team" ? tr(language, "Team notifications will appear here when workspace activity is available.", "Les notifications d’équipe apparaîtront ici lorsque l’espace de travail sera disponible.") : tr(language, "Important subscription updates will appear here.", "Les mises à jour importantes de vos abonnements apparaîtront ici.")}</p>
                          </li>
                        ) : visibleNotifications.map((n, i) => {
                          const on = !n.read_at;
                          const Icon = notificationIcon(n.alert_type);
                          const notificationCopy = localizeNotification(n, language);
                          return (
                            <motion.li key={n.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(0.16, i * 0.025), duration: 0.3 }}>
                              <button type="button" onClick={() => void handleMarkNotificationRead(n.id)} className={`flex w-full items-start gap-[11px] border-b border-[var(--cb-line)] px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-[var(--cb-glass-2)] ${on ? "bg-[color-mix(in_srgb,var(--cb-primary-soft)_42%,transparent)]" : ""}`}>
                                <span className="cb-well grid h-8 w-8 flex-none place-items-center rounded-full text-[var(--cb-primary)]"><Icon size={16} aria-hidden="true" /></span>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-[13px] font-semibold">{notificationCopy.title}</span>
                                  {notificationCopy.message && <span className="mt-0.5 block text-[12px] leading-5 cb-muted">{notificationCopy.message}</span>}
                                  <small className="cb-faint mt-1 block text-[11px]">{notificationTime(n.created_at)}{on ? ` · ${tr(language, "new", "nouveau")}` : ""}</small>
                                </span>
                                {on && <span className="mt-1.5 h-2 w-2 flex-none rounded-full bg-[var(--cb-primary)]" />}
                              </button>
                            </motion.li>
                          );
                        })}
                      </ul>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </motion.nav>
            </div>
          </div>

          {/* top bar */}
          <motion.header
            className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3.5 px-4 pb-3 pt-4 sm:px-6 lg:grid-cols-[auto_1fr_auto] lg:gap-5 lg:pb-5 lg:pl-1 lg:pr-7 lg:pt-[22px]`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EXPO }}
          >
            <button type="button" onClick={() => go("dashboard")} className="inline-flex min-w-0 items-center justify-center rounded-[14px] text-left self-center" aria-label={`${storeName}: dashboard`}>
              <span className="flex h-[96px] w-[156px] flex-none items-center justify-center overflow-hidden bg-transparent"><Logo className="h-full w-full" /></span>
            </button>
            <div className={`relative min-w-0 justify-self-center ${view === "settings" ? "hidden" : "hidden lg:block"}`}>
              <PillTabs<TabId>
                variant="ink"
                label={tr(language, "Primary", "Navigation principale")}
                value={view === "dashboard" ? activeTab : null}
                onSelect={openTab}
                items={localizedTabs}
              />
            </div>

          </motion.header>

          <main ref={mainRef} className={`cb-scroll ${view === "dashboard" ? "cb-noscroll" : ""} min-w-0 flex-1 px-4 pb-[120px] sm:px-6 lg:overflow-y-auto lg:pb-10 lg:pl-[104px] lg:pr-7 ${locked || view === "settings" ? "lg:flex lg:flex-col" : ""}`}>
            {/* page heading (none on the home screen or in Settings) */}
            {view !== "settings" && view !== "dashboard" && (
              <div className="mb-5 flex min-h-12 w-full flex-wrap items-center gap-x-[clamp(20px,2.4vw,36px)] gap-y-3 max-md:mb-4">
                <RiseTitle key={view} text={tr(language, TITLES[view], ({ dashboard: "Vue d’ensemble", orders: "Commandes", products: "Produits", customers: "Clients", feedback: "Avis", messages: "Messages", email: "E-mail", analytics: "Analyses", automations: "Automatisations", integrations: "Intégrations", workspace: "Espace de travail", settings: "Paramètres", help: "Centre d’aide" } as const)[view])} />
              </div>
            )}

            {view === "dashboard" && (
              <div className="mb-4 flex justify-center lg:hidden">
                <PillTabs<TabId> variant="ink" label={tr(language, "Sections", "Sections")} value={activeTab} onSelect={openTab} items={localizedTabs} />
              </div>
            )}

            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={view === "dashboard" ? activeTab : view} className={locked || view === "settings" ? "flex flex-col lg:flex-1" : undefined} exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}>
                {view === "dashboard" && activeTab === "overview" && <DashboardView onAddSubscription={openAddSubscription} subscriptions={subscriptions} language={language} />}
                {view === "dashboard" && onSubscriptionsPath && <SubscriptionsView language={language} subscriptions={subscriptions} loading={loadingSubs} onAdd={openAddSubscription} onSetRenewal={handleSetRenewal} onEdit={setEditTarget} onDelete={(sub) => { setConfirmText(""); setDeleteTarget(sub); }} />}
                {view === "dashboard" && onCalendarPath && <CalendarView language={language} subscriptions={subscriptions} loading={loadingSubs} onAdd={openAddSubscription} onSetRenewal={handleSetRenewal} onSetPeriod={handleSetPeriod} onEdit={setEditTarget} />}
                {view === "orders" && <OrdersView orders={orders} onOpen={setOpenOrder} />}
                {view === "settings" && (
                  <SettingsView
                    theme={theme}
                    onTheme={setThemeTo}
                    language={language}
                    onLanguage={setLanguage}
                    user={user}
                    toast={toast}
                    onAvatarChange={updateAvatar}
                    onProfileSave={updateProfile}
                  />
                )}
                {isFull(view) && <LockedView id={view} language={language} />}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        <AnimatePresence>
          {moreSheet && <MoreSheet view={view} onGo={go} onClose={closeSheet} triggerRef={sheetBtnRef} language={language} />}
        </AnimatePresence>

        <OrderSheet order={orders.find((o) => o.id === openOrder) ?? null} onClose={() => setOpenOrder(null)} onAdvance={advance} />

        <CorbelAddSubscriptionModal open={addOpen || editTarget !== null} onClose={closeAdd} triggerRef={addBtnRef} onSave={onboardingAddFlow ? handleGuidedSave : handleSaveSubscription} guided={onboardingAddFlow} intro="never" editing={editTarget} language={language} />

        {tourStep !== null && !addOpen && <GuidedProductTour step={tourStep} onNext={advanceProductTour} onLater={() => goToTourStep(1)} onSkip={completeProductTour} finishLabel={createdInTour.current ? tr(language, "Choose my plan", "Choisir mon forfait") : tr(language, "Finish", "Terminer")} locationKey={location.pathname} language={language} />}

        {/* "…" menu next to a subscription icon: edit or delete */}
        <AnimatePresence>
          {hoverSub && (
            <div key="sub-menu-layer" className="cb-sidebar-motion">
              <div className="fixed inset-0 z-[69]" onClick={() => setHoverSub(null)} aria-hidden="true" />
              <motion.div
                role="menu"
                aria-label={hoverSub.sub.name}
                className="cb-float fixed z-[70] grid min-w-[168px] gap-0.5 rounded-[16px] p-1.5"
                style={{ top: hoverSub.top, left: hoverSub.placement === "above" ? hoverSub.left : hoverSub.left + 12, translate: hoverSub.placement === "above" ? "-50% -100%" : "0 -50%" }}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                transition={{ duration: 0.18 }}
                onKeyDown={(e) => { if (e.key === "Escape") setHoverSub(null); }}
              >
                <p className="cb-muted truncate px-2.5 pb-1 pt-1.5 text-[11.5px] font-semibold">{hoverSub.sub.name}</p>
                <button type="button" role="menuitem" autoFocus className="flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 text-left text-[13px] font-semibold transition-colors hover:bg-[var(--cb-well)]" onClick={() => { setEditTarget(hoverSub.sub); setHoverSub(null); }}>
                  <Pencil size={14} aria-hidden="true" />
                  {tr(language, "Edit", "Modifier")}
                </button>
                <button type="button" role="menuitem" className="flex h-9 items-center gap-2.5 rounded-[10px] bg-red-500/10 px-2.5 text-left text-[13px] font-semibold text-red-600 transition-colors hover:bg-red-500/20" onClick={() => { setConfirmText(""); setDeleteTarget(hoverSub.sub); setHoverSub(null); }}>
                  <Trash2 size={14} aria-hidden="true" />
                  {tr(language, "Delete", "Supprimer")}
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* delete a subscription: the word "confirm" must be typed */}
        <AnimatePresence>
          {deleteTarget && (
            <motion.div
              key="delete-subscription"
              className="fixed inset-0 z-[95] grid place-items-center bg-black/40 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              onClick={() => { if (!deleting) closeManage(); }}
              onKeyDown={(e) => { if (e.key === "Escape" && !deleting) closeManage(); }}
            >
              <form
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-sub-title"
                aria-describedby="delete-sub-desc"
                className="cb-float w-full max-w-[360px] rounded-[22px] p-5"
                onClick={(e) => e.stopPropagation()}
                onSubmit={(e) => { e.preventDefault(); void handleDeleteSubscription(); }}
              >
                <div className="flex items-center gap-3">
                  <SubscriptionLogo name={deleteTarget.name} className="h-10 w-10 shrink-0 rounded-[12px]" />
                  <h2 id="delete-sub-title" className="min-w-0 truncate text-[15px] font-semibold">{tr(language, "Delete", "Supprimer")} {deleteTarget.name}?</h2>
                </div>
                <p id="delete-sub-desc" className="cb-muted mt-3 text-[13px] leading-relaxed">
                  {tr(language, "This subscription will be removed from your account. Type", "Cet abonnement sera supprimé de votre compte. Saisissez")} <b className="text-[var(--cb-text)]">{tr(language, "confirm", "confirmer")}</b> {tr(language, "to delete it.", "pour le supprimer.")}
                </p>
                <input
                  autoFocus
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  aria-label={tr(language, "Type confirm to delete", "Saisir confirmer pour supprimer")}
                  placeholder={tr(language, "confirm", "confirmer")}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={deleting}
                  className="cb-input mt-3"
                />
                <div className="mt-5 flex justify-end gap-2">
                  <button type="button" className="cb-btn cb-btn-sm" disabled={deleting} onClick={closeManage}>{tr(language, "Cancel", "Annuler")}</button>
                  <button type="submit" className="cb-btn cb-btn-sm !bg-red-600 !text-white hover:!bg-red-700 disabled:cursor-not-allowed disabled:opacity-40" disabled={deleting || confirmText.trim().toLowerCase() !== "confirm"}>
                    {deleting ? <LoaderCircle size={14} className="animate-spin" aria-hidden="true" /> : <Trash2 size={14} aria-hidden="true" />}
                    {tr(language, "Delete", "Supprimer")}
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* toasts */}
        <div className="pointer-events-none fixed inset-x-3 bottom-[92px] z-[90] grid justify-items-center gap-2 lg:bottom-[18px]" role="status" aria-live="polite">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                layout
                className="pointer-events-auto flex max-w-[min(400px,calc(100vw-36px))] items-center gap-2.5 rounded-full bg-[var(--cb-pill)] py-2.5 pl-2.5 pr-4 text-[13.5px] font-semibold text-[var(--cb-on-pill)] shadow-[var(--cb-shadow-pop)]"
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98, transition: { duration: 0.2 } }}
                transition={{ duration: 0.45, ease: BACK }}
              >
                <span className="grid h-[26px] w-[26px] flex-none place-items-center rounded-full bg-[var(--cb-mint)] text-[#14202a] shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]"><Check size={14} strokeWidth={2.4} aria-hidden="true" /></span>
                {t.text}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}

/**
 * Keeps the original Orders experience isolated from the main dashboard.
 */
export function OrdersContentView({ title = "Orders" }: { title?: string }) {
  const [orders, setOrders] = useState<Order[]>(SEED_ORDERS);
  const [openOrder, setOpenOrder] = useState<string | null>(null);
  const [theme] = useState<CorbelTheme>(() => {
    try {
      const saved = window.localStorage.getItem("subwatch-theme");
      return saved === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });

  const advance = (id: string) => {
    setOrders((current) => current.map((order) => {
      if (order.id !== id) return order;
      const next = FLOW[FLOW.indexOf(order.status) + 1];
      if (!next) return order;
      return {
        ...order,
        status: next,
        history: [...order.history, { status: next, ago: 0, by: "SubWatch" }],
      };
    }));
  };

  const selectedOrder = orders.find((order) => order.id === openOrder) ?? null;

  return (
    <div className="cb relative isolate w-full min-w-0 overflow-x-clip" data-theme={theme}>
      <style>{STYLE}</style>
      <div className="mx-auto flex w-full max-w-[100rem] flex-col gap-5">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.03em] max-sm:text-[23px]">
          {title}
        </h1>
        <OrdersView orders={orders} onOpen={setOpenOrder} />
      </div>
      <OrderSheet
        order={selectedOrder}
        onClose={() => setOpenOrder(null)}
        onAdvance={advance}
      />
    </div>
  );
}
