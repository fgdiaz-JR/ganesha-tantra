"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { apiJson, apiRequest } from "@/lib/api/client";
import { AccessibleDialog } from "@/components/AccessibleDialog";

type Service = {
  id: string;
  title: string;
  category: string;
  description: string;
  modality: string;
  location: string | null;
  availability: string | null;
  duration: string | null;
  barter_terms: string;
  skill_title: string;
  owner_id: string;
  owner_name: string;
};

export default function ExplorarPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todos los talentos");
  const [sort, setSort] = useState("Recomendados");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [detailService, setDetailService] = useState<Service | null>(null);
  const [requestMessage, setRequestMessage] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function loadServices() {
      try {
        const data = await apiRequest<{ services: Service[] }>("/api/v1/services");
        setServices(data.services);
      } catch {
        setErrorMessage("No pudimos cargar los servicios disponibles.");
      } finally { setLoading(false); }
    }
    void loadServices();
  }, []);

  async function sendRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedService || requestMessage.trim().length < 1) return;
    setErrorMessage("");
    setMessage("");
    try {
      await apiRequest("/api/v1/requests", apiJson("POST", { service_id: selectedService.id, message: requestMessage.trim() }));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "No pudimos enviar la solicitud.");
      return;
    }
    setSelectedService(null);
    setRequestMessage("");
    setMessage("Solicitud enviada. Podrás revisar su estado en Mensajes.");
  }

  const categories = ["Todos los talentos", ...new Set(services.map((service) => service.category))];
  const filteredServices = services
    .filter((service) => {
      const query = search.trim().toLowerCase();
      const matchesSearch = !query || [service.title, service.category, service.description, service.owner_name, service.skill_title, service.modality].some((value) => value.toLowerCase().includes(query));
      return matchesSearch && (category === "Todos los talentos" || service.category === category);
    })
    .sort((first, second) => sort === "Más recientes" ? 0 : first.title.localeCompare(second.title, "es"));

  return <AppShell active="/explorar"><div className="container space-y-8 py-10">
    <section className="space-y-3"><p className="eyebrow">Banco de habilidades</p><h1 className="text-4xl font-bold">Explora talentos y habilidades compartidas</h1><p className="reading-width muted">Busca una colaboración que se adapte a tu ritmo, modalidad y forma preferida de comunicarte.</p></section>
    <section className="surface card space-y-5" aria-label="Filtros de exploración"><label htmlFor="search" className="font-bold">Buscar por especialidad, nombre o formato de trabajo</label><input id="search" className="field" placeholder="Ej. Diseño accesible, Python, traducción..." value={search} onChange={(event) => setSearch(event.target.value)} /><div className="flex flex-wrap gap-2" role="toolbar" aria-label="Categorías">{categories.map((item) => <button key={item} type="button" className={`chip ${category === item ? "chip-green" : "surface"}`} onClick={() => setCategory(item)}>{item}</button>)}</div></section>
    {message && <p role="status" className="rounded-lg border border-[var(--primary)] p-3 text-sm text-[var(--primary)]">{message}</p>}
    {errorMessage && <p role="alert" className="rounded-lg border border-[var(--accent)] p-3 text-sm text-[var(--accent)]">{errorMessage}</p>}
    {loading && <p className="muted">Cargando servicios disponibles...</p>}
    {!loading && services.length === 0 && <div className="surface card"><h2 className="text-xl font-bold">No hay servicios publicados todavía</h2><p className="mt-2 muted">Vuelve más tarde para encontrar nuevas oportunidades.</p></div>}
    {!loading && services.length > 0 && <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-bold">Talentos disponibles <span className="text-base muted">({filteredServices.length} resultados)</span></h2><select className="field w-auto" aria-label="Ordenar resultados" value={sort} onChange={(event) => setSort(event.target.value)}><option>Recomendados</option><option>Más recientes</option></select></div>}
    <section className="grid gap-4 lg:grid-cols-2" aria-label="Servicios disponibles">
      {!loading && filteredServices.length === 0 && services.length > 0 && <p className="muted">No encontramos resultados con esos filtros.</p>}
      {filteredServices.map((service) => <article key={service.id} className="surface card"><button type="button" className="service-result" aria-label={`Ver detalles de ${service.title}, ofrecido por ${service.owner_name}`} onClick={() => setDetailService(service)}><span className="eyebrow">{service.category}</span><span className="service-result-title">{service.title}</span><span className="service-result-owner">{service.owner_name} · {service.skill_title}</span><span className="chip chip-blue service-result-modality">{service.modality}</span><span className="service-result-hint">Ver información completa →</span></button></article>)}
    </section>
    {detailService && <AccessibleDialog titleId="service-detail-title" className="surface card modal-panel space-y-5" onClose={() => setDetailService(null)}><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="eyebrow">{detailService.category}</p><h2 id="service-detail-title" className="mt-1 text-2xl font-bold">{detailService.title}</h2><p className="mt-1 muted">Ofrecido por <strong>{detailService.owner_name}</strong> · {detailService.skill_title}</p></div><button type="button" className="btn btn-ghost" aria-label="Cerrar detalles" onClick={() => setDetailService(null)}>Cerrar</button></div><div><h3 className="font-bold">Descripción</h3><p className="mt-1 whitespace-pre-wrap muted">{detailService.description}</p></div><dl className="grid gap-4 sm:grid-cols-2"><div><dt className="font-bold">Modalidad</dt><dd className="muted">{detailService.modality}</dd></div><div><dt className="font-bold">Ubicación</dt><dd className="muted">{detailService.location || "No especificada"}</dd></div><div><dt className="font-bold">Disponibilidad</dt><dd className="muted">{detailService.availability || "Por acordar"}</dd></div><div><dt className="font-bold">Duración</dt><dd className="muted">{detailService.duration || "Por acordar"}</dd></div><div className="sm:col-span-2"><dt className="font-bold">Trueque propuesto</dt><dd className="muted">{detailService.barter_terms}</dd></div></dl><button type="button" className="btn btn-primary w-full" onClick={() => { setSelectedService(detailService); setDetailService(null); setErrorMessage(""); }}>Enviar solicitud de trueque</button></AccessibleDialog>}
    {selectedService && <AccessibleDialog titleId="request-title" className="surface card modal-panel space-y-5" onClose={() => setSelectedService(null)}><form className="space-y-5" onSubmit={sendRequest}><div><p className="eyebrow">Nueva solicitud</p><h2 id="request-title" className="mt-1 text-2xl font-bold">{selectedService.title}</h2><p className="mt-2 muted">Explica qué trueque propones para contactar a {selectedService.owner_name}.</p></div><div><label htmlFor="request-message" className="font-bold">Mensaje</label><textarea id="request-message" required minLength={1} maxLength={1000} className="field mt-2 min-h-32" value={requestMessage} onChange={(event) => setRequestMessage(event.target.value)} placeholder="Me interesa tu servicio y puedo ofrecer..." /></div><div className="flex justify-end gap-2"><button type="button" className="btn btn-ghost" onClick={() => setSelectedService(null)}>Cancelar</button><button type="submit" className="btn btn-primary">Enviar solicitud</button></div></form></AccessibleDialog>}
  </div></AppShell>;
}
