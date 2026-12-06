import { useEffect, useState } from "react";
import Landing from "./pages/Landing";
import Demo from "./pages/Demo";
import Experience from "./pages/Experience";
import Dashboard from "./pages/Dashboard";
import DisputePacket from "./pages/DisputePacket";

/**
 * Hash-free client router. Routes:
 *   /                    → Landing
 *   /experiences/:id     → Experience (member waiver gate view)
 *   /dashboard/:id       → Dashboard (seller Dispute Defense Command Center)
 *   /dashboard/:id/disputes/:disputeId → DisputePacket (printable evidence packet)
 *
 * BACKEND-OWNED SHELL: the Design Director owns src/client/pages/** and
 * src/client/components/** — the placeholder pages below are minimal stubs
 * so the build works; Design replaces them with the real pages.
 */
export function navigate(path: string) {
  window.history.pushState(null, "", path);
  window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  window.dispatchEvent(new PopStateEvent("popstate"));
}

function usePathname(): string {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const onChange = () => setPath(window.location.pathname);
    window.addEventListener("popstate", onChange);
    return () => window.removeEventListener("popstate", onChange);
  }, []);
  return path;
}

function match(path: string, pattern: string): Record<string, string> | null {
  const pathParts = path.split("/").filter(Boolean);
  const patternParts = pattern.split("/").filter(Boolean);
  if (pathParts.length !== patternParts.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < patternParts.length; i++) {
    const p = patternParts[i];
    if (p.startsWith(":")) params[p.slice(1)] = decodeURIComponent(pathParts[i]);
    else if (p !== pathParts[i]) return null;
  }
  return params;
}

export default function App() {
  const path = usePathname();

  if (path === "/") return <Landing />;

  const exp = match(path, "/experiences/:id");
  if (exp) return <Experience experienceId={exp.id} />;

  if (path === "/demo") return <Demo />;

  const dash = match(path, "/dashboard/:id");
  if (dash) return <Dashboard companyId={dash.id} />;

  const packet = match(path, "/dashboard/:id/disputes/:disputeId");
  if (packet) return <DisputePacket companyId={packet.id} disputeId={packet.disputeId} />;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <main className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-2xl font-semibold">Page not found</h1>
        <p className="mt-2 text-muted">This ChargeShield page does not exist.</p>
        <button
          type="button"
          className="mt-6 rounded-lg bg-emerald px-4 py-2 font-medium text-black"
          onClick={() => navigate("/")}
        >
          Go home
        </button>
      </main>
    </div>
  );
}
