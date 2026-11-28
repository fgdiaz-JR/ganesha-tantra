"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { apiJson, apiRequest } from "@/lib/api/client";
import { AccessibleDialog } from "@/components/AccessibleDialog";

type Course = { id: string; category: string; title: string; description: string; status: "borrador" | "publicado" | "archivado" };
type Lesson = { id: string; title: string; content: string; sort_order: number; video_name?: string | null; guide_name?: string | null; videoUrl?: string | null; guideUrl?: string | null; captionsUrl?: string | null };
type Enrollment = { id: string };

export default function CursosPage() {
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [selected, setSelected] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [completed, setCompleted] = useState(0);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [category, setCategory] = useState("Todas");
  const [requiresLogin, setRequiresLogin] = useState(false);

  useEffect(() => {
    void apiRequest<{ courses: Course[] }>("/api/v1/courses")
      .then(({ courses: list }) => setCourses(list))
      .catch((error: unknown) => setErrorMessage(error instanceof Error ? error.message : "No pudimos cargar los cursos."))
      .finally(() => setLoading(false));
  }, []);

  async function openCourse(course: Course) {
    setSelected(course);
    setMessage("");
    setErrorMessage("");
    setRequiresLogin(false);
    try {
      const data = await apiRequest<{ lessons: Lesson[]; enrollment: { id: string; completed: number } | null; requiresLogin: boolean; requiresEnrollment: boolean }>(`/api/v1/courses/${course.id}`);
      setLessons(data.lessons); setEnrollment(data.enrollment ? { id: data.enrollment.id } : null); setCompleted(data.enrollment?.completed ?? 0); setRequiresLogin(data.requiresLogin);
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : "No pudimos cargar el curso."); }
  }

  async function enroll() {
    if (!selected) return;
    if (requiresLogin) { router.push(`/auth/login?redirect=${encodeURIComponent("/cursos")}`); return; }
    try {
      const data = await apiRequest<{ enrollment: Enrollment; completed: number }>("/api/v1/courses", apiJson("POST", { action: "enroll", courseId: selected.id }));
      setEnrollment(data.enrollment); setCompleted(0); await openCourse(selected); setMessage("Te inscribiste al curso.");
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : "No pudimos completar la inscripción."); }
  }

  async function markLesson() {
    if (!selected || !enrollment || completed >= lessons.length) return;
    let next = completed + 1;
    try { ({ completed: next } = await apiRequest<{ completed: number }>(`/api/v1/courses/${selected.id}/progress`, { method: "PATCH" })); }
    catch (error) { setErrorMessage(error instanceof Error ? error.message : "No pudimos guardar tu progreso."); return; }
    setCompleted(next);
    setMessage(next === lessons.length ? "Curso completado." : "Progreso guardado.");
  }

  const categories = ["Todas", ...new Set(courses.map((course) => course.category))];
  const visibleCourses = courses.filter((course) => category === "Todas" || course.category === category);

  return <AppShell active="/cursos"><div className="container space-y-8 py-10">
    <section><p className="eyebrow">Aprendizaje compartido</p><h1 className="mt-2 text-3xl sm:text-4xl font-bold">Cursos</h1><p className="mt-2 reading-width muted">Aprende a tu ritmo con contenidos creados por la comunidad de Ganesha Tantra.</p></section>
    {message && <p role="status" className="rounded-lg border border-[var(--primary)] p-3 text-sm text-[var(--primary)]">{message}</p>}
    {errorMessage && <p role="alert" className="rounded-lg border border-[var(--accent)] p-3 text-sm text-[var(--accent)]">{errorMessage}</p>}
    {loading && <p className="muted">Cargando cursos...</p>}
    {!loading && courses.length === 0 && <div className="surface card"><h2 className="text-xl font-bold">Aún no hay cursos publicados</h2><p className="mt-2 muted">Vuelve pronto para descubrir nuevos contenidos.</p></div>}
    <div className="flex flex-wrap gap-2" role="toolbar" aria-label="Categorías de cursos">{categories.map((item) => <button key={item} type="button" className={`chip ${category === item ? "chip-green" : "surface"}`} onClick={() => setCategory(item)}>{item}</button>)}</div>
    <section className="grid gap-4 lg:grid-cols-2" aria-label="Catálogo de cursos">
      {visibleCourses.map((course) => <article key={course.id} className="surface card space-y-4"><p className="eyebrow">{course.category}</p><h2 className="text-xl font-bold">{course.title}</h2><p className="muted">{course.description}</p><button type="button" className="btn btn-primary" onClick={() => void openCourse(course)}>Ver curso</button></article>)}
    </section>
    {selected && <AccessibleDialog titleId="course-title" className="surface card space-y-5" onClose={() => setSelected(null)}><div><p className="eyebrow">Curso gratuito</p><h2 id="course-title" className="mt-1 text-2xl font-bold">{selected.title}</h2><p className="mt-2 muted">{selected.description}</p></div>{!enrollment ? <><p className="muted">{requiresLogin ? "Inicia sesión para inscribirte y ver las lecciones." : "Inscríbete para ver las lecciones y guardar tu progreso."}</p><button type="button" className="btn btn-primary" onClick={() => void enroll()}>{requiresLogin ? "Iniciar sesión" : "Inscribirme"}</button></> : <div className="space-y-3"><p className="text-sm muted">Progreso: {completed} de {lessons.length} lecciones</p>{lessons.map((lesson, index) => <article key={lesson.id} className={`elevated rounded-xl p-4 ${index < completed ? "opacity-70" : ""}`}><h3 className="font-bold">{index + 1}. {lesson.title}</h3><p className="mt-2 whitespace-pre-wrap text-sm muted">{lesson.content}</p>{lesson.videoUrl && <video className="mt-3 w-full rounded-lg" controls preload="metadata" src={lesson.videoUrl}>{lesson.captionsUrl && <track kind="captions" src={lesson.captionsUrl} srcLang="es" label="Español" default />}</video>}{lesson.guideUrl && <a className="mt-3 inline-flex btn btn-secondary" href={lesson.guideUrl} target="_blank" rel="noreferrer">Abrir guía PDF{lesson.guide_name ? `: ${lesson.guide_name}` : ""}</a>}</article>)}<button type="button" className="btn btn-primary" disabled={completed >= lessons.length || lessons.length === 0} onClick={() => void markLesson()}>{completed >= lessons.length ? "Curso completado" : "Marcar siguiente lección"}</button></div>}<button type="button" className="btn btn-ghost" onClick={() => setSelected(null)}>Cerrar</button></AccessibleDialog>}
  </div></AppShell>;
}
