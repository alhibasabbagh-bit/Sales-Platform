import {
  ShoppingBag,
  Utensils,
  Rocket,
  Globe,
  GraduationCap,
  Megaphone,
  Video,
  TrendingUp,
  Bot,
  Palette,
  Code2,
  Briefcase,
  Package,
  Shirt,
  Dumbbell,
  QrCode,
  Zap,
  Building2,
  Presentation,
  Link2,
} from 'lucide-react';
import { DemoIconKey, ProjectIconKey } from '../types';

export function ProjectIcon({
  icon,
  className = 'w-5 h-5',
}: {
  icon: ProjectIconKey;
  className?: string;
}) {
  switch (icon) {
    case 'shopping-bag':
      return <ShoppingBag className={className} />;
    case 'utensils':
      return <Utensils className={className} />;
    case 'rocket':
      return <Rocket className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'graduation-cap':
      return <GraduationCap className={className} />;
    case 'megaphone':
      return <Megaphone className={className} />;
    case 'video':
      return <Video className={className} />;
    case 'trending-up':
      return <TrendingUp className={className} />;
    case 'bot':
      return <Bot className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'package':
      return <Package className={className} />;
    case 'briefcase':
    default:
      return <Briefcase className={className} />;
  }
}

export function DemoIcon({
  icon,
  className = 'w-4 h-4',
}: {
  icon: DemoIconKey;
  className?: string;
}) {
  switch (icon) {
    case 'shirt':
      return <Shirt className={className} />;
    case 'dumbbell':
      return <Dumbbell className={className} />;
    case 'qr-code':
      return <QrCode className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'building':
      return <Building2 className={className} />;
    case 'presentation':
      return <Presentation className={className} />;
    case 'link':
    default:
      return <Link2 className={className} />;
  }
}
