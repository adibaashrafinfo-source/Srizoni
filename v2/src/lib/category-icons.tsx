import { Baby, Briefcase, Car, Dumbbell, Gamepad2, Gem, Gift, Home, Laptop, LayoutGrid, PawPrint, Shirt, ShoppingBasket, Smartphone, Sparkles, Utensils, Watch, Wrench, Book, Camera, Headphones, Lamp, Footprints, Bike, type LucideIcon } from "lucide-react";

/** The icons an admin can give a category. A fixed list keeps the bundle small and a typo from showing nothing. */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  smartphone: Smartphone, laptop: Laptop, headphones: Headphones, camera: Camera, watch: Watch,
  shirt: Shirt, footprints: Footprints, gem: Gem, home: Home, lamp: Lamp, utensils: Utensils, sparkles: Sparkles,
  dumbbell: Dumbbell, bike: Bike, baby: Baby, gamepad: Gamepad2, paw: PawPrint, car: Car, wrench: Wrench,
  briefcase: Briefcase, book: Book, gift: Gift, basket: ShoppingBasket,
};
export const CATEGORY_ICON_NAMES = Object.keys(CATEGORY_ICONS);

export default function CategoryIcon({ name, size = 22, className }: { name: string | null | undefined; size?: number; className?: string }) {
  const Icon = (name && CATEGORY_ICONS[name.toLowerCase()]) || LayoutGrid;
  return <Icon size={size} className={className} aria-hidden="true" />;
}
