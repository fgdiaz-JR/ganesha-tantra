"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AppShell } from "@/components/AppShell";
import { apiRequest } from "@/lib/api/client";

type Profile = {
  public_name: string;
  bio: string;
  location: string;
  availability: string;
  experience: string;
  portfolio_url: string;
  avatar_path: string | null;
};

const emptyProfile: Profile = {
  public_name: "",
  bio: "",
  location: "",
  availability: "",
  experience: "",
  portfolio_url: "",
  avatar_path: null,
};

export default function PerfilPage() {
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [avatar, setAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const avatarObjectUrl = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await apiRequest<{ profile: Profile; skills: string[]; avatarUrl: string | null }>("/api/v1/profile");
        setProfile({ ...data.profile, bio: data.profile.bio ?? "", location: data.profile.location ?? "", availability: data.profile.availability ?? "", experience: data.profile.experience ?? "", portfolio_url: data.profile.portfolio_url ?? "" });
        setAvatarPreview(data.avatarUrl);
        setSkills(data.skills);
      } catch {
        setErrorMessage("No pudimos cargar tu perfil. Inténtalo de nuevo.");
      } finally {
        setLoading(false);
      }
    }

    void loadProfile();
  }, []);

  useEffect(() => {
    return () => {
      if (avatarObjectUrl.current) URL.revokeObjectURL(avatarObjectUrl.current);
    };
  }, []);

  function updateProfile(field: keyof Profile, value: string) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  function addSkill() {
    const skill = skillInput.trim();
    if (!skill || skills.includes(skill)) return;
    if (skills.length >= 10) {
      setErrorMessage("Puedes guardar hasta 10 habilidades.");
      return;
    }
    setSkills((current) => [...current, skill]);
    setSkillInput("");
    setErrorMessage("");
  }

  function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (file && file.size > 5 * 1024 * 1024) {
      setErrorMessage("El avatar debe pesar menos de 5 MB.");
      return;
    }
    if (avatarObjectUrl.current) URL.revokeObjectURL(avatarObjectUrl.current);
    avatarObjectUrl.current = file ? URL.createObjectURL(file) : null;
    if (avatarObjectUrl.current) setAvatarPreview(avatarObjectUrl.current);
    setAvatar(file);
    setErrorMessage("");
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");
    if (!profile.public_name.trim() || profile.public_name.trim().length < 2) {
      setErrorMessage("El nombre público debe tener al menos 2 caracteres.");
      return;
    }
    setIsSaving(true);
    const body = new FormData();
    for (const [key, value] of Object.entries({
      public_name: profile.public_name, bio: profile.bio, location: profile.location,
      availability: profile.availability, experience: profile.experience, portfolio_url: profile.portfolio_url,
    })) body.set(key, value);
    body.set("skills", JSON.stringify(skills));
    if (avatar) body.set("avatar", avatar);
    try {
      const saved = await apiRequest<{ saved: boolean; avatarPath: string | null; avatarUrl: string | null }>("/api/v1/profile", { method: "PUT", body });
      setProfile((current) => ({ ...current, avatar_path: saved.avatarPath }));
      if (avatarObjectUrl.current) { URL.revokeObjectURL(avatarObjectUrl.current); avatarObjectUrl.current = null; }
      if (avatar) setAvatarPreview(saved.avatarUrl);
      setAvatar(null);
      setMessage("Perfil guardado. Tus habilidades ya están actualizadas.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "No pudimos guardar tu perfil.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AppShell active="/perfil">
      <div className="container max-w-3xl space-y-8 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Tu perfil</p><h1 className="mt-2 text-3xl sm:text-4xl font-bold">Mi perfil</h1><p className="mt-3 muted">Consulta tu información y edítala cuando lo necesites.</p></div>{!loading && <button type="button" className="btn btn-primary" onClick={() => { setIsEditing((current) => !current); setMessage(""); setErrorMessage(""); }}>{isEditing ? "Cancelar edición" : "Editar perfil"}</button>}</div>
        {!isEditing && !loading && <section className="surface card space-y-6">
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border border-[var(--line)] bg-[var(--surface-elevated)]">
              {avatarPreview ? <Image unoptimized src={avatarPreview} alt={`Foto de perfil de ${profile.public_name}`} width={128} height={128} className="h-full w-full object-cover" /> : <span className="text-4xl" aria-hidden="true">◉</span>}
            </div>
            <div><p className="eyebrow">Nombre público</p><h2 className="mt-1 text-3xl font-bold">{profile.public_name || "Sin nombre público"}</h2><p className="mt-1 muted">{profile.location || "Ubicación no especificada"}</p></div>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="elevated rounded-xl p-4"><p className="eyebrow">Sobre mí</p><p className="mt-2 whitespace-pre-wrap">{profile.bio || "Aún no has añadido una biografía."}</p></div>
            <div className="elevated rounded-xl p-4"><p className="eyebrow">Disponibilidad</p><p className="mt-2">{profile.availability || "No especificada"}</p></div>
            <div className="elevated rounded-xl p-4 md:col-span-2"><p className="eyebrow">Experiencia</p><p className="mt-2 whitespace-pre-wrap">{profile.experience || "Aún no has añadido experiencia."}</p></div>
            <div className="elevated rounded-xl p-4"><p className="eyebrow">Portafolio</p>{profile.portfolio_url ? <a className="mt-2 block break-all font-bold underline" href={profile.portfolio_url} target="_blank" rel="noreferrer">{profile.portfolio_url}</a> : <p className="mt-2">No especificado</p>}</div>
            <div className="elevated rounded-xl p-4"><p className="eyebrow">Habilidades</p><div className="mt-2 flex flex-wrap gap-2">{skills.length > 0 ? skills.map((skill) => <span key={skill} className="chip chip-green">{skill}</span>) : <span>Sin habilidades registradas</span>}</div></div>
          </div>
        </section>}
        {isEditing && <form className="surface card space-y-6" onSubmit={saveProfile}>
          {loading ? <p className="muted">Cargando tu perfil...</p> : <>
            <div><label htmlFor="name" className="font-bold">Nombre público</label><p className="text-sm muted">Entre 2 y 80 caracteres.</p><input id="name" className="field mt-2" required minLength={2} maxLength={80} value={profile.public_name} onChange={(event) => updateProfile("public_name", event.target.value)} /></div>
            <div><label htmlFor="bio" className="font-bold">Cuéntanos sobre ti</label><p className="text-sm muted">Hasta 280 caracteres.</p><textarea id="bio" className="field mt-2 min-h-28" maxLength={280} value={profile.bio} onChange={(event) => updateProfile("bio", event.target.value)} /></div>
            <div className="grid gap-5 lg:grid-cols-2">
              <div><label htmlFor="location" className="font-bold">Ubicación</label><input id="location" className="field mt-2" maxLength={120} value={profile.location} onChange={(event) => updateProfile("location", event.target.value)} /></div>
              <div><label htmlFor="availability" className="font-bold">Disponibilidad</label><input id="availability" className="field mt-2" maxLength={120} placeholder="Ej. Tardes entre semana" value={profile.availability} onChange={(event) => updateProfile("availability", event.target.value)} /></div>
            </div>
            <div><label htmlFor="experience" className="font-bold">Experiencia</label><textarea id="experience" className="field mt-2 min-h-28" maxLength={800} value={profile.experience} onChange={(event) => updateProfile("experience", event.target.value)} /></div>
            <div><label htmlFor="portfolio" className="font-bold">Portafolio (opcional)</label><input id="portfolio" type="url" className="field mt-2" value={profile.portfolio_url} onChange={(event) => updateProfile("portfolio_url", event.target.value)} /></div>
            <div>
              <label htmlFor="avatar" className="font-bold">Foto de perfil</label>
              <p className="text-sm muted">PNG, JPG o WEBP de hasta 5 MB.</p>
              <div className="mt-3 flex items-center gap-4">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-[var(--border)] bg-[var(--surface-strong)]" aria-label={avatarPreview ? "Vista previa de tu foto de perfil" : "Sin foto de perfil"}>
                  {avatarPreview ? <Image unoptimized src={avatarPreview} alt="Vista previa de tu foto de perfil" width={96} height={96} className="h-full w-full object-cover" /> : <span className="text-3xl" aria-hidden="true">◉</span>}
                </div>
                <input id="avatar" type="file" accept="image/png,image/jpeg,image/webp" className="field flex-1" onChange={handleAvatarChange} />
              </div>
            </div>
            <div><p className="font-bold">Habilidades <span className="muted">({skills.length}/10)</span></p><div className="mt-2 flex gap-2"><input aria-label="Nueva habilidad" className="field" maxLength={40} value={skillInput} onChange={(event) => setSkillInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addSkill(); } }} placeholder="Ej. Diseño accesible" /><button className="btn btn-secondary" type="button" onClick={addSkill}>Añadir</button></div><div className="mt-3 flex flex-wrap gap-2">{skills.map((skill) => <button key={skill} type="button" className="chip chip-green" onClick={() => setSkills((current) => current.filter((item) => item !== skill))} aria-label={`Quitar ${skill}`}>{skill} ×</button>)}</div></div>
            {errorMessage && <p role="alert" className="rounded-lg border border-[var(--accent)] p-3 text-sm text-[var(--accent)]">{errorMessage}</p>}
            {message && <p role="status" className="rounded-lg border border-[var(--primary)] p-3 text-sm text-[var(--primary)]">{message}</p>}
            <div className="flex justify-end"><button type="submit" className="btn btn-primary" disabled={loading || isSaving}>{isSaving ? "Guardando..." : "Guardar perfil"}</button></div>
          </>}
        </form>}
      </div>
    </AppShell>
  );
}
