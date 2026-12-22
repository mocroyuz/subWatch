import {
  ArrowLeftRight,
  Bell,
  CalendarDays,
  FileUp,
  History,
  ReceiptText,
  Users,
  ClipboardCheck,
  LayoutDashboard,
  LineChart,
  PiggyBank,
  Repeat,
  Settings,
  TrendingUp,
  Database,
  Gauge,
  HandCoins,
  Radar,
  RefreshCw,
  ShieldCheck,
  Trophy,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
}

export interface NavSection {
  title: string
  items: NavItem[]
}

export const navSections: NavSection[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', to: '/app', icon: LayoutDashboard, end: true },
      { label: 'My Subscriptions', to: '/app/subscriptions', icon: Repeat },
      { label: 'Calendar', to: '/app/calendar', icon: CalendarDays },
    ],
  },
  {
    title: 'Intelligence',
    items: [
      { label: 'Price Tracker', to: '/app/price-tracker', icon: TrendingUp },
      { label: 'Price History', to: '/app/price-history', icon: History },
      { label: 'Bank Import', to: '/app/import', icon: FileUp },
      { label: 'Bills', to: '/app/bills', icon: ReceiptText },
      { label: 'Family Sharing', to: '/app/family', icon: Users },
      { label: 'Alternatives', to: '/app/alternatives', icon: ArrowLeftRight },
      { label: 'Savings', to: '/app/savings', icon: PiggyBank },
      { label: 'Cancellation Assistant', to: '/app/cancellation-assistant', icon: ClipboardCheck },
      { label: 'Analytics', to: '/app/analytics', icon: LineChart },
    ],
  },
  {
    title: 'Pro tools',
    items: [
      { label: 'Verified Cancellation', to: '/app/cancellation-check', icon: ShieldCheck },
      { label: 'Cost per Use', to: '/app/usage', icon: Gauge },
      { label: 'Rotation Planner', to: '/app/rotation', icon: RefreshCw },
      { label: 'Price Radar', to: '/app/price-radar', icon: Radar },
      { label: 'Split Costs', to: '/app/split', icon: HandCoins },
      { label: 'Savings Report', to: '/app/savings-report', icon: Trophy },
    ],
  },
  {
    title: 'Settings',
    items: [
      { label: 'Notifications', to: '/app/notifications', icon: Bell },
      { label: 'Settings', to: '/app/settings', icon: Settings },
      { label: 'Your data', to: '/app/data-privacy', icon: Database },
    ],
  },
]
