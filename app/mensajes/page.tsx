"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { apiJson, apiRequest } from "@/lib/api/client";

type RequestItem = {
  id: string;
  sender_id: string;
  receiver_id: string;
  service_id: string | null;
  message: string;
  status: "pendiente" | "aceptada" | "rechazada" | "cancelada" | "completada";
  created_at: string;
  service_title: string;
  other_name: string;
  other_id: string;
  has_rating: boolean;
};
type Conversation = { id: string; request_id: string; request: RequestItem };
type ChatAttachment = { file_name: string; storage_path: string; signed_url: string };
type ChatMessage = { id: string; conversation_id: string; sender_id: string; body: string; created_at: string; attachments: ChatAttachment[] };

const statusLabels = {
  pendiente: "Pendiente",
  aceptada: "Aceptada",
  rechazada: "Rechazada",
  cancelada: "Cancelada",
  completada: "Completada",
};

export default function MensajesPage() {
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [userId, setUserId] = useState("");
  const [tab, setTab] = useState<"received" | "sent">("received");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [draftMessage, setDraftMessage] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [ratingDrafts, setRatingDrafts] = useState<Record<string, { stars: number; review: string }>>({});
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  async function loadRequests() {
    try {
      const data = await apiRequest<{ requests: RequestItem[]; conversations: Conversation[]; userId: string }>("/api/v1/requests");
      setUserId(data.userId);
      setRequests(data.requests);
      setConversations(data.conversations);
      setErrorMessage("");
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : "No pudimos cargar tus solicitudes."); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    async function initializeRequests() {
      await loadRequests();
    }
    void initializeRequests();
    const timer = window.setInterval(() => { void loadRequests(); }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  async function updateRequest(request: RequestItem, status: RequestItem["status"]) {
    try {
      await apiRequest("/api/v1/requests", apiJson("PATCH", { id: request.id, status }));
      await loadRequests();
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : "No pudimos actualizar la solicitud."); }
  }

  async function submitRating(request: RequestItem) {
    const draft = ratingDrafts[request.id];
    if (!draft || draft.stars < 1) return;
    try {
      await apiRequest("/api/v1/ratings", apiJson("POST", { request_id: request.id, stars: draft.stars, review: draft.review.trim() }));
      await loadRequests();
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : "No pudimos guardar tu valoración."); }
  }

  useEffect(() => {
    async function loadMessages() {
      if (!selectedConversationId) {
        setChatMessages([]);
        return;
      }
      try {
        const data = await apiRequest<{ messages: ChatMessage[] }>(`/api/v1/messages?conversationId=${encodeURIComponent(selectedConversationId)}`);
        setChatMessages(data.messages);
      } catch (error) { setErrorMessage(error instanceof Error ? error.message : "No pudimos cargar los mensajes."); }
    }
    async function initializeMessages() {
      await loadMessages();
    }
    void initializeMessages();
    if (!selectedConversationId) return;
    const timer = window.setInterval(() => { void loadMessages(); }, 10000);
    return () => window.clearInterval(timer);
  }, [selectedConversationId]);

  async function sendMessage() {
    const body = draftMessage.trim();
    if (!selectedConversationId || (!body && selectedFiles.length === 0) || sendingMessage) return;
    if (selectedFiles.length > 3) {
      setErrorMessage("Puedes adjuntar hasta 3 archivos por mensaje.");
      return;
    }
    if (selectedFiles.some((file) => file.size > 5 * 1024 * 1024)) {
      setErrorMessage("Cada archivo debe pesar menos de 5 MB.");
      return;
    }
    const allowedTypes = new Set(["image/png", "image/jpeg", "image/webp", "application/pdf"]);
    if (selectedFiles.some((file) => !allowedTypes.has(file.type))) {
      setErrorMessage("Solo se permiten imágenes PNG, JPG, WEBP y archivos PDF.");
      return;
    }
    setSendingMessage(true);
    const form = new FormData();
    form.set("conversationId", selectedConversationId);
    form.set("body", body);
    selectedFiles.forEach((file) => form.append("files", file));
    try {
      await apiRequest("/api/v1/messages", { method: "POST", body: form });
      setDraftMessage(""); setSelectedFiles([]); setErrorMessage("");
      if (selectedConversationId) {
        const latest = await apiRequest<{ messages: ChatMessage[] }>(`/api/v1/messages?conversationId=${encodeURIComponent(selectedConversationId)}`);
        setChatMessages(latest.messages);
      }
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : "No pudimos enviar el mensaje."); }
    finally { setSendingMessage(false); }
  }

  async function deleteMessage(message: ChatMessage) {
    if (message.sender_id !== userId) return;
    try {
      await apiRequest(`/api/v1/messages?id=${encodeURIComponent(message.id)}`, { method: "DELETE" });
      setChatMessages((current) => current.filter((item) => item.id !== message.id));
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : "No pudimos eliminar el mensaje."); }
  }

  const visibleRequests = requests.filter((request) => tab === "received" ? request.receiver_id === userId : request.sender_id === userId);
  function moveRequestTab(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = event.key === "ArrowRight" ? (tab === "received" ? "sent" : "received") : (tab === "received" ? "sent" : "received");
    setTab(next);
    window.requestAnimationFrame(() => document.getElementById(next === "received" ? "requests-received-tab" : "requests-sent-tab")?.focus());
  }

  return <AppShell active="/mensajes"><div className="container space-y-8 py-10">
    <div><p className="eyebrow">Solicitudes y contacto seguro</p><h1 className="mt-2 text-3xl sm:text-4xl font-bold">Mis mensajes</h1><p className="mt-2 muted">Gestiona tus propuestas de trueque y sus estados.</p></div>
    {errorMessage && <p role="alert" className="rounded-lg border border-[var(--accent)] p-3 text-sm text-[var(--accent)]">{errorMessage}</p>}
    <div className="flex gap-2" role="tablist" aria-label="Solicitudes" onKeyDown={moveRequestTab}><button id="requests-received-tab" type="button" role="tab" aria-controls="requests-panel" aria-selected={tab === "received"} tabIndex={tab === "received" ? 0 : -1} className={`btn ${tab === "received" ? "btn-primary" : "btn-secondary"}`} onClick={() => setTab("received")}>Recibidas</button><button id="requests-sent-tab" type="button" role="tab" aria-controls="requests-panel" aria-selected={tab === "sent"} tabIndex={tab === "sent" ? 0 : -1} className={`btn ${tab === "sent" ? "btn-primary" : "btn-secondary"}`} onClick={() => setTab("sent")}>Enviadas</button></div>
    <div id="requests-panel" role="tabpanel" aria-labelledby={tab === "received" ? "requests-received-tab" : "requests-sent-tab"} tabIndex={0}>
      {loading && <p className="muted">Cargando solicitudes...</p>}
      {!loading && visibleRequests.length === 0 && <div className="surface card"><h2 className="text-xl font-bold">No hay solicitudes {tab === "received" ? "recibidas" : "enviadas"}</h2><p className="mt-2 muted">Las nuevas propuestas aparecerán aquí.</p></div>}
      <section className="grid gap-5 lg:grid-cols-2" aria-label={tab === "received" ? "Solicitudes recibidas" : "Solicitudes enviadas"}>{visibleRequests.map((request) => <article key={request.id} className="surface card space-y-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="eyebrow">{request.service_title}</p><h2 className="mt-1 text-xl font-bold">{request.other_name}</h2></div><span className={`chip ${request.status === "aceptada" ? "chip-green" : request.status === "pendiente" ? "chip-blue" : "chip-warm"}`}>{statusLabels[request.status]}</span></div><p className="whitespace-pre-wrap muted">{request.message}</p><p className="text-sm muted">{new Date(request.created_at).toLocaleDateString("es-CO")}</p><div className="flex flex-wrap gap-2">{tab === "received" && request.status === "pendiente" && <><button type="button" className="btn btn-primary" onClick={() => updateRequest(request, "aceptada")}>Aceptar</button><button type="button" className="btn btn-secondary" onClick={() => updateRequest(request, "rechazada")}>Rechazar</button></>}{tab === "sent" && request.status === "pendiente" && <button type="button" className="btn btn-secondary" onClick={() => updateRequest(request, "cancelada")}>Cancelar</button>}{request.status === "aceptada" && <button type="button" className="btn btn-secondary" onClick={() => updateRequest(request, "completada")}>Marcar como completada</button>}</div>{request.status === "completada" && <div className="elevated rounded-xl p-4"><p className="font-bold">{request.has_rating ? "Ya valoraste este trueque" : "Valora este trueque"}</p>{!request.has_rating && <><div className="mt-2 flex gap-1" role="radiogroup" aria-label="Calificación de 1 a 5 estrellas">{[1, 2, 3, 4, 5].map((stars) => <button key={stars} type="button" className={`rating-star ${stars <= (ratingDrafts[request.id]?.stars ?? 0) ? "is-selected" : ""}`} role="radio" aria-label={`${stars} estrellas`} aria-checked={stars === (ratingDrafts[request.id]?.stars ?? 0)} onClick={() => setRatingDrafts((current) => ({ ...current, [request.id]: { stars, review: current[request.id]?.review ?? "" } }))}>★</button>)}</div><textarea className="field mt-2 min-h-20" maxLength={250} aria-label="Reseña opcional" placeholder="Reseña opcional" value={ratingDrafts[request.id]?.review ?? ""} onChange={(event) => setRatingDrafts((current) => ({ ...current, [request.id]: { stars: current[request.id]?.stars ?? 0, review: event.target.value } }))} /><button type="button" className="btn btn-primary mt-2" disabled={!ratingDrafts[request.id]?.stars} onClick={() => submitRating(request)}>Guardar valoración</button></>}</div>}</article>)}</section>
    </div>
    {conversations.length > 0 && <section className="grid gap-5 lg:grid-cols-[.8fr_1.2fr]"><aside className="surface card space-y-3" aria-label="Conversaciones"><h2 className="font-bold">Conversaciones activas</h2>{conversations.map((conversation) => <button key={conversation.id} type="button" className={`w-full rounded-lg p-3 text-left ${selectedConversationId === conversation.id ? "bg-[var(--primary-soft)]" : "elevated"}`} onClick={() => setSelectedConversationId(conversation.id)}><strong className="block">{conversation.request.service_title}</strong><span className="text-sm muted">{conversation.request.other_name}</span></button>)}</aside><section className="surface card flex min-h-96 flex-col">{selectedConversationId ? <><div className="border-b border-[var(--line)] pb-4"><h2 className="font-bold">{conversations.find((conversation) => conversation.id === selectedConversationId)?.request.other_name}</h2><p className="text-sm muted">Conversación segura · Solo participantes</p></div><div className="flex flex-1 flex-col gap-3 overflow-y-auto py-4">{chatMessages.length === 0 && <p className="m-auto text-center muted">Aún no hay mensajes. Inicia la conversación.</p>}{chatMessages.map((chatMessage) => <div key={chatMessage.id} className={`max-w-[85%] rounded-xl p-3 ${chatMessage.sender_id === userId ? "self-end bg-[var(--primary-soft)]" : "elevated self-start"}`}><p className="whitespace-pre-wrap">{chatMessage.body}</p>{chatMessage.attachments.length > 0 && <div className="mt-2 space-y-1">{chatMessage.attachments.map((attachment) => <a key={attachment.storage_path} href={attachment.signed_url} target="_blank" rel="noreferrer" className="block break-all text-sm font-bold underline">{attachment.file_name}</a>)}</div>}<div className="mt-1 flex flex-wrap items-center justify-between gap-3"><time className="text-xs muted">{new Date(chatMessage.created_at).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}</time>{chatMessage.sender_id === userId && <button type="button" className="text-xs underline muted" onClick={() => deleteMessage(chatMessage)}>Eliminar</button>}</div></div>)}</div><div className="space-y-2"><textarea aria-label="Escribe un mensaje" className="field min-h-12" maxLength={4000} value={draftMessage} onChange={(event) => setDraftMessage(event.target.value)} placeholder="Escribe un mensaje..." /><div className="flex flex-wrap items-center gap-2"><input aria-label="Adjuntar archivos" type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf" className="field flex-1" onChange={(event) => setSelectedFiles(Array.from(event.target.files ?? []))} /><span className="text-sm muted">{selectedFiles.length}/3 archivos</span><button className="btn btn-primary" type="button" disabled={sendingMessage || (!draftMessage.trim() && selectedFiles.length === 0)} onClick={sendMessage}>{sendingMessage ? "Enviando..." : "Enviar"}</button></div></div></> : <div className="flex flex-1 items-center justify-center text-center muted"><p>Selecciona una conversación para comenzar.</p></div>}</section></section>}
  </div></AppShell>;
}
