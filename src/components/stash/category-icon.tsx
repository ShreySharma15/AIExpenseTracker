import {
  Car,
  Clapperboard,
  GraduationCap,
  HeartPulse,
  House,
  MoreHorizontal,
  Plane,
  Repeat,
  ShoppingBag,
  ShoppingBasket,
  Sparkles,
  Utensils,
  Users,
  Zap,
} from "lucide-react";
const icons = {
  utensils: Utensils,
  car: Car,
  basket: ShoppingBasket,
  zap: Zap,
  bag: ShoppingBag,
  heart: HeartPulse,
  house: House,
  film: Clapperboard,
  repeat: Repeat,
  education: GraduationCap,
  sparkles: Sparkles,
  plane: Plane,
  users: Users,
  other: MoreHorizontal,
};
const defaults: Record<string, keyof typeof icons> = {
  Food: "utensils",
  Transport: "car",
  Groceries: "basket",
  Utilities: "zap",
  Shopping: "bag",
  Health: "heart",
  "Rent & Housing": "house",
  Flat: "house",
  Entertainment: "film",
  Subscriptions: "repeat",
  Education: "education",
  "Personal Care": "sparkles",
  Travel: "plane",
};
const tones: Record<string, string> = {
  utensils: "mint",
  basket: "mint",
  car: "gold",
  zap: "gold",
  bag: "rose",
  heart: "rose",
  house: "blue",
  film: "violet",
  repeat: "violet",
  education: "blue",
  sparkles: "rose",
  plane: "peach",
  users: "violet",
  other: "blue",
};
export const iconChoices = Object.keys(icons);
export const colorChoices = [
  "blue",
  "mint",
  "peach",
  "violet",
  "gold",
  "rose",
] as const;
export function CategoryIcon({
  name,
  icon,
  color,
}: {
  name: string;
  icon?: string | null;
  color?: string | null;
}) {
  const Icon =
    icons[icon as keyof typeof icons] ?? icons[defaults[name] ?? "other"];
  return (
    <span
      className={`category-icon tone-${colorChoices.includes(color as (typeof colorChoices)[number]) ? color : (tones[icon ?? defaults[name] ?? "other"] ?? "blue")}`}
    >
      <Icon size={21} aria-hidden="true" />
    </span>
  );
}
