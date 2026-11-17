"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { createClient } from "@/lib/supabase/client";

type Role = "ciudadano" | "moderador" | "super";

const citizenLinks = [
  ["/explorar", "Explorar"],
  ["/cursos", "Cursos"],
  ["/perfil", "Mi perfil"],
  ["/mis-servicios", "Mis servicios"],
  ["/mensajes", "Mensajes"],
];

const moderatorLinks = [
  ["/explorar", "Explorar"],
  ["/cursos", "Cursos"],
  ["/admin/moderacion", "Moderador"],
  ["/admin/cursos", "Gestionar cursos"],
];
const superLinks = [
  ["/explorar", "Explorar"],
  ["/cursos", "Cursos"],
  ["/perfil", "Mi perfil"],
  ["/mis-servicios", "Mis servicios"],
  ["/mensajes", "Mensajes"],
  ["/admin/moderacion", "Moderador"],
  ["/admin/cursos", "Gestionar cursos"],
  ["/admin/super", "Super"],
];

export function AppShell({ children, active }: { children: React.ReactNode; active?: string }) {
  const [dark, setDark] = useState(false);
  const [role, setRole] = useState<Role | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem("ganesha-theme");
    const initial = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    // The theme is read from browser storage after hydration to avoid server-side access.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDark(initial);
    document.documentElement.dataset.theme = initial ? "dark" : "light";
    const supabase = createClient();
    const loadRole = async (userId: string) => {
      const { data, error } = await supabase.from("profiles").select("role").eq("id", userId).single();
      if (error) {
        console.error("No se pudo cargar el rol del perfil.", error);
        setRole(null);
        return;
      }
      if (data.role === "ciudadano" || data.role === "moderador" || data.role === "super") setRole(data.role);
    };
    void supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) void loadRole(user.id);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) void loadRole(session.user.id);
      else setRole(null);
    });
    return () => subscription.unsubscribe();
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    window.localStorage.setItem("ganesha-theme", next ? "dark" : "light");
  }

  return (
    <div className="min-h-screen">
      <header className="site-header">
        <div className="container flex min-h-20 items-center justify-between gap-4 py-3">
          <Link href="/" className="flex items-center gap-3" aria-label="Ir al inicio de Ganesha Tantra">
            <BrandLogo />
            <span className="text-sm font-bold sm:text-base">Ganesha Tantra</span>
          </Link>
          {role && <nav className="desktop-nav flex items-center gap-1" aria-label="Navegación principal">
            {(role === "super" ? superLinks : role === "moderador" ? moderatorLinks : citizenLinks).map(([href, label]) => (
              <Link key={href} href={href} className="nav-link" aria-current={active === href ? "page" : undefined}>{label}</Link>
            ))}
          </nav>}
          <div className="flex items-center gap-2">
            <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"} title={dark ? "Modo claro" : "Modo oscuro"}>
              {dark ? "☼" : "◐"}
            </button>
            {!role && <Link href="/auth/login" className="btn btn-primary">Iniciar sesión</Link>}
            {role && <button type="button" className="btn btn-ghost" onClick={async () => { const { error } = await createClient().auth.signOut(); if (error) console.error("No se pudo cerrar la sesión.", error); }}>Salir</button>}
          </div>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}

