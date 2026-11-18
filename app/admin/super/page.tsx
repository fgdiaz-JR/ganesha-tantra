"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";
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
    const supabase = createClient();
    const { error: syncError } = await supabase.rpc("sync_admin_requests");
    if (syncError) {
      setErrorMessage("No pudimos sincronizar las solicitudes de admin.");
      return;
    }
    await supabase.rpc("expire_admin_requests");
    const [{ data: profileData, error: profileError }, { data: requestData, error: requestError }] = await Promise.all([
      supabase.from("profiles").select("id,public_name,role,is_suspended").order("public_name"),
      supabase.from("admin_requests").select("id,user_id,status,confirmed_at,expires_at").order("requested_at", { ascending: false }),
    ]);
    if (profileError || requestError) {
      setErrorMessage("No pudimos cargar la gestión de Super.");
      return;
    }
    const loadedProfiles = (profileData ?? []) as Profile[];
    const profileNames = new Map(loadedProfiles.map((profile) => [profile.id, profile.public_name]));
    setProfiles(loadedProfiles);
    setRequests((requestData ?? []).map((request) => {
      return { ...request, profile_name: profileNames.get(request.user_id) ?? request.user_id.slice(0, 8) };
    }) as AdminRequest[]);
  }

  useEffect(() => {
    const supabase = createClient();
    void supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) {
        router.replace("/auth/login?redirect=/admin/super");
        return;
      }
      const { data: profile } = await supabase.from("profiles").select("role,is_suspended").eq("id", user.id).single();
      if (profile?.role !== "super" || profile.is_suspended) {
        router.replace("/explorar");
        return;
      }
      setCheckingAccess(false);
      await loadData();
    });
  }, [router]);

  async function changeRole(profile: Profile, role: Role) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("profiles").update({ role, updated_at: new Date().toISOString() }).eq("id", profile.id);
    if (error) {
      setErrorMessage("No pudimos cambiar el rol.");
      return;
    }
    await supabase.from("audit_logs").insert({ moderator_id: user.id, action: "cambiar_rol", target_type: "profile", target_id: profile.id, reason: `${profile.role} -> ${role}` });
    setMessage("Rol actualizado y registrado.");
    await loadData();
  }

  async function toggleSuspension(profile: Profile) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || profile.id === user.id) return;
    const next = !profile.is_suspended;
    const { error } = await supabase.from("profiles").update({ is_suspended: next, updated_at: new Date().toISOString() }).eq("id", profile.id);
    if (error) {
      setErrorMessage("No pudimos actualizar la suspensión.");
      return;
    }
    await supabase.from("audit_logs").insert({ moderator_id: user.id, action: next ? "suspender_cuenta" : "reactivar_cuenta", target_type: "profile", target_id: profile.id, reason: next ? "Suspensión gestionada por Super" : "Reactivación gestionada por Super" });
    setMessage(next ? "Cuenta suspendida." : "Cuenta reactivada.");
    await loadData();
  }

  async function reviewRequest(request: AdminRequest, action: "approve" | "reject") {
    const functionName = action === "approve" ? "approve_admin_request" : "reject_admin_request";
    const { data, error } = await createClient().rpc(functionName, { request_id: request.id, rejection_reason: action === "reject" ? "Solicitud rechazada por Super" : undefined });
    if (error || data === false) {
      setErrorMessage("La solicitud ya expiró o no pudo procesarse.");
      return;
    }
    setMessage(action === "approve" ? "Solicitud aprobada. El usuario ahora es Moderador." : "Solicitud rechazada.");
    await loadData();
  }

  if (checkingAccess) return <AppShell><div className="container py-16 text-center muted">Comprobando permisos de Super...</div></AppShell>;
  const pendingRequests = requests.filter((request) => request.status === "pendiente");

  return <AppShell active="/admin/super"><div className="container space-y-8 py-10"><div><p className="eyebrow">Control superior</p><h1 className="mt-2 text-4xl font-bold">Gestión de Super</h1><p className="mt-2 muted">Administra roles, solicitudes de Moderador y suspensiones.</p></div>{errorMessage && <p role="alert" className="rounded-lg border border-[var(--accent)] p-3 text-sm text-[var(--accent)]">{errorMessage}</p>}{message && <p role="status" className="rounded-lg border border-[var(--primary)] p-3 text-sm text-[var(--primary)]">{message}</p>}<section className="surface card space-y-4"><div className="flex items-center justify-between"><h2 className="text-xl font-bold">Solicitudes de admin</h2><span className="chip chip-warm">{pendingRequests.length} pendientes · {requests.length} registradas</span></div>{requests.length === 0 && <p className="muted">No hay solicitudes registradas.</p>}{requests.map((request) => <div key={request.id} className="elevated flex flex-wrap items-center justify-between gap-3 rounded-xl p-4"><div><strong>{request.profile_name}</strong><p className="text-sm muted">{request.confirmed_at ? `Confirmado · vence ${new Date(request.expires_at ?? "").toLocaleTimeString("es-CO")}` : "Pendiente de confirmar correo"} · Estado: {request.status}</p></div>{request.status === "pendiente" && <div className="flex gap-2"><button type="button" className="btn btn-primary" disabled={!request.confirmed_at || !request.expires_at || new Date(request.expires_at) <= new Date()} onClick={() => reviewRequest(request, "approve")}>Aceptar Moderador</button><button type="button" className="btn btn-secondary" onClick={() => reviewRequest(request, "reject")}>Rechazar</button></div>}</div>)}</section><section className="surface card space-y-4"><h2 className="text-xl font-bold">Cuentas y roles</h2><div className="grid gap-3">{profiles.map((profile) => <div key={profile.id} className="elevated flex flex-wrap items-center justify-between gap-3 rounded-xl p-4"><div><strong>{profile.public_name}</strong><p className="text-sm muted">{profile.id.slice(0, 8)} · {profile.is_suspended ? "Suspendida" : "Activa"}</p></div><div className="flex flex-wrap items-center gap-2"><select className="field w-auto" aria-label={`Rol de ${profile.public_name}`} value={profile.role} onChange={(event) => changeRole(profile, event.target.value as Role)}><option value="ciudadano">Ciudadano</option><option value="moderador">Moderador</option><option value="super">Super</option></select><button type="button" className="btn btn-secondary" onClick={() => toggleSuspension(profile)}>{profile.is_suspended ? "Reactivar" : "Suspender"}</button></div></div>)}</div></section></div></AppShell>;
}
