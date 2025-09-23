import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
  size?: "default" | "sm" | "lg" | "icon";
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
}

export function ThemeToggle({ 
  className, 
  size = "icon", 
  variant = "ghost" 
}: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();

  const isDark = theme === 'dark';

  return (
    <Button
      variant={variant}
      size={size}
      onClick={toggleTheme}
      className={cn(
        "relative transition-all duration-300 glass",
        "hover:shadow-elevated hover:scale-105",
        className
      )}
      title={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
    >
      <div className="relative w-4 h-4">
        {/* Icono del Sol */}
        <Sun 
          className={cn(
            "absolute inset-0 transition-all duration-300 text-pos-warning",
            isDark 
              ? "scale-0 opacity-0 rotate-90" 
              : "scale-100 opacity-100 rotate-0"
          )} 
        />
        
        {/* Icono de la Luna */}
        <Moon 
          className={cn(
            "absolute inset-0 transition-all duration-300 text-pos-info",
            isDark 
              ? "scale-100 opacity-100 rotate-0" 
              : "scale-0 opacity-0 -rotate-90"
          )} 
        />
      </div>
    </Button>
  );
}