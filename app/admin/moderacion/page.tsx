"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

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
    const supabase = createClient();
    const { data: reportData, error } = await supabase.from("reports").select("id,reporter_id,target_type,target_id,reason,details,status,created_at").order("created_at", { ascending: false });
    if (error) {
      setErrorMessage("No pudimos cargar los reportes.");
      setLoading(false);
      return;
    }
    const serviceIds = (reportData ?? []).filter((report) => report.target_type === "service").map((report) => report.target_id);
    const profileIds = (reportData ?? []).filter((report) => report.target_type === "profile").map((report) => report.target_id);
    const [{ data: services }, { data: profiles }] = await Promise.all([
      serviceIds.length > 0 ? supabase.from("services").select("id,title,category,description,status,owner_id").in("id", serviceIds) : Promise.resolve({ data: [] }),
      profileIds.length > 0 ? supabase.from("profiles").select("id,public_name,bio,role,is_suspended").in("id", profileIds) : Promise.resolve({ data: [] }),
    ]);
    const serviceMap = new Map((services ?? []).map((service) => [service.id, service]));
    const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
    const ratingTargetIds = [...new Set([...profileIds, ...(services ?? []).map((service) => service.owner_id)])];
    const { data: ratings } = ratingTargetIds.length > 0 ? await supabase.from("ratings").select("target_id,stars").in("target_id", ratingTargetIds) : { data: [] };
    const ratingMap = new Map<string, { total: number; count: number }>();
    (ratings ?? []).forEach((rating) => {
      const current = ratingMap.get(rating.target_id) ?? { total: 0, count: 0 };
      ratingMap.set(rating.target_id, { total: current.total + rating.stars, count: current.count + 1 });
    });
    setReports((reportData ?? []).map((report) => {
      const service = serviceMap.get(report.target_id);
      const profile = profileMap.get(report.target_id);
      return {
        ...report,
        target_label: service?.title ?? profile?.public_name ?? `${report.target_type} · ${report.target_id.slice(0, 8)}`,
        target_details: service ? `${service.category} · ${service.description} · Estado: ${service.status} · ${ratingMap.has(service.owner_id) ? `${(ratingMap.get(service.owner_id)!.total / ratingMap.get(service.owner_id)!.count).toFixed(1)}★ (${ratingMap.get(service.owner_id)!.count} valoraciones)` : "Sin valoraciones"}` : profile ? `${profile.bio || "Sin biografía"} · ${profile.is_suspended ? "Suspendido" : "Activo"} · ${ratingMap.has(profile.id) ? `${(ratingMap.get(profile.id)!.total / ratingMap.get(profile.id)!.count).toFixed(1)}★ (${ratingMap.get(profile.id)!.count} valoraciones)` : "Sin valoraciones"}` : report.details || "Sin detalles adicionales",
      };
    }) as Report[]);
    setLoading(false);
  }

  useEffect(() => {
    const supabase = createClient();
    void supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) {
        router.replace("/auth/login?redirect=/admin/moderacion");
        return;
      }
      const { data: profile } = await supabase.from("profiles").select("role,is_suspended").eq("id", user.id).single();
      if (!["moderador", "super"].includes(profile?.role) || profile?.is_suspended) {
        router.replace("/explorar");
        return;
      }
      const [{ count: serviceCount }, { count: profileCount }] = await Promise.all([
        supabase.from("services").select("id", { count: "exact", head: true }).eq("status", "activo"),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
      ]);
      setActiveServices(serviceCount ?? 0);
      setRegisteredProfiles(profileCount ?? 0);
      setCheckingAccess(false);
      await loadReports();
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
    const supabase = createClient();
    setErrorMessage("");
    let targetError = null;
    if (selected.action === "pausado") {
      targetError = (await supabase.from("services").update({ status: "pausado", updated_at: new Date().toISOString() }).eq("id", selected.report.target_id)).error;
    }
    if (selected.action === "suspendido") {
      targetError = (await supabase.from("profiles").update({ is_suspended: true, updated_at: new Date().toISOString() }).eq("id", selected.report.target_id)).error;
    }
    if (targetError) {
      setErrorMessage("No pudimos aplicar la acción sobre el objetivo.");
      return;
    }
    const reportStatus = selected.action === "descartado" ? "descartado" : "resuelto";
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error: reportError } = await supabase.from("reports").update({ status: reportStatus, resolved_by: user.id, resolved_at: new Date().toISOString() }).eq("id", selected.report.id);
    const { error: auditError } = await supabase.from("audit_logs").insert({ moderator_id: user.id, action: selected.action, target_type: selected.report.target_type, target_id: selected.report.target_id, reason: reason.trim() || null });
    if (reportError || auditError) {
      setErrorMessage("La acción se aplicó parcialmente, pero no pudimos completar la trazabilidad.");
      return;
    }
    setSelected(null);
    setReason("");
    setMessage("Acción aplicada y registrada en la auditoría.");
    await loadReports();
  }

  if (checkingAccess) return <AppShell><div className="container py-16 text-center muted">Comprobando permisos...</div></AppShell>;
  const pendingCount = reports.filter((report) => report.status === "pendiente").length;

  return <AppShell active="/admin/moderacion"><div className="container space-y-8 py-10"><div><p className="eyebrow">Administración</p><h1 className="mt-2 text-4xl font-bold">Panel de moderación</h1><p className="mt-2 muted">Revisa reportes y protege el espacio comunitario con decisiones trazables.</p></div>
    {errorMessage && <p role="alert" className="rounded-lg border border-[var(--accent)] p-3 text-sm text-[var(--accent)]">{errorMessage}</p>}
    {message && <p role="status" className="rounded-lg border border-[var(--primary)] p-3 text-sm text-[var(--primary)]">{message}</p>}
    <div className="grid gap-4 md:grid-cols-3">{[[String(pendingCount), "Reportes abiertos"], [String(activeServices), "Servicios activos"], [String(registeredProfiles), "Personas registradas"]].map(([value, label]) => <div key={label} className="surface card"><span className="text-3xl font-bold">{value}</span><p className="muted">{label}</p></div>)}</div>
    <section className="surface card space-y-4"><div className="flex items-center justify-between"><h2 className="text-xl font-bold">Reportes de la comunidad</h2><span className="chip chip-warm">{pendingCount} pendientes</span></div>{loading && <p className="muted">Cargando reportes...</p>}{!loading && reports.length === 0 && <p className="muted">No hay reportes registrados.</p>}{reports.map((report) => <article key={report.id} className="elevated space-y-4 rounded-xl p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="eyebrow">{report.target_type}</p><h3 className="text-lg font-bold">{report.target_label}</h3><p className="text-sm muted">{report.target_details}</p></div><span className={`chip ${report.status === "pendiente" ? "chip-warm" : "chip-green"}`}>{report.status}</span></div><p><strong>Motivo:</strong> {report.reason}</p>{report.details && <p className="whitespace-pre-wrap muted">{report.details}</p>}{report.status === "pendiente" && <div className="flex flex-wrap gap-2"><button type="button" className="btn btn-primary" onClick={() => { setSelected({ report, action: "resuelto" }); setReason(""); }}>Resolver</button><button type="button" className="btn btn-secondary" onClick={() => { setSelected({ report, action: "descartado" }); setReason(""); }}>Descartar</button>{report.target_type === "service" && <button type="button" className="btn btn-secondary" onClick={() => { setSelected({ report, action: "pausado" }); setReason(""); }}>Pausar servicio</button>}{report.target_type === "profile" && <button type="button" className="btn btn-secondary" onClick={() => { setSelected({ report, action: "suspendido" }); setReason(""); }}>Suspender perfil</button>}</div>}</article>)}</section>
    {selected && <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="moderation-action-title"><form className="surface card w-full max-w-lg space-y-5" onSubmit={executeAction}><div><p className="eyebrow">Confirmar acción</p><h2 id="moderation-action-title" className="mt-1 text-2xl font-bold">{actionLabels[selected.action]}</h2><p className="mt-2 muted">{selected.report.target_label}</p></div>{selected.action === "descartado" && <select className="field" aria-label="Motivo rápido" value={reason} onChange={(event) => setReason(event.target.value)}><option value="">Selecciona un motivo opcional</option><option>Falso positivo</option><option>Sin evidencia suficiente</option><option>Contenido ya editado</option></select>}<div><label htmlFor="moderation-reason" className="font-bold">{selected.action === "resuelto" || selected.action === "descartado" ? "Nota interna (opcional)" : "Motivo obligatorio"}</label><textarea id="moderation-reason" className="field mt-2 min-h-24" required={selected.action === "pausado" || selected.action === "suspendido"} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} /></div><div className="flex justify-end gap-2"><button type="button" className="btn btn-ghost" onClick={() => setSelected(null)}>Cancelar</button><button type="submit" className="btn btn-primary">Confirmar</button></div></form></div>}
  </div></AppShell>;
}
