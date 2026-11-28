"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { apiJson, apiRequest, ApiClientError } from "@/lib/api/client";
import { useRouter } from "next/navigation";

type Role = "ciudadano" | "moderador" | "super";
type Profile = { id: string; public_name: string; role: Role; is_suspended: boolean };
type AdminRequest = { id: string; user_id: string; status: "pendiente" | "aceptada" | "rechazada" | "expirada"; confirmed_at: string | null; expires_at: string | null; profile_name: string };

export default function SuperPage() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [requests, setRequests] = useState<AdminRequest[]>([]);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [message, setMessage] = useState("");

  async function loadData() {
    const data = await apiRequest<{ profiles: Profile[]; requests: AdminRequest[] }>("/api/v1/super");
    setProfiles(data.profiles); setRequests(data.requests); setErrorMessage("");
  }

  useEffect(() => {
    // The initial request synchronizes this page with the protected API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadData().then(() => setCheckingAccess(false)).catch((error: unknown) => {
      if (error instanceof ApiClientError && error.status === 401) router.replace("/auth/login?redirect=/admin/super");
      else if (error instanceof ApiClientError && error.status === 403) router.replace("/explorar");
      else { setErrorMessage("No pudimos cargar la gestión de Super."); setCheckingAccess(false); }
    });
  }, [router]);

  async function changeRole(profile: Profile, role: Role) {
    try { await apiRequest("/api/v1/super", apiJson("POST", { action: "change-role", profileId: profile.id, role })); }
    catch (error) { setErrorMessage(error instanceof Error ? error.message : "No pudimos cambiar el rol."); return; }
    setMessage("Rol actualizado y registrado.");
    await loadData();
  }

  async function toggleSuspension(profile: Profile) {
    const next = !profile.is_suspended;
    try { await apiRequest("/api/v1/super", apiJson("POST", { action: "toggle-suspension", profileId: profile.id })); }
    catch (error) { setErrorMessage(error instanceof Error ? error.message : "No pudimos actualizar la suspensión."); return; }
    setMessage(next ? "Cuenta suspendida." : "Cuenta reactivada.");
    await loadData();
  }

  async function reviewRequest(request: AdminRequest, action: "approve" | "reject") {
    try { await apiRequest("/api/v1/super", apiJson("POST", { action: "review-request", requestId: request.id, decision: action })); }
    catch (error) { setErrorMessage(error instanceof Error ? error.message : "La solicitud ya expiró o no pudo procesarse."); return; }
    setMessage(action === "approve" ? "Solicitud aprobada. El usuario ahora es Moderador." : "Solicitud rechazada.");
    await loadData();
  }

  if (checkingAccess) return <AppShell><div className="container py-16 text-center muted">Comprobando permisos de Super...</div></AppShell>;
  const pendingRequests = requests.filter((request) => request.status === "pendiente");

  return <AppShell active="/admin/super"><div className="container space-y-8 py-10"><div><p className="eyebrow">Control superior</p><h1 className="mt-2 text-3xl sm:text-4xl font-bold">Gestión de Super</h1><p className="mt-2 muted">Administra roles, solicitudes de Moderador y suspensiones.</p></div>{errorMessage && <p role="alert" className="rounded-lg border border-[var(--accent)] p-3 text-sm text-[var(--accent)]">{errorMessage}</p>}{message && <p role="status" className="rounded-lg border border-[var(--primary)] p-3 text-sm text-[var(--primary)]">{message}</p>}<section className="surface card space-y-4"><div className="flex flex-wrap items-center justify-between"><h2 className="text-xl font-bold">Solicitudes de admin</h2><span className="chip chip-warm">{pendingRequests.length} pendientes · {requests.length} registradas</span></div>{requests.length === 0 && <p className="muted">No hay solicitudes registradas.</p>}{requests.map((request) => <div key={request.id} className="elevated flex flex-wrap items-center justify-between gap-3 rounded-xl p-4"><div><strong>{request.profile_name}</strong><p className="text-sm muted">{request.confirmed_at ? `Confirmado · vence ${new Date(request.expires_at ?? "").toLocaleTimeString("es-CO")}` : "Pendiente de confirmar correo"} · Estado: {request.status}</p></div>{request.status === "pendiente" && <div className="flex gap-2"><button type="button" className="btn btn-primary" disabled={!request.confirmed_at || !request.expires_at || new Date(request.expires_at) <= new Date()} onClick={() => reviewRequest(request, "approve")}>Aceptar Moderador</button><button type="button" className="btn btn-secondary" onClick={() => reviewRequest(request, "reject")}>Rechazar</button></div>}</div>)}</section><section className="surface card space-y-4"><h2 className="text-xl font-bold">Cuentas y roles</h2><div className="grid gap-3">{profiles.map((profile) => <div key={profile.id} className="elevated flex flex-wrap items-center justify-between gap-3 rounded-xl p-4"><div><strong>{profile.public_name}</strong><p className="text-sm muted">{profile.id.slice(0, 8)} · {profile.is_suspended ? "Suspendida" : "Activa"}</p></div><div className="flex flex-wrap items-center gap-2"><select className="field w-auto" aria-label={`Rol de ${profile.public_name}`} value={profile.role} onChange={(event) => changeRole(profile, event.target.value as Role)}><option value="ciudadano">Ciudadano</option><option value="moderador">Moderador</option><option value="super">Super</option></select><button type="button" className="btn btn-secondary" onClick={() => toggleSuspension(profile)}>{profile.is_suspended ? "Reactivar" : "Suspender"}</button></div></div>)}</div></section></div></AppShell>;
}
