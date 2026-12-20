import {
  ArrowLeftRight,
  Bell,
  CalendarDays,
  LayoutDashboard,
  LineChart,
  PiggyBank,
  Repeat,
  Settings,
  TrendingUp,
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
      { label: 'Overview', to: '/app', icon: LayoutDashboard, end: true },
    ],
  },
  {
    title: 'Manage',
    items: [
      { label: 'Subscriptions', to: '/app/subscriptions', icon: Repeat },
      { label: 'Calendar', to: '/app/calendar', icon: CalendarDays },
    ],
  },
  {
    title: 'Intelligence',
    items: [
      { label: 'Price Tracker', to: '/app/price-tracker', icon: TrendingUp },
      { label: 'Alternatives', to: '/app/alternatives', icon: ArrowLeftRight },
      { label: 'Savings', to: '/app/savings', icon: PiggyBank },
      { label: 'Analytics', to: '/app/analytics', icon: LineChart },
    ],
  },
  {
    title: 'Personal',
    items: [
      { label: 'Notifications', to: '/app/notifications', icon: Bell },
      { label: 'Settings', to: '/app/settings', icon: Settings },
    ],
  },
]
