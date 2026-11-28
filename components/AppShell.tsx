"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { apiRequest } from "@/lib/api/client";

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
  const router = useRouter();
  const [dark, setDark] = useState(false);
  const [role, setRole] = useState<Role | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("ganesha-theme");
    const initial = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    // The theme is read from browser storage after hydration to avoid server-side access.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDark(initial);
    document.documentElement.dataset.theme = initial ? "dark" : "light";
    let cancelled = false;
    void apiRequest<{ user: { id: string; email?: string } | null; role: Role | null }>("/api/v1/auth")
      .then(({ user, role: currentRole }) => { if (!cancelled) setRole(user ? currentRole : null); })
      .catch(() => { if (!cancelled) setRole(null); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1101px)");
    const closeMenuOnDesktop = () => {
      if (desktop.matches) setMobileMenuOpen(false);
    };
    desktop.addEventListener("change", closeMenuOnDesktop);
    return () => desktop.removeEventListener("change", closeMenuOnDesktop);
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    window.localStorage.setItem("ganesha-theme", next ? "dark" : "light");
  }

  return (
    <div className="min-h-screen">
      <a className="skip-link" href="#main-content">Saltar al contenido principal</a>
      <header className="site-header">
        <div className="container header-inner flex min-h-20 items-center justify-between gap-4 py-3">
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
            {role && <button
              type="button"
              className="menu-toggle"
              aria-label={mobileMenuOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              <span className={mobileMenuOpen ? "menu-icon is-open" : "menu-icon"} aria-hidden="true"><span /><span /><span /></span>
            </button>}
            <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"} title={dark ? "Modo claro" : "Modo oscuro"}>
              {dark ? "☼" : "◐"}
            </button>
            {!role && <Link href="/auth/login" className="btn btn-primary">Iniciar sesión</Link>}
            {role && <button type="button" className="btn btn-ghost" onClick={async () => { try { await apiRequest("/api/v1/auth", { method: "DELETE" }); router.push("/"); router.refresh(); } catch (error) { console.error("No se pudo cerrar la sesión.", error); } }}>Salir</button>}
          </div>
        </div>
        {role && <nav id="mobile-navigation" className={`mobile-nav${mobileMenuOpen ? " is-open" : ""}`} aria-label="Navegación principal móvil" aria-hidden={!mobileMenuOpen}>
          {(role === "super" ? superLinks : role === "moderador" ? moderatorLinks : citizenLinks).map(([href, label]) => (
            <Link key={href} href={href} className="mobile-nav-link" aria-current={active === href ? "page" : undefined} tabIndex={mobileMenuOpen ? undefined : -1} onClick={() => setMobileMenuOpen(false)}>{label}</Link>
          ))}
        </nav>}
      </header>
      <main id="main-content" tabIndex={-1}>{children}</main>
    </div>
  );
}

