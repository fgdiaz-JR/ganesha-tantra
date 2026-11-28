"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { apiJson, apiRequest, ApiClientError } from "@/lib/api/client";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { AccessibleDialog } from "@/components/AccessibleDialog";

const categories = ["Oficios Prácticos", "Tecnología y Competencias Digitales", "Emprendimiento y Finanzas"];
type CourseStatus = "borrador" | "publicado" | "archivado";
type Course = { id: string; category: string; title: string; description: string; status: CourseStatus };
type Lesson = {
  id?: string;
  title: string;
  content: string;
  sort_order: number;
  video_path?: string | null;
  video_name?: string | null;
  guide_path?: string | null;
  guide_name?: string | null;
  captions_path?: string | null;
  captions_name?: string | null;
  videoFile?: File;
  guideFile?: File;
  captionsFile?: File;
};

export default function GestionCursosPage() {
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const [lessonsText, setLessonsText] = useState("");
  const [editing, setEditing] = useState<Course | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCategory, setEditCategory] = useState(categories[0]);
  const [editLessons, setEditLessons] = useState<Lesson[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [message, setMessage] = useState("");
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadCourses() {
    const { courses } = await apiRequest<{ courses: Course[] }>("/api/v1/courses?manage=true");
    setCourses(courses);
  }

  useEffect(() => {
    // The initial request synchronizes this page with the protected API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadCourses().then(() => setCheckingAccess(false)).catch((error: unknown) => {
      if (error instanceof ApiClientError && error.status === 401) router.replace("/auth/login?redirect=/admin/cursos");
      else if (error instanceof ApiClientError && error.status === 403) router.replace("/explorar");
      else { setErrorMessage("No pudimos cargar los cursos."); setCheckingAccess(false); }
    });
  }, [router]);

  async function createCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setMessage("");
    const lessonRows = lessonsText.split("\n").map((line) => line.trim()).filter(Boolean).map((line, index) => {
      const [lessonTitle, ...content] = line.split("|");
      return { title: lessonTitle.trim(), content: content.join("|").trim(), sort_order: index };
    });
    if (lessonRows.length === 0 || lessonRows.some((lesson) => lesson.content.length < 10)) {
      setErrorMessage("Añade al menos una lección con formato: Título | contenido.");
      return;
    }
    try {
      await apiRequest("/api/v1/courses", apiJson("POST", { action: "create", category, title: title.trim(), description: description.trim(), lessons: lessonRows }));
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : "No pudimos crear el curso."); return; }
    setTitle("");
    setDescription("");
    setCategory(categories[0]);
    setLessonsText("");
    setShowCreate(false);
    setMessage("Curso creado como borrador. Pulsa Editar para añadir videos y guías PDF.");
    await loadCourses();
  }

  async function openEditor(course: Course) {
    setErrorMessage("");
    let data: { course: Course; lessons: Lesson[] };
    try { data = await apiRequest(`/api/v1/courses/${course.id}?manage=true`); }
    catch { setErrorMessage("No pudimos cargar las lecciones del curso."); return; }
    setEditing(course);
    setEditTitle(data.course.title);
    setEditDescription(data.course.description);
    setEditCategory(data.course.category);
    setEditLessons(data.lessons);
  }

  function updateLesson(index: number, patch: Partial<Lesson>) {
    setEditLessons((current) => current.map((lesson, lessonIndex) => lessonIndex === index ? { ...lesson, ...patch } : lesson));
  }

  async function uploadMaterial(courseId: string, lessonId: string, file: File, kind: "video" | "guide" | "captions") {
      const allowedTypes = kind === "video" ? ["video/mp4", "video/webm", "video/quicktime"] : kind === "guide" ? ["application/pdf"] : ["text/vtt"];
      const maxBytes = kind === "video" ? 200 * 1024 * 1024 : kind === "guide" ? 10 * 1024 * 1024 : 2 * 1024 * 1024;
      if (!allowedTypes.includes(file.type)) throw new Error(kind === "captions" ? "Los subtítulos deben estar en formato WebVTT (.vtt)." : `El archivo seleccionado no es un ${kind === "video" ? "video compatible" : "PDF"}.`);
      if (file.size < 1 || file.size > maxBytes) throw new Error(`${kind === "video" ? "El video" : kind === "guide" ? "La guía PDF" : "Los subtítulos"} supera el tamaño permitido.`);
    const prepared = await apiRequest<{ path: string; token: string }>("/api/v1/course-materials", apiJson("POST", { action: "prepare", courseId, lessonId, kind, fileName: file.name, contentType: file.type, size: file.size }));
    const { error } = await createClient().storage.from("course-materials").uploadToSignedUrl(prepared.path, prepared.token, file, { contentType: file.type });
    if (error) throw new Error(`No pudimos subir ${kind === "video" ? "el video" : kind === "guide" ? "la guía PDF" : "los subtítulos"}.`);
    await apiRequest("/api/v1/course-materials", apiJson("PATCH", { action: "complete", courseId, lessonId, kind, path: prepared.path, fileName: file.name }));
  }

  async function saveEditor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    setErrorMessage("");
    setMessage("");
    try {
      if (editLessons.some((lesson) => (lesson.videoFile || lesson.video_path) && !(lesson.captionsFile || lesson.captions_path))) throw new Error("Cada video necesita un archivo de subtítulos WebVTT para poder guardarse y publicarse.");
      const saved = await apiRequest<{ lessons: Lesson[] }>(`/api/v1/courses/${editing.id}`, apiJson("PATCH", { action: "update", title: editTitle.trim(), description: editDescription.trim(), category: editCategory, lessons: editLessons.map(({ id, title: lessonTitle, content }) => ({ id, title: lessonTitle.trim(), content: content.trim() })) }));
      for (const [index, lesson] of editLessons.entries()) {
        const lessonId = saved.lessons[index]?.id;
        if (!lessonId) throw new Error("No pudimos identificar una de las lecciones guardadas.");
        if (lesson.videoFile) await uploadMaterial(editing.id, lessonId, lesson.videoFile, "video");
        if (lesson.guideFile) await uploadMaterial(editing.id, lessonId, lesson.guideFile, "guide");
        if (lesson.captionsFile) await uploadMaterial(editing.id, lessonId, lesson.captionsFile, "captions");
      }
      setEditing(null);
      setMessage("Curso y materiales guardados correctamente.");
      await loadCourses();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "No pudimos guardar los cambios.");
    } finally {
      setSaving(false);
    }
  }

  async function togglePublished(course: Course) {
    const nextStatus = course.status === "publicado" ? "archivado" : "publicado";
    try { await apiRequest(`/api/v1/courses/${course.id}`, apiJson("PATCH", { action: nextStatus === "publicado" ? "publish" : "archive" })); }
    catch (error) { setErrorMessage(error instanceof Error ? error.message : "No pudimos actualizar el estado del curso."); return; }
    setMessage(nextStatus === "publicado" ? "Curso publicado." : "Curso archivado.");
    await loadCourses();
  }

  if (checkingAccess) return <AppShell><div className="container py-16 text-center muted">Comprobando permisos...</div></AppShell>;
  return <AppShell active="/admin/cursos"><div className="container space-y-8 py-10">
    <section className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Gestión de contenidos</p><h1 className="mt-2 text-3xl sm:text-4xl font-bold">Gestionar cursos</h1><p className="mt-2 muted">Administra cursos, lecciones, videos y guías PDF desde un espacio privado.</p></div><button type="button" className="btn btn-primary" onClick={() => setShowCreate((current) => !current)}>{showCreate ? "Cerrar formulario" : "Añadir curso"}</button></section>
    {message && <p role="status" className="rounded-lg border border-[var(--primary)] p-3 text-sm text-[var(--primary)]">{message}</p>}
    {errorMessage && <p role="alert" className="rounded-lg border border-[var(--accent)] p-3 text-sm text-[var(--accent)]">{errorMessage}</p>}
    {showCreate && <form className="surface card space-y-4" onSubmit={createCourse}><h2 className="text-xl font-bold">Añadir curso</h2><select className="field" value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select><input className="field" required minLength={2} maxLength={120} placeholder="Título" value={title} onChange={(event) => setTitle(event.target.value)} /><textarea className="field min-h-28" required minLength={10} maxLength={1000} placeholder="Descripción" value={description} onChange={(event) => setDescription(event.target.value)} /><textarea className="field min-h-40" required placeholder={"Una lección por línea: Título | contenido"} value={lessonsText} onChange={(event) => setLessonsText(event.target.value)} /><p className="text-sm muted">Después de crear el borrador podrás editar cada lección y subir su video o guía PDF.</p><button className="btn btn-primary" type="submit">Crear curso</button></form>}
    <section className="grid gap-4 lg:grid-cols-2" aria-label="Cursos administrables">{courses.map((course) => <article key={course.id} className="surface card"><p className="eyebrow">{course.category}</p><h2 className="font-bold">{course.title}</h2><p className="mt-2 text-sm muted">{course.description}</p><div className="mt-3 flex flex-wrap items-center gap-2"><span className="chip chip-warm">{course.status}</span><button type="button" className="btn btn-secondary" onClick={() => void openEditor(course)}>Editar</button><button type="button" className="btn btn-ghost" onClick={() => void togglePublished(course)}>{course.status === "publicado" ? "Archivar" : "Publicar"}</button></div></article>)}</section>
    {editing && <AccessibleDialog titleId="edit-course-title" className="surface card modal-panel space-y-5" onClose={() => setEditing(null)}><form className="space-y-5" onSubmit={saveEditor}><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="eyebrow">Editor de curso</p><h2 id="edit-course-title" className="mt-1 text-2xl font-bold">Editar curso</h2></div><button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cerrar</button></div><label className="block">Categoría<select className="field mt-1" value={editCategory} onChange={(event) => setEditCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label><label className="block">Título del curso<input className="field mt-1" required minLength={2} maxLength={120} value={editTitle} onChange={(event) => setEditTitle(event.target.value)} /></label><label className="block">Descripción<textarea className="field mt-1 min-h-28" required minLength={10} maxLength={1000} value={editDescription} onChange={(event) => setEditDescription(event.target.value)} /></label><div className="space-y-4"><div className="flex flex-wrap items-center justify-between"><h3 className="text-lg font-bold">Lecciones y materiales</h3><button type="button" className="btn btn-secondary" onClick={() => setEditLessons((current) => [...current, { title: "", content: "", sort_order: current.length }])}>Añadir lección</button></div>{editLessons.map((lesson, index) => <fieldset key={lesson.id ?? `new-${index}`} className="elevated space-y-3 rounded-xl p-4"><legend className="px-1 text-sm font-bold">Lección {index + 1}</legend><label className="block">Título de la lección<input className="field mt-1" required minLength={2} maxLength={120} value={lesson.title} onChange={(event) => updateLesson(index, { title: event.target.value })} /></label><label className="block">Contenido de la lección<textarea className="field mt-1 min-h-28" required minLength={10} maxLength={5000} value={lesson.content} onChange={(event) => updateLesson(index, { content: event.target.value })} /></label><div className="grid gap-3 lg:grid-cols-2"><label className="text-sm">Video MP4/WebM, hasta 200 MB<input className="field mt-1" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(event) => updateLesson(index, { videoFile: event.target.files?.[0] })} />{lesson.video_name && <span className="muted">Actual: {lesson.video_name}</span>}</label><label className="text-sm">Subtítulos WebVTT (.vtt), hasta 2 MB<input className="field mt-1" type="file" accept=".vtt,text/vtt" onChange={(event) => updateLesson(index, { captionsFile: event.target.files?.[0] })} />{lesson.captions_name && <span className="muted">Actual: {lesson.captions_name}</span>}</label><label className="text-sm">Guía PDF, hasta 10 MB<input className="field mt-1" type="file" accept="application/pdf" onChange={(event) => updateLesson(index, { guideFile: event.target.files?.[0] })} />{lesson.guide_name && <span className="muted">Actual: {lesson.guide_name}</span>}</label></div></fieldset>)}</div>{errorMessage && <p role="alert" className="rounded-lg border border-[var(--accent)] p-3 text-sm">{errorMessage}</p>}<div className="flex flex-wrap gap-2"><button className="btn btn-primary" type="submit" disabled={saving}>{saving ? "Guardando..." : "Guardar cambios"}</button><button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancelar</button></div></form></AccessibleDialog>}
  </div></AppShell>;
}
