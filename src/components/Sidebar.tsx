import type { AppRoute } from "../context/AppStateContext";

const linkClass = (active: boolean) =>
  `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
    active
      ? "bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/80"
      : "text-slate-600 hover:bg-white/70 hover:text-slate-900"
  }`;

export function Sidebar({
  route,
  onNavigate,
}: {
  route: AppRoute;
  onNavigate: (r: AppRoute) => void;
}) {
  return (
    <aside className="flex h-full w-64 flex-col border-r border-slate-200/80 bg-gradient-to-b from-slate-50 to-white">
      <div className="px-5 pb-6 pt-8">
        <div className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
          Interview Prep
        </div>
        <div className="mt-1 text-lg font-semibold text-slate-900">Studio</div>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Connect real projects to each role—calmly.
        </p>
      </div>
      <nav className="flex flex-1 flex-col gap-1 px-3">
        <button
          type="button"
          className={linkClass(route.name === "dashboard")}
          onClick={() => onNavigate({ name: "dashboard" })}
        >
          Dashboard
        </button>
        <button
          type="button"
          className={linkClass(route.name === "projects")}
          onClick={() => onNavigate({ name: "projects" })}
        >
          Projects / Background
        </button>
        <button
          type="button"
          className={linkClass(route.name === "settings")}
          onClick={() => onNavigate({ name: "settings" })}
        >
          Settings
        </button>
      </nav>
      <div className="px-5 py-6 text-xs text-slate-500">
        Local-first MVP. Import Project Explainer JSON from Projects.
      </div>
    </aside>
  );
}
