import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

// The one panel style: a hairline border on a faint surface, with a single corner radius.
// Use it for side panels and grouped content; feed items sit straight on the page instead.
export const cardClass = "rounded-xl border border-gray-800 bg-gray-900/40";

export const Card = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn(cardClass, className)} {...props} />
);
