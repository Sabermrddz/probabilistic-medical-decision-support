import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Build a typed record from a readonly list of keys. */
export function fromIds<K extends string, V>(ids: readonly K[], fn: (id: K) => V): Record<K, V> {
  return Object.fromEntries(ids.map((id) => [id, fn(id)])) as Record<K, V>;
}
