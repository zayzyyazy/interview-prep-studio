import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import type { AppRoute } from "../context/AppStateContext";

export function AppShell({
  route,
  onNavigate,
  children,
}: {
  route: AppRoute;
  onNavigate: (r: AppRoute) => void;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full min-h-0 bg-slate-50">
      <Sidebar route={route} onNavigate={onNavigate} />
      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-6 py-8">{children}</div>
      </main>
    </div>
  );
}
