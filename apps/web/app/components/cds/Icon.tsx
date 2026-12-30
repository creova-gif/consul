import React from 'react';
import {
  LayoutDashboard,
  UserCheck,
  BrainCircuit,
  MessagesSquare,
  Building2,
  FlaskConical,
  Target,
  Landmark,
  Layers,
  Scale,
  Flag,
  AlertTriangle,
  CalendarDays,
  FileText,
  Telescope,
  Database,
  TrendingUp,
  Filter,
  CreditCard,
  Presentation,
  PieChart,
  Vault,
  Settings,
  Sparkles,
  ChevronDown,
  Search,
  X,
  Check,
  Loader2,
  Plus,
  ExternalLink,
  ArrowRight,
  ArrowLeft,
  Wallet,
  ScrollText,
  Users,
  KeyRound,
  Github,
  Webhook,
  Cpu,
  Zap,
  RefreshCw,
  Shield,
  ShieldCheck,
  Clock,
  MapPin,
  Send,
  Trash2,
  CheckCircle2,
  XCircle,
  UserPlus,
  Terminal,
  Smartphone,
  Server,
  Mail,
  Rocket,
  Radio,
  Flame,
  TrendingDown,
  DollarSign,
  Save,
  type LucideIcon,
} from 'lucide-react';

/**
 * Consul icon registry — the governed entry point for product iconography.
 *
 * Design contract (docs/design/design-system-spec.md):
 *  - Identity icons are ink (`text-consul-ink` / `text-consul-agent`), never a
 *    semantic hue — hue is reserved for lifecycle state tags.
 *  - One stroke weight (1.5) and one default size (16px) everywhere; pages
 *    should not hand-tune individual glyphs.
 *  - Agent WHO markers use the Sigil monogram component, not these glyphs.
 *
 * Geometry comes from Lucide (ISC-licensed, 24px grid); this module pins the
 * kit's sizing/stroke rules so iconography can't drift per-page.
 */
const REGISTRY = {
  // Domain / navigation
  overview: LayoutDashboard,
  cofounder: UserCheck,
  workforce: BrainCircuit,
  sessions: MessagesSquare,
  orgs: Building2,
  intel: FlaskConical,
  validation: Target,
  covenants: Landmark,
  integrations: Layers,
  decisions: Scale,
  goals: Flag,
  risks: AlertTriangle,
  meetings: CalendarDays,
  documents: FileText,
  research: Telescope,
  memory: Database,
  finance: TrendingUp,
  pipeline: Filter,
  billing: CreditCard,
  dataroom: Presentation,
  captable: PieChart,
  vault: Vault,
  // Chrome / actions
  settings: Settings,
  runtime: Sparkles,
  'chevron-down': ChevronDown,
  search: Search,
  close: X,
  check: Check,
  loader: Loader2,
  plus: Plus,
  external: ExternalLink,
  'arrow-right': ArrowRight,
  'arrow-left': ArrowLeft,
  wallet: Wallet,
  'scroll-text': ScrollText,
  users: Users,
  'key-round': KeyRound,
  github: Github,
  webhook: Webhook,
  cpu: Cpu,
  zap: Zap,
  refresh: RefreshCw,
  shield: Shield,
  'shield-check': ShieldCheck,
  clock: Clock,
  'map-pin': MapPin,
  send: Send,
  trash: Trash2,
  'check-circle': CheckCircle2,
  'x-circle': XCircle,
  'user-plus': UserPlus,
  terminal: Terminal,
  smartphone: Smartphone,
  server: Server,
  mail: Mail,
  rocket: Rocket,
  radio: Radio,
  flame: Flame,
  'trending-down': TrendingDown,
  'dollar-sign': DollarSign,
  regulatory: Scale,
  save: Save,
  alert: AlertTriangle,
} as const satisfies Record<string, LucideIcon>;

export type ConsulIconName = keyof typeof REGISTRY;

interface ConsulIconProps extends React.SVGProps<SVGSVGElement> {
  name: ConsulIconName;
  /** Default 16 — nav rows and inline metadata. Pass 20 for section headers. */
  size?: number;
}

export default function ConsulIcon({ name, size = 16, strokeWidth = 1.5, className = '', ...rest }: ConsulIconProps) {
  const Glyph = REGISTRY[name];
  return <Glyph size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" {...rest} />;
}
