import { AppStateProvider, useAppState } from "./context/AppStateContext";
import { AppShell } from "./components/AppShell";
import { DashboardPage } from "./pages/DashboardPage";
import { ProjectsPage } from "./pages/ProjectsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { CompanyWorkspace } from "./components/CompanyWorkspace";

function Router() {
  const { route, navigate } = useAppState();

  return (
    <AppShell route={route} onNavigate={navigate}>
      {route.name === "dashboard" ? <DashboardPage /> : null}
      {route.name === "projects" ? <ProjectsPage /> : null}
      {route.name === "settings" ? <SettingsPage /> : null}
      {route.name === "workspace" ? (
        <CompanyWorkspace
          companyId={route.companyId}
          onBack={() => navigate({ name: "dashboard" })}
        />
      ) : null}
    </AppShell>
  );
}

function App() {
  return (
    <AppStateProvider>
      <Router />
    </AppStateProvider>
  );
}

export default App;
