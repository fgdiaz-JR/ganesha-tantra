"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { BrandLogo } from "@/components/BrandLogo";
import { apiJson, apiRequest } from "@/lib/api/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);
    try {
      await apiRequest("/api/v1/auth", apiJson("POST", { action: "login", email, password }));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "No pudimos iniciar sesión. Revisa tu correo y contraseña.");
      setIsSubmitting(false);
      return;
    }
    setIsSubmitting(false);
    const redirectPath = new URLSearchParams(window.location.search).get("redirect") || "/explorar";
    router.push(redirectPath);
    router.refresh();
  }

  return <AppShell><div className="container max-w-lg space-y-6 py-10"><div className="auth-brand"><BrandLogo full /></div><form className="surface card space-y-5" onSubmit={signIn}><div><p className="eyebrow">Bienvenida</p><h1 className="mt-2 text-3xl font-bold">Inicia sesión</h1><p className="mt-2 muted">Accede a tu espacio seguro de Ganesha Tantra.</p></div><div><label htmlFor="email" className="font-bold">Correo electrónico</label><input id="email" name="email" type="email" required autoComplete="email" aria-invalid={Boolean(errorMessage)} aria-describedby={errorMessage ? "login-error" : undefined} className="field mt-2" value={email} onChange={(event) => setEmail(event.target.value)} /></div><div><label htmlFor="password" className="font-bold">Contraseña</label><input id="password" name="password" type="password" required autoComplete="current-password" aria-invalid={Boolean(errorMessage)} aria-describedby={errorMessage ? "login-error" : undefined} className="field mt-2" value={password} onChange={(event) => setPassword(event.target.value)} /></div>{errorMessage && <p id="login-error" role="alert" className="rounded-lg border border-[var(--accent)] p-3 text-sm text-[var(--accent)]">{errorMessage}</p>}<button type="submit" className="btn btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? "Ingresando..." : "Entrar"}</button><p className="text-center text-sm muted">¿Aún no tienes cuenta? <Link href="/auth/registro" className="font-bold text-[var(--secondary)]">Crear cuenta</Link></p></form></div></AppShell>;
}
