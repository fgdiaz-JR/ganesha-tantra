"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { apiJson, apiRequest, ApiClientError } from "@/lib/api/client";
import { useRouter } from "next/navigation";
import { AccessibleDialog } from "@/components/AccessibleDialog";

type Report = {
  id: string;
  reporter_id: string;
  target_type: "profile" | "service" | "message" | "rating";
  target_id: string;
  reason: string;
  details: string | null;
  status: "pendiente" | "resuelto" | "descartado";
  created_at: string;
  target_label: string;
  target_details: string;
};
type Action = "resuelto" | "descartado" | "pausado" | "suspendido";

const actionLabels: Record<Action, string> = {
  resuelto: "Marcar como resuelto",
  descartado: "Descartar reporte",
  pausado: "Pausar servicio",
  suspendido: "Suspender perfil",
};

export default function ModeracionPage() {
  const router = useRouter();
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [reports, setReports] = useState<Report[]>([]);
  const [activeServices, setActiveServices] = useState(0);
  const [registeredProfiles, setRegisteredProfiles] = useState(0);
  const [selected, setSelected] = useState<{ report: Report; action: Action } | null>(null);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [message, setMessage] = useState("");

  async function loadReports() {
    try {
      const data = await apiRequest<{ reports: Report[]; activeServices: number; registeredProfiles: number }>("/api/v1/moderation");
      setReports(data.reports); setActiveServices(data.activeServices); setRegisteredProfiles(data.registeredProfiles); setErrorMessage("");
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : "No pudimos cargar los reportes."); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    // The initial request synchronizes this page with the protected API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadReports().then(() => setCheckingAccess(false)).catch((error: unknown) => {
      if (error instanceof ApiClientError && error.status === 401) router.replace("/auth/login?redirect=/admin/moderacion");
      else if (error instanceof ApiClientError && error.status === 403) router.replace("/explorar");
      else setCheckingAccess(false);
    });
  }, [router]);

  async function executeAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const highImpact = selected.action === "pausado" || selected.action === "suspendido";
    if (highImpact && reason.trim().length < 2) {
      setErrorMessage("Esta acción requiere un motivo de al menos 2 caracteres.");
      return;
    }
    setErrorMessage("");
    try { await apiRequest("/api/v1/moderation", apiJson("POST", { reportId: selected.report.id, action: selected.action, reason: reason.trim() })); }
    catch (error) { setErrorMessage(error instanceof Error ? error.message : "No pudimos completar la acción."); return; }
    setSelected(null);
    setReason("");
    setMessage("Acción aplicada y registrada en la auditoría.");
    await loadReports();
  }

  if (checkingAccess) return <AppShell><div className="container py-16 text-center muted">Comprobando permisos...</div></AppShell>;
  const pendingCount = reports.filter((report) => report.status === "pendiente").length;

  return <AppShell active="/admin/moderacion"><div className="container space-y-8 py-10"><div><p className="eyebrow">Administración</p><h1 className="mt-2 text-3xl sm:text-4xl font-bold">Panel de moderación</h1><p className="mt-2 muted">Revisa reportes y protege el espacio comunitario con decisiones trazables.</p></div>
    {errorMessage && <p role="alert" className="rounded-lg border border-[var(--accent)] p-3 text-sm text-[var(--accent)]">{errorMessage}</p>}
    {message && <p role="status" className="rounded-lg border border-[var(--primary)] p-3 text-sm text-[var(--primary)]">{message}</p>}
    <div className="grid gap-4 lg:grid-cols-3">{[[String(pendingCount), "Reportes abiertos"], [String(activeServices), "Servicios activos"], [String(registeredProfiles), "Personas registradas"]].map(([value, label]) => <div key={label} className="surface card"><span className="text-3xl font-bold">{value}</span><p className="muted">{label}</p></div>)}</div>
    <section className="surface card space-y-4"><div className="flex flex-wrap items-center justify-between"><h2 className="text-xl font-bold">Reportes de la comunidad</h2><span className="chip chip-warm">{pendingCount} pendientes</span></div>{loading && <p className="muted">Cargando reportes...</p>}{!loading && reports.length === 0 && <p className="muted">No hay reportes registrados.</p>}{reports.map((report) => <article key={report.id} className="elevated space-y-4 rounded-xl p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="eyebrow">{report.target_type}</p><h3 className="text-lg font-bold">{report.target_label}</h3><p className="text-sm muted">{report.target_details}</p></div><span className={`chip ${report.status === "pendiente" ? "chip-warm" : "chip-green"}`}>{report.status}</span></div><p><strong>Motivo:</strong> {report.reason}</p>{report.details && <p className="whitespace-pre-wrap muted">{report.details}</p>}{report.status === "pendiente" && <div className="flex flex-wrap gap-2"><button type="button" className="btn btn-primary" onClick={() => { setSelected({ report, action: "resuelto" }); setReason(""); }}>Resolver</button><button type="button" className="btn btn-secondary" onClick={() => { setSelected({ report, action: "descartado" }); setReason(""); }}>Descartar</button>{report.target_type === "service" && <button type="button" className="btn btn-secondary" onClick={() => { setSelected({ report, action: "pausado" }); setReason(""); }}>Pausar servicio</button>}{report.target_type === "profile" && <button type="button" className="btn btn-secondary" onClick={() => { setSelected({ report, action: "suspendido" }); setReason(""); }}>Suspender perfil</button>}</div>}</article>)}</section>
    {selected && <AccessibleDialog titleId="moderation-action-title" className="surface card modal-panel space-y-5" onClose={() => setSelected(null)}><form className="space-y-5" onSubmit={executeAction}><div><p className="eyebrow">Confirmar acción</p><h2 id="moderation-action-title" className="mt-1 text-2xl font-bold">{actionLabels[selected.action]}</h2><p className="mt-2 muted">{selected.report.target_label}</p></div>{selected.action === "descartado" && <select className="field" aria-label="Motivo rápido" value={reason} onChange={(event) => setReason(event.target.value)}><option value="">Selecciona un motivo opcional</option><option>Falso positivo</option><option>Sin evidencia suficiente</option><option>Contenido ya editado</option></select>}<div><label htmlFor="moderation-reason" className="font-bold">{selected.action === "resuelto" || selected.action === "descartado" ? "Nota interna (opcional)" : "Motivo obligatorio"}</label><textarea id="moderation-reason" className="field mt-2 min-h-24" required={selected.action === "pausado" || selected.action === "suspendido"} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} /></div><div className="flex justify-end gap-2"><button type="button" className="btn btn-ghost" onClick={() => setSelected(null)}>Cancelar</button><button type="submit" className="btn btn-primary">Confirmar</button></div></form></AccessibleDialog>}
  </div></AppShell>;
}
