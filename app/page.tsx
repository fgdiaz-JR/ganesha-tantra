import Link from "next/link";
import Image from "next/image";
import { AppShell } from "@/components/AppShell";
import { LandingCarousel } from "@/components/LandingCarousel";

export default function Home() {
  return <AppShell>
    <div className="container space-y-10 py-10 md:py-16">
      <section className="hero grid items-center gap-6 p-4 sm:gap-10 sm:p-6 lg:grid-cols-[1.05fr_.95fr] lg:p-12">
        <div className="space-y-6">
          <p className="eyebrow">Una comunidad que comparte</p>
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl lg:text-6xl">Tus habilidades pueden abrir nuevos caminos.</h1>
          <p className="reading-width text-lg muted">Ganesha Tantra conecta talentos, aprendizajes y oportunidades de colaboración en un entorno seguro, claro y libre de sobrecarga sensorial.</p>
          <div className="flex flex-wrap gap-3">
              <Link href="/auth/login" className="btn btn-primary">Explorar habilidades</Link>
            <Link href="/auth/registro" className="btn btn-secondary">Crear mi cuenta</Link>
          </div>
        </div>
        <div className="surface rounded-2xl p-4">
          <Image src="/hero-comunidad.jpg" alt="Personas colaborando en una comunidad de aprendizaje" width={1200} height={800} className="h-72 w-full rounded-xl object-cover" priority />
          <div className="flex items-center gap-3 px-2 pt-4 text-sm"><span className="status-dot" /> Un espacio para aprender a tu propio ritmo.</div>
        </div>
      </section>
      <LandingCarousel />
    </div>
  </AppShell>;
}
