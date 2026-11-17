"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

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
  videoFile?: File;
  guideFile?: File;
};

function cleanFileName(name: string) {
  return name.normalize("NFKD").replace(/[^\w.-]+/g, "-").replace(/-+/g, "-").toLowerCase();
}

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
    const { data, error } = await createClient().from("courses").select("id,category,title,description,status").order("created_at", { ascending: false });
    if (error) {
      setErrorMessage("No pudimos cargar los cursos.");
      return;
    }
    setCourses((data ?? []) as Course[]);
  }

  useEffect(() => {
    const supabase = createClient();
    void supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return router.replace("/auth/login?redirect=/admin/cursos");
      const { data: profile } = await supabase.from("profiles").select("role,is_suspended").eq("id", user.id).single();
      if (!profile || !["moderador", "super"].includes(profile.role) || profile.is_suspended) return router.replace("/explorar");
      setCheckingAccess(false);
      await loadCourses();
    });
  }, [router]);

  async function createCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setMessage("");
    const { data: { user } } = await createClient().auth.getUser();
    if (!user) return;
    const supabase = createClient();
    const { data: course, error } = await supabase.from("courses").insert({
      creator_id: user.id,
      category,
      title: title.trim(),
      description: description.trim(),
      status: "borrador",
    }).select("id").single();
    if (error || !course) {
      setErrorMessage("No pudimos crear el curso.");
      return;
    }
    const lessonRows = lessonsText.split("\n").map((line) => line.trim()).filter(Boolean).map((line, index) => {
      const [lessonTitle, ...content] = line.split("|");
      return { course_id: course.id, title: lessonTitle.trim(), content: content.join("|").trim() || lessonTitle.trim(), sort_order: index };
    });
    if (lessonRows.length === 0 || lessonRows.some((lesson) => lesson.content.length < 10)) {
      setErrorMessage("Añade al menos una lección con formato: Título | contenido.");
      await supabase.from("courses").delete().eq("id", course.id);
      return;
    }
    const { error: lessonError } = await supabase.from("course_lessons").insert(lessonRows);
    if (lessonError) {
      setErrorMessage("No pudimos guardar las lecciones.");
      await supabase.from("courses").delete().eq("id", course.id);
      return;
    }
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
    const { data, error } = await createClient().from("course_lessons").select("id,title,content,sort_order,video_path,video_name,guide_path,guide_name").eq("course_id", course.id).order("sort_order");
    if (error) {
      setErrorMessage("No pudimos cargar las lecciones del curso.");
      return;
    }
    setEditing(course);
    setEditTitle(course.title);
    setEditDescription(course.description);
    setEditCategory(course.category);
    setEditLessons((data ?? []) as Lesson[]);
  }

  function updateLesson(index: number, patch: Partial<Lesson>) {
    setEditLessons((current) => current.map((lesson, lessonIndex) => lessonIndex === index ? { ...lesson, ...patch } : lesson));
  }

  async function uploadMaterial(courseId: string, lessonId: string, file: File, kind: "video" | "guide", previousPath?: string | null) {
      const allowedTypes = kind === "video" ? ["video/mp4", "video/webm", "video/quicktime"] : ["application/pdf"];
      const maxBytes = kind === "video" ? 200 * 1024 * 1024 : 10 * 1024 * 1024;
      if (!allowedTypes.includes(file.type)) throw new Error(`El archivo seleccionado no es un ${kind === "video" ? "video compatible" : "PDF"}.`);
      if (file.size < 1 || file.size > maxBytes) throw new Error(`${kind === "video" ? "El video" : "La guía PDF"} supera el tamaño permitido.`);
    const supabase = createClient();
    if (previousPath) await supabase.storage.from("course-materials").remove([previousPath]);
    const path = `${courseId}/${lessonId}/${kind}-${Date.now()}-${cleanFileName(file.name)}`;
    const { error } = await supabase.storage.from("course-materials").upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw new Error(`No pudimos subir ${kind === "video" ? "el video" : "la guía PDF"}.`);
    return path;
  }

  async function saveEditor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    setErrorMessage("");
    setMessage("");
    const supabase = createClient();
    try {
      const { error: courseError } = await supabase.from("courses").update({
        title: editTitle.trim(),
        description: editDescription.trim(),
        category: editCategory,
        updated_at: new Date().toISOString(),
      }).eq("id", editing.id);
      if (courseError) throw new Error("No pudimos actualizar el curso.");

      for (const [index, lesson] of editLessons.entries()) {
        let lessonId = lesson.id;
        if (lessonId) {
          const { error } = await supabase.from("course_lessons").update({
            title: lesson.title.trim(),
            content: lesson.content.trim(),
            sort_order: index,
          }).eq("id", lessonId);
          if (error) throw new Error("No pudimos actualizar una lección.");
        } else {
          const { data, error } = await supabase.from("course_lessons").insert({
            course_id: editing.id,
            title: lesson.title.trim(),
            content: lesson.content.trim(),
            sort_order: index,
          }).select("id").single();
          if (error || !data) throw new Error("No pudimos crear una lección.");
          lessonId = data.id;
        }
        if (!lessonId) throw new Error("La lección no tiene un identificador válido.");
        if (lesson.videoFile) {
          const path = await uploadMaterial(editing.id, lessonId, lesson.videoFile, "video", lesson.video_path);
          const { error } = await supabase.from("course_lessons").update({ video_path: path, video_name: lesson.videoFile.name }).eq("id", lessonId);
          if (error) throw new Error("El video se subió, pero no pudimos asociarlo a la lección.");
        }
        if (lesson.guideFile) {
          const path = await uploadMaterial(editing.id, lessonId, lesson.guideFile, "guide", lesson.guide_path);
          const { error } = await supabase.from("course_lessons").update({ guide_path: path, guide_name: lesson.guideFile.name }).eq("id", lessonId);
          if (error) throw new Error("La guía se subió, pero no pudimos asociarla a la lección.");
        }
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
    const supabase = createClient();
    if (nextStatus === "publicado") {
      const { count, error: lessonError } = await supabase.from("course_lessons").select("id", { count: "exact", head: true }).eq("course_id", course.id);
      if (lessonError || !count) {
        setErrorMessage("Añade al menos una lección antes de publicar el curso.");
        return;
      }
    }
    const { error } = await supabase.from("courses").update({ status: nextStatus, updated_at: new Date().toISOString() }).eq("id", course.id);
    if (error) {
      setErrorMessage("No pudimos actualizar el estado del curso.");
      return;
    }
    setMessage(nextStatus === "publicado" ? "Curso publicado." : "Curso archivado.");
    await loadCourses();
  }

  if (checkingAccess) return <AppShell><div className="container py-16 text-center muted">Comprobando permisos...</div></AppShell>;
  return <AppShell active="/admin/cursos"><div className="container space-y-8 py-10">
    <section className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Gestión de contenidos</p><h1 className="mt-2 text-4xl font-bold">Gestionar cursos</h1><p className="mt-2 muted">Administra cursos, lecciones, videos y guías PDF desde un espacio privado.</p></div><button type="button" className="btn btn-primary" onClick={() => setShowCreate((current) => !current)}>{showCreate ? "Cerrar formulario" : "Añadir curso"}</button></section>
    {message && <p role="status" className="rounded-lg border border-[var(--primary)] p-3 text-sm text-[var(--primary)]">{message}</p>}
    {errorMessage && <p role="alert" className="rounded-lg border border-[var(--accent)] p-3 text-sm text-[var(--accent)]">{errorMessage}</p>}
    {showCreate && <form className="surface card space-y-4" onSubmit={createCourse}><h2 className="text-xl font-bold">Añadir curso</h2><select className="field" value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select><input className="field" required minLength={2} maxLength={120} placeholder="Título" value={title} onChange={(event) => setTitle(event.target.value)} /><textarea className="field min-h-28" required minLength={10} maxLength={1000} placeholder="Descripción" value={description} onChange={(event) => setDescription(event.target.value)} /><textarea className="field min-h-40" required placeholder={"Una lección por línea: Título | contenido"} value={lessonsText} onChange={(event) => setLessonsText(event.target.value)} /><p className="text-sm muted">Después de crear el borrador podrás editar cada lección y subir su video o guía PDF.</p><button className="btn btn-primary" type="submit">Crear curso</button></form>}
    <section className="grid gap-4 md:grid-cols-2" aria-label="Cursos administrables">{courses.map((course) => <article key={course.id} className="surface card"><p className="eyebrow">{course.category}</p><h2 className="font-bold">{course.title}</h2><p className="mt-2 text-sm muted">{course.description}</p><div className="mt-3 flex flex-wrap items-center gap-2"><span className="chip chip-warm">{course.status}</span><button type="button" className="btn btn-secondary" onClick={() => void openEditor(course)}>Editar</button><button type="button" className="btn btn-ghost" onClick={() => void togglePublished(course)}>{course.status === "publicado" ? "Archivar" : "Publicar"}</button></div></article>)}</section>
    {editing && <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="edit-course-title"><form className="surface card max-h-[92vh] w-full max-w-3xl space-y-5 overflow-y-auto" onSubmit={saveEditor}><div className="flex items-start justify-between gap-4"><div><p className="eyebrow">Editor de curso</p><h2 id="edit-course-title" className="mt-1 text-2xl font-bold">Editar curso</h2></div><button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cerrar</button></div><select className="field" value={editCategory} onChange={(event) => setEditCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select><input className="field" required minLength={2} maxLength={120} value={editTitle} onChange={(event) => setEditTitle(event.target.value)} /><textarea className="field min-h-28" required minLength={10} maxLength={1000} value={editDescription} onChange={(event) => setEditDescription(event.target.value)} /><div className="space-y-4"><div className="flex items-center justify-between"><h3 className="text-lg font-bold">Lecciones y materiales</h3><button type="button" className="btn btn-secondary" onClick={() => setEditLessons((current) => [...current, { title: "", content: "", sort_order: current.length }])}>Añadir lección</button></div>{editLessons.map((lesson, index) => <fieldset key={lesson.id ?? `new-${index}`} className="elevated space-y-3 rounded-xl p-4"><legend className="px-1 text-sm font-bold">Lección {index + 1}</legend><input className="field" required minLength={2} maxLength={120} placeholder="Título de la lección" value={lesson.title} onChange={(event) => updateLesson(index, { title: event.target.value })} /><textarea className="field min-h-28" required minLength={10} maxLength={5000} placeholder="Contenido de la lección" value={lesson.content} onChange={(event) => updateLesson(index, { content: event.target.value })} /><div className="grid gap-3 md:grid-cols-2"><label className="text-sm">Video MP4/WebM<input className="field mt-1" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(event) => updateLesson(index, { videoFile: event.target.files?.[0] })} />{lesson.video_name && <span className="muted">Actual: {lesson.video_name}</span>}</label><label className="text-sm">Guía PDF<input className="field mt-1" type="file" accept="application/pdf" onChange={(event) => updateLesson(index, { guideFile: event.target.files?.[0] })} />{lesson.guide_name && <span className="muted">Actual: {lesson.guide_name}</span>}</label></div></fieldset>)}</div><div className="flex flex-wrap gap-2"><button className="btn btn-primary" type="submit" disabled={saving}>{saving ? "Guardando..." : "Guardar cambios"}</button><button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancelar</button></div></form></div>}
  </div></AppShell>;
}
