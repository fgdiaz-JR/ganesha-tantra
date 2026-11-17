"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";

type Course = { id: string; category: string; title: string; description: string; status: "borrador" | "publicado" | "archivado" };
type Lesson = { id: string; title: string; content: string; sort_order: number; video_path?: string | null; video_name?: string | null; guide_path?: string | null; guide_name?: string | null; videoUrl?: string; guideUrl?: string };
type Enrollment = { id: string };

export default function CursosPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selected, setSelected] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [completed, setCompleted] = useState(0);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [category, setCategory] = useState("Todas");

  useEffect(() => {
    void createClient().from("courses").select("id,category,title,description,status").eq("status", "publicado").order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setErrorMessage("No pudimos cargar los cursos.");
        setCourses((data ?? []) as Course[]);
        setLoading(false);
      });
  }, []);

  async function openCourse(course: Course) {
    setSelected(course);
    setMessage("");
    setErrorMessage("");
    const supabase = createClient();
    const [{ data: lessonData, error: lessonError }, { data: { user } }] = await Promise.all([
      supabase.from("course_lessons").select("id,title,content,sort_order,video_path,video_name,guide_path,guide_name").eq("course_id", course.id).order("sort_order"),
      supabase.auth.getUser(),
    ]);
    if (lessonError) {
      setErrorMessage("No pudimos cargar las lecciones.");
      return;
    }
    const lessonsWithUrls = await Promise.all(((lessonData ?? []) as Lesson[]).map(async (lesson) => {
      const [{ data: video }, { data: guide }] = await Promise.all([
        lesson.video_path ? supabase.storage.from("course-materials").createSignedUrl(lesson.video_path, 3600) : Promise.resolve({ data: null }),
        lesson.guide_path ? supabase.storage.from("course-materials").createSignedUrl(lesson.guide_path, 3600) : Promise.resolve({ data: null }),
      ]);
      return { ...lesson, videoUrl: video?.signedUrl, guideUrl: guide?.signedUrl };
    }));
    setLessons(lessonsWithUrls);
    if (user) {
      const { data } = await supabase.from("course_enrollments").select("id").eq("course_id", course.id).eq("user_id", user.id).maybeSingle();
      setEnrollment(data);
      if (data) {
        const { data: progress } = await supabase.from("course_progress").select("completed_lessons").eq("enrollment_id", data.id).maybeSingle();
        setCompleted(progress?.completed_lessons ?? 0);
      } else setCompleted(0);
    }
  }

  async function enroll() {
    if (!selected) return;
    const { data: { user } } = await createClient().auth.getUser();
    if (!user) {
      setErrorMessage("Necesitas iniciar sesión para inscribirte.");
      return;
    }
    const { data, error } = await createClient().from("course_enrollments").insert({ course_id: selected.id, user_id: user.id }).select("id").single();
    if (error) {
      setErrorMessage("No pudimos completar la inscripción.");
      return;
    }
    setEnrollment(data);
    setMessage("Te inscribiste al curso.");
  }

  async function markLesson() {
    if (!enrollment || completed >= lessons.length) return;
    const next = completed + 1;
    const { error } = await createClient().from("course_progress").upsert({ enrollment_id: enrollment.id, completed_lessons: next, updated_at: new Date().toISOString() });
    if (error) {
      setErrorMessage("No pudimos guardar tu progreso.");
      return;
    }
    setCompleted(next);
    setMessage(next === lessons.length ? "Curso completado." : "Progreso guardado.");
  }

  const categories = ["Todas", ...new Set(courses.map((course) => course.category))];
  const visibleCourses = courses.filter((course) => category === "Todas" || course.category === category);

  return <AppShell active="/cursos"><div className="container space-y-8 py-10">
    <section><p className="eyebrow">Aprendizaje compartido</p><h1 className="mt-2 text-4xl font-bold">Cursos</h1><p className="mt-2 reading-width muted">Aprende a tu ritmo con contenidos creados por la comunidad de Ganesha Tantra.</p></section>
    {message && <p role="status" className="rounded-lg border border-[var(--primary)] p-3 text-sm text-[var(--primary)]">{message}</p>}
    {errorMessage && <p role="alert" className="rounded-lg border border-[var(--accent)] p-3 text-sm text-[var(--accent)]">{errorMessage}</p>}
    {loading && <p className="muted">Cargando cursos...</p>}
    {!loading && courses.length === 0 && <div className="surface card"><h2 className="text-xl font-bold">Aún no hay cursos publicados</h2><p className="mt-2 muted">Vuelve pronto para descubrir nuevos contenidos.</p></div>}
    <div className="flex flex-wrap gap-2" role="toolbar" aria-label="Categorías de cursos">{categories.map((item) => <button key={item} type="button" className={`chip ${category === item ? "chip-green" : "surface"}`} onClick={() => setCategory(item)}>{item}</button>)}</div>
    <section className="grid gap-4 md:grid-cols-2" aria-label="Catálogo de cursos">
      {visibleCourses.map((course) => <article key={course.id} className="surface card space-y-4"><p className="eyebrow">{course.category}</p><h2 className="text-xl font-bold">{course.title}</h2><p className="muted">{course.description}</p><button type="button" className="btn btn-primary" onClick={() => void openCourse(course)}>Ver curso</button></article>)}
    </section>
    {selected && <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="course-title"><div className="surface card max-h-[90vh] w-full max-w-2xl space-y-5 overflow-y-auto"><div><p className="eyebrow">Curso gratuito</p><h2 id="course-title" className="mt-1 text-2xl font-bold">{selected.title}</h2><p className="mt-2 muted">{selected.description}</p></div>{!enrollment ? <button type="button" className="btn btn-primary" onClick={() => void enroll()}>Inscribirme</button> : <div className="space-y-3"><p className="text-sm muted">Progreso: {completed} de {lessons.length} lecciones</p>{lessons.map((lesson, index) => <article key={lesson.id} className={`elevated rounded-xl p-4 ${index < completed ? "opacity-70" : ""}`}><h3 className="font-bold">{index + 1}. {lesson.title}</h3><p className="mt-2 whitespace-pre-wrap text-sm muted">{lesson.content}</p>{lesson.videoUrl && <video className="mt-3 w-full rounded-lg" controls preload="metadata" src={lesson.videoUrl}><track kind="captions" /></video>}{lesson.guideUrl && <a className="mt-3 inline-flex btn btn-secondary" href={lesson.guideUrl} target="_blank" rel="noreferrer">Abrir guía PDF{lesson.guide_name ? `: ${lesson.guide_name}` : ""}</a>}</article>)}<button type="button" className="btn btn-primary" disabled={completed >= lessons.length || lessons.length === 0} onClick={() => void markLesson()}>{completed >= lessons.length ? "Curso completado" : "Marcar siguiente lección"}</button></div>}<button type="button" className="btn btn-ghost" onClick={() => setSelected(null)}>Cerrar</button></div></div>}
  </div></AppShell>;
}
