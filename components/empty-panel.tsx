import type { ReactNode } from "react";
import { History as HistoryIcon, type LucideIcon } from "lucide-react";

/** Centered message with one action: empty lists, errors, sign-in gates. */
export function EmptyPanel({
  title,
  body,
  action,
  icon: Icon = HistoryIcon,
}: {
  title: string;
  body: string;
  action?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center rounded-lg border border-dashed bg-card px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <h1 className="mt-4 text-lg font-semibold text-foreground">{title}</h1>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{body}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
