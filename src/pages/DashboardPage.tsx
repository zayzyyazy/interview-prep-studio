import { useMemo, useState } from "react";
import { useAppState, useFilteredCompanies } from "../context/AppStateContext";
import { FilterBar } from "../components/FilterBar";
import { CompanyCard } from "../components/CompanyCard";
import { CompanyForm } from "../components/CompanyForm";
import { EmptyState } from "../components/EmptyState";

export function DashboardPage() {
  const {
    data,
    navigate,
    dashboardFilter,
    setDashboardFilter,
    dashboardSort,
    setDashboardSort,
    createCompany,
  } = useAppState();
  const companies = useFilteredCompanies();
  const [formOpen, setFormOpen] = useState(false);

  const metrics = useMemo(() => {
    const map = new Map<
      string,
      {
        important: number;
        polished: number;
        top: typeof data.recommendations;
        hasProjectRecommendations: boolean;
      }
    >();
    for (const c of data.companies) {
      const qs = data.questions.filter((q) => q.companyPrepId === c.id);
      const important = qs.filter(
        (q) => q.importance === "high" || q.importance === "medium",
      ).length;
      const polished = qs.filter((q) => q.status === "polished").length;
      const top = data.recommendations
        .filter((r) => r.companyPrepId === c.id)
        .sort((a, b) => b.relevanceScore - a.relevanceScore)
        .slice(0, 2);
      const hasProjectRecommendations = data.recommendations.some(
        (r) => r.companyPrepId === c.id,
      );
      map.set(c.id, { important, polished, top, hasProjectRecommendations });
    }
    return map;
  }, [data.companies, data.questions, data.recommendations]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
            Each card is one interview target. Your real projects power the recommendations—keep
            snapshots updated in{" "}
            <span className="font-medium text-slate-800">Projects / Background</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          New company prep
        </button>
      </div>

      <FilterBar
        active={dashboardFilter}
        onChange={setDashboardFilter}
        sort={dashboardSort}
        onSortChange={setDashboardSort}
      />

      {companies.length === 0 ? (
        <EmptyState
          title="No companies match this filter"
          description="Try switching the filter to All, or create a new prep card."
          action={
            <button
              type="button"
              onClick={() => setDashboardFilter("all")}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              Show all
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {companies.map((c) => {
            const m = metrics.get(c.id)!;
            return (
              <CompanyCard
                key={c.id}
                company={c}
                importantCount={m.important}
                polishedCount={m.polished}
                hasProjectRecommendations={m.hasProjectRecommendations}
                topProjects={m.top.map((rec) => ({
                  recommendation: rec,
                  snapshot: data.projectSnapshots.find((p) => p.id === rec.projectId),
                }))}
                onOpen={() => navigate({ name: "workspace", companyId: c.id })}
              />
            );
          })}
        </div>
      )}

      <CompanyForm
        open={formOpen}
        mode="create"
        onClose={() => setFormOpen(false)}
        onSubmit={(values) => createCompany(values)}
      />
    </div>
  );
}
