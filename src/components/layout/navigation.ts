import { ClipboardCheck, FileUp, Gauge, LineChart, PiggyBank, ReceiptText, RefreshCw, ShieldCheck, Trophy, type LucideIcon } from 'lucide-react'

type Label = readonly [en: string, fr: string]

/** The pages behind the Tools button of the sidebar. */
export const toolSections: { title: Label; items: { label: Label; to: string; icon: LucideIcon }[] }[] = [
  {
    title: ['Money', 'Argent'],
    items: [
      { label: ['Bank import', 'Import bancaire'], to: '/app/import', icon: FileUp },
      { label: ['Bills', 'Factures'], to: '/app/bills', icon: ReceiptText },
      { label: ['Analytics', 'Analyses'], to: '/app/analytics', icon: LineChart },
      { label: ['Savings', 'Économies'], to: '/app/savings', icon: PiggyBank },
      { label: ['Savings report', 'Rapport d’économies'], to: '/app/savings-report', icon: Trophy },
    ],
  },
  {
    title: ['Cancel', 'Résilier'],
    items: [
      { label: ['Cancellation assistant', 'Assistant de résiliation'], to: '/app/cancellation-assistant', icon: ClipboardCheck },
      { label: ['Verified cancellation', 'Résiliation vérifiée'], to: '/app/cancellation-check', icon: ShieldCheck },
    ],
  },
  {
    title: ['Use', 'Utilisation'],
    items: [
      { label: ['Cost per use', 'Coût par utilisation'], to: '/app/usage', icon: Gauge },
      { label: ['Rotation planner', 'Planificateur de rotation'], to: '/app/rotation', icon: RefreshCw },
    ],
  },
]
