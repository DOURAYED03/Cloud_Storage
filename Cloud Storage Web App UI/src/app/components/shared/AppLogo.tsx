declare module "*.png";

import logo from "../../../assets/logo.png";
import { cn } from "../ui/utils";

interface AppLogoProps {
  size?: "sm" | "md" | "lg";
  iconOnly?: boolean;
  className?: string;
}

const HEIGHT = {
  sm: "h-8",
  md: "h-10",
  lg: "h-14",
} as const;

export function AppLogo({ size = "md", iconOnly = false, className }: AppLogoProps) {
  return (
    <img
      src={logo}
      alt="Digital Bundle"
      className={cn(
        "w-auto object-contain shrink-0",
        iconOnly ? "h-8 w-8 object-left object-cover" : HEIGHT[size],
        className,
      )}
    />
  );
}
