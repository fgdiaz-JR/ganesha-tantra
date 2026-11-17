"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { BrandLogo } from "@/components/BrandLogo";
import { createClient } from "@/lib/supabase/client";

export default function RegistroPage() {
  const [publicName, setPublicName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [requestAdmin, setRequestAdmin] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function signUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");
    setIsSubmitting(true);
    const { data, error } = await createClient().auth.signUp({
      email,
      password,
      options: { data: { public_name: publicName, request_admin: requestAdmin } },
    });
    setIsSubmitting(false);
    if (error) {
      console.error("No se pudo crear la cuenta.", error);
      const normalizedMessage = error.message.toLowerCase();
      if (normalizedMessage.includes("already registered")) {
        setErrorMessage("Este correo ya tiene una cuenta. Prueba iniciar sesión.");
      } else if (normalizedMessage.includes("password")) {
        setErrorMessage("La contraseña no cumple los requisitos de seguridad.");
      } else if (normalizedMessage.includes("email")) {
        setErrorMessage("Revisa que el correo electrónico sea válido.");
      } else if (normalizedMessage.includes("rate limit")) {
        setErrorMessage("Se alcanzó el límite temporal de registros. Espera unos minutos e inténtalo de nuevo.");
      } else {
        setErrorMessage("No pudimos crear la cuenta en este momento. Inténtalo de nuevo.");
      }
      return;
    }
    setMessage(data.session ? "Tu cuenta está lista." : "Revisa tu correo para confirmar la cuenta.");
  }

  return <AppShell><div className="container max-w-lg space-y-6 py-10"><div className="auth-brand"><BrandLogo full /></div><form className="surface card space-y-5" onSubmit={signUp}><div><p className="eyebrow">Únete a la comunidad</p><h1 className="mt-2 text-3xl font-bold">Crea tu cuenta</h1><p className="mt-2 muted">Comienza como Ciudadano y comparte tus habilidades.</p></div><div><label htmlFor="public-name" className="font-bold">Nombre público</label><input id="public-name" name="publicName" required minLength={2} maxLength={80} className="field mt-2" placeholder="Nombre o seudónimo" value={publicName} onChange={(event) => setPublicName(event.target.value)} /></div><div><label htmlFor="email" className="font-bold">Correo electrónico</label><input id="email" name="email" type="email" required autoComplete="email" className="field mt-2" value={email} onChange={(event) => setEmail(event.target.value)} /></div><div><label htmlFor="password" className="font-bold">Contraseña</label><input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="field mt-2" value={password} onChange={(event) => setPassword(event.target.value)} /></div><label className="flex items-start gap-3 rounded-lg border border-[var(--line)] p-3"><input type="checkbox" className="mt-1" checked={requestAdmin} onChange={(event) => setRequestAdmin(event.target.checked)} /><span><strong>Solicitar admin</strong><span className="mt-1 block text-sm muted">Requiere confirmar tu correo. Super tendrá hasta 5 minutos para aprobar; si no, tu cuenta permanece como Ciudadano.</span></span></label>{errorMessage && <p role="alert" className="rounded-lg border border-[var(--accent)] p-3 text-sm text-[var(--accent)]">{errorMessage}</p>}{message && <p role="status" className="rounded-lg border border-[var(--primary)] p-3 text-sm text-[var(--primary)]">{message}</p>}<button type="submit" className="btn btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? "Creando cuenta..." : "Crear cuenta"}</button><p className="text-center text-sm muted">¿Ya tienes una cuenta? <Link href="/auth/login" className="font-bold text-[var(--secondary)]">Iniciar sesión</Link></p></form></div></AppShell>;
}
