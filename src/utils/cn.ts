import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge class names with conflict resolution so component defaults can be
 * overridden safely (e.g. a Card's background or text colour).
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
