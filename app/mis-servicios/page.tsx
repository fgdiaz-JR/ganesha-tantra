"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import { AppShell } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";

type Skill = { id: string; title: string };
type Service = {
  id: string;
  title: string;
  category: string;
  description: string;
  modality: "virtual" | "presencial" | "hibrida";
  location: string | null;
  availability: string | null;
  duration: string | null;
  barter_terms: string;
  status: "borrador" | "activo" | "pausado" | "cerrado";
  skill_id: string;
  skill_title: string;
  images: string[];
};
type ServiceForm = {
  title: string;
  category: string;
  description: string;
  modality: "virtual" | "presencial" | "hibrida";
  location: string;
  availability: string;
  duration: string;
  barter_terms: string;
  skill_id: string;
  status: "borrador" | "activo";
};

const initialForm: ServiceForm = {
  title: "", category: "", description: "", modality: "virtual", location: "",
  availability: "", duration: "", barter_terms: "", skill_id: "", status: "borrador",
};

export default function ServiciosPage() {
  const [form, setForm] = useState<ServiceForm>(initialForm);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [images, setImages] = useState<File[]>([]);
  const [activeCount, setActiveCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function loadData() {
      const supabase = createClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        setErrorMessage("No pudimos comprobar tu sesión. Vuelve a iniciar sesión.");
        setLoading(false);
        return;
      }
      const [{ data: skillData, error: skillsError }, { data: serviceData, error: servicesError }] = await Promise.all([
        supabase.from("skills").select("id,title").eq("profile_id", user.id).eq("status", "activa").order("title"),
        supabase.from("services").select("id,title,category,description,modality,location,availability,duration,barter_terms,status,skill_id,skills(title),service_images(storage_path)").eq("owner_id", user.id).order("created_at", { ascending: false }),
      ]);
      if (skillsError || servicesError) setErrorMessage("No pudimos cargar tus datos. Inténtalo de nuevo.");
      setSkills(skillData ?? []);
      setServices((serviceData ?? []).map((service) => {
        const relatedSkill = Array.isArray(service.skills) ? service.skills[0] : service.skills;
        return {
          ...service,
          skill_title: relatedSkill?.title ?? "Habilidad no disponible",
          images: (service.service_images ?? []).map((image) => supabase.storage.from("service-images").getPublicUrl(image.storage_path).data.publicUrl),
        };
      }) as Service[]);
      setActiveCount((serviceData ?? []).filter((service) => service.status === "activo").length);
      setLoading(false);
    }
    void loadData();
  }, []);

  function updateField(field: keyof ServiceForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function selectImages(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    if (selected.length > 3) {
      setErrorMessage("Puedes adjuntar hasta 3 imágenes por servicio.");
      return;
    }
    if (selected.some((file) => file.size > 5 * 1024 * 1024)) {
      setErrorMessage("Cada imagen debe pesar menos de 5 MB.");
      return;
    }
    setImages(selected);
    setErrorMessage("");
  }

  async function saveService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");
    if (!form.skill_id) {
      setErrorMessage("Selecciona una habilidad relacionada antes de guardar.");
      return;
    }
    const editingActiveService = editingServiceId ? services.find((service) => service.id === editingServiceId)?.status === "activo" : false;
    if (form.status === "activo" && activeCount >= 5 && !editingActiveService) {
      setErrorMessage("Ya tienes 5 servicios activos, que es el máximo permitido.");
      return;
    }
    setIsSaving(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setErrorMessage("Tu sesión terminó. Vuelve a iniciar sesión.");
      setIsSaving(false);
      return;
    }
    const serviceValues = {
      skill_id: form.skill_id,
      title: form.title.trim(),
      category: form.category.trim(),
      description: form.description.trim(),
      modality: form.modality,
      location: form.location.trim() || null,
      availability: form.availability.trim() || null,
      duration: form.duration.trim() || null,
      barter_terms: form.barter_terms.trim(),
      status: form.status,
    };
    let serviceId = editingServiceId;
    if (editingServiceId) {
      const { error: serviceError } = await supabase.from("services").update(serviceValues).eq("id", editingServiceId).eq("owner_id", user.id);
      if (serviceError) {
        setErrorMessage("No pudimos actualizar el servicio. Revisa los campos y sus límites.");
        setIsSaving(false);
        return;
      }
    } else {
      const { data: service, error: serviceError } = await supabase.from("services").insert({
        owner_id: user.id,
        ...serviceValues,
      }).select("id").single();
      if (serviceError || !service) {
        setErrorMessage("No pudimos guardar el servicio. Revisa los campos y sus límites.");
        setIsSaving(false);
        return;
      }
      serviceId = service.id;
    }

    const uploadedPaths: string[] = [];
    if (editingServiceId && images.length > 0) {
      const { data: previousImages } = await supabase.from("service_images").select("storage_path").eq("service_id", editingServiceId);
      if (previousImages && previousImages.length > 0) {
        await supabase.storage.from("service-images").remove(previousImages.map((image) => image.storage_path));
        await supabase.from("service_images").delete().eq("service_id", editingServiceId);
      }
    }
    for (const [index, image] of images.entries()) {
      const extension = image.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${serviceId}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("service-images").upload(path, image, { upsert: false });
      if (uploadError) {
        for (const uploadedPath of uploadedPaths) await supabase.storage.from("service-images").remove([uploadedPath]);
        if (!editingServiceId) await supabase.from("services").delete().eq("id", serviceId);
        setErrorMessage(editingServiceId ? "El servicio se actualizó, pero no pudimos subir sus nuevas imágenes." : "El servicio no se guardó porque una imagen no pudo subirse.");
        setIsSaving(false);
        return;
      }
      uploadedPaths.push(path);
      const { error: imageError } = await supabase.from("service_images").insert({ service_id: serviceId, storage_path: path, sort_order: index });
      if (imageError) {
        for (const uploadedPath of uploadedPaths) await supabase.storage.from("service-images").remove([uploadedPath]);
        if (!editingServiceId) await supabase.from("services").delete().eq("id", serviceId);
        setErrorMessage(editingServiceId ? "El servicio se actualizó, pero no pudimos registrar sus nuevas imágenes." : "El servicio no se guardó porque no pudimos registrar sus imágenes.");
        setIsSaving(false);
        return;
      }
    }
    setForm(initialForm);
    setImages([]);
    setEditingServiceId(null);
    setShowForm(false);
    await loadServices();
    setMessage(editingServiceId ? "Servicio actualizado correctamente." : form.status === "activo" ? "Servicio publicado correctamente." : "Borrador guardado correctamente.");
    setIsSaving(false);
  }

  function editService(service: Service) {
    setEditingServiceId(service.id);
    setForm({
      title: service.title,
      category: service.category,
      description: service.description,
      modality: service.modality,
      location: service.location ?? "",
      availability: service.availability ?? "",
      duration: service.duration ?? "",
      barter_terms: service.barter_terms,
      skill_id: service.skill_id,
      status: service.status === "activo" ? "activo" : "borrador",
    });
    setImages([]);
    setShowForm(true);
    setMessage("");
    setErrorMessage("");
  }

  async function loadServices() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("services").select("id,title,category,description,modality,location,availability,duration,barter_terms,status,skill_id,skills(title),service_images(storage_path)").eq("owner_id", user.id).order("created_at", { ascending: false });
    setServices((data ?? []).map((service) => {
      const relatedSkill = Array.isArray(service.skills) ? service.skills[0] : service.skills;
      return {
        ...service,
        skill_title: relatedSkill?.title ?? "Habilidad no disponible",
        images: (service.service_images ?? []).map((image) => supabase.storage.from("service-images").getPublicUrl(image.storage_path).data.publicUrl),
      };
    }) as Service[]);
    setActiveCount((data ?? []).filter((service) => service.status === "activo").length);
  }

  return (
    <AppShell active="/mis-servicios">
      <div className="container space-y-8 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Mi espacio</p><h1 className="mt-2 text-4xl font-bold">Mis servicios</h1><p className="mt-2 muted">Puedes mantener hasta 5 servicios activos. Los trueques no usan dinero.</p></div><button type="button" className="btn btn-primary" onClick={() => { setShowForm((current) => !current); setMessage(""); setErrorMessage(""); }}>{showForm ? "Cerrar formulario" : "Añadir servicio"}</button></div>
        {!loading && services.length === 0 && <div className="surface card"><h2 className="text-xl font-bold">Aún no tienes servicios</h2><p className="mt-2 muted">Añade tu primera oferta de trueque para que aparezca aquí.</p></div>}
        {services.length > 0 && <div className="grid gap-5 md:grid-cols-2">{services.map((service) => <article key={service.id} className="surface card space-y-3"><div className="flex items-start justify-between gap-3"><div><p className="eyebrow">{service.category}</p><h2 className="mt-1 text-xl font-bold">{service.title}</h2></div><span className={`chip ${service.status === "activo" ? "chip-green" : "chip-warm"}`}>{service.status}</span></div><p className="muted">{service.description}</p><dl className="grid gap-2 text-sm"><div><dt className="font-bold">Habilidad</dt><dd className="muted">{service.skill_title}</dd></div><div><dt className="font-bold">Modalidad</dt><dd className="muted">{service.modality}{service.location ? ` · ${service.location}` : ""}</dd></div><div><dt className="font-bold">Disponibilidad</dt><dd className="muted">{service.availability || "Por acordar"}</dd></div><div><dt className="font-bold">Trueque propuesto</dt><dd className="muted">{service.barter_terms}</dd></div></dl>{service.images.length > 0 && <div className="grid grid-cols-3 gap-2">{service.images.map((image) => <Image unoptimized key={image} src={image} alt="" width={320} height={320} className="aspect-square w-full rounded-lg object-cover" />)}</div>}<button type="button" className="btn btn-secondary w-full" onClick={() => editService(service)}>Editar servicio</button></article>)}</div>}
        {showForm && <form className="surface card space-y-5" onSubmit={saveService}>
          {loading ? <p className="muted">Cargando tus habilidades...</p> : <>
            <p className="font-bold">{editingServiceId ? "Editar servicio" : "Publicar servicio"}</p>
            {skills.length === 0 && <p className="rounded-lg border border-[var(--accent)] p-3 text-sm text-[var(--accent)]">Primero guarda al menos una habilidad en <a className="font-bold underline" href="/perfil">Mi perfil</a>.</p>}
            <div className="grid gap-5 md:grid-cols-2">
              <div><label htmlFor="service-title" className="font-bold">Título del servicio</label><p className="text-sm muted">Entre 2 y 50 caracteres.</p><input id="service-title" required minLength={2} maxLength={50} className="field mt-2" value={form.title} onChange={(event) => updateField("title", event.target.value)} placeholder="Ej. Diseño de logotipo" /></div>
              <div><label htmlFor="category" className="font-bold">Categoría</label><input id="category" required minLength={2} maxLength={80} className="field mt-2" value={form.category} onChange={(event) => updateField("category", event.target.value)} placeholder="Ej. Diseño y creatividad" /></div>
            </div>
            <div><label htmlFor="skill" className="font-bold">Habilidad relacionada</label><select id="skill" required className="field mt-2" value={form.skill_id} onChange={(event) => updateField("skill_id", event.target.value)}><option value="">Selecciona una habilidad</option>{skills.map((skill) => <option key={skill.id} value={skill.id}>{skill.title}</option>)}</select></div>
            <div><label htmlFor="description" className="font-bold">Descripción</label><p className="text-sm muted">Entre 10 y 400 caracteres. Usa frases cortas.</p><textarea id="description" required minLength={10} maxLength={400} className="field mt-2 min-h-28" value={form.description} onChange={(event) => updateField("description", event.target.value)} /></div>
            <div className="grid gap-5 md:grid-cols-2">
              <div><label htmlFor="modality" className="font-bold">Modalidad</label><select id="modality" className="field mt-2" value={form.modality} onChange={(event) => updateField("modality", event.target.value)}><option value="virtual">Virtual</option><option value="presencial">Presencial</option><option value="hibrida">Híbrida</option></select></div>
              <div><label htmlFor="location" className="font-bold">Ubicación</label><input id="location" maxLength={120} className="field mt-2" value={form.location} onChange={(event) => updateField("location", event.target.value)} /></div>
              <div><label htmlFor="availability" className="font-bold">Disponibilidad</label><input id="availability" maxLength={120} className="field mt-2" value={form.availability} onChange={(event) => updateField("availability", event.target.value)} /></div>
              <div><label htmlFor="duration" className="font-bold">Duración</label><input id="duration" maxLength={120} className="field mt-2" placeholder="Ej. 1 hora" value={form.duration} onChange={(event) => updateField("duration", event.target.value)} /></div>
            </div>
            <div><label htmlFor="barter" className="font-bold">¿Qué trueque propones?</label><input id="barter" required minLength={2} maxLength={280} className="field mt-2" value={form.barter_terms} onChange={(event) => updateField("barter_terms", event.target.value)} placeholder="Ej. Intercambio por apoyo en fotografía" /></div>
            <div><label htmlFor="images" className="font-bold">Imágenes del servicio</label><p className="text-sm muted">{editingServiceId ? "Selecciona nuevas imágenes solo si quieres reemplazar las actuales." : "Hasta 3 imágenes, 5 MB cada una."}</p><input id="images" type="file" accept="image/png,image/jpeg,image/webp" multiple className="field mt-2" onChange={selectImages} /></div>
            <div><label htmlFor="status" className="font-bold">Estado</label><select id="status" className="field mt-2" value={form.status} onChange={(event) => updateField("status", event.target.value)}><option value="borrador">Guardar como borrador</option><option value="activo">Publicar ahora</option></select></div>
            {errorMessage && <p role="alert" className="rounded-lg border border-[var(--accent)] p-3 text-sm text-[var(--accent)]">{errorMessage}</p>}
            {message && <p role="status" className="rounded-lg border border-[var(--primary)] p-3 text-sm text-[var(--primary)]">{message}</p>}
            <div className="flex justify-end"><button className="btn btn-primary" disabled={loading || isSaving || skills.length === 0} type="submit">{isSaving ? "Guardando..." : editingServiceId ? "Actualizar servicio" : "Guardar servicio"}</button></div>
          </>}
        </form>}
      </div>
    </AppShell>
  );
}
