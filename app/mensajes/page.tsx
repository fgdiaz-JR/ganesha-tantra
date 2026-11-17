"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";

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
    const supabase = createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      setErrorMessage("No pudimos comprobar tu sesión. Vuelve a iniciar sesión.");
      setLoading(false);
      return;
    }
    setUserId(user.id);
    const { data, error } = await supabase.from("requests").select("id,sender_id,receiver_id,service_id,message,status,created_at,services(title)").or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`).order("created_at", { ascending: false });
    if (error) {
      setErrorMessage("No pudimos cargar tus solicitudes.");
      setLoading(false);
      return;
    }
    const otherIds = [...new Set((data ?? []).map((request) => request.sender_id === user.id ? request.receiver_id : request.sender_id))];
    const { data: profiles } = otherIds.length > 0
      ? await supabase.from("public_profiles").select("id,public_name").in("id", otherIds)
      : { data: [] };
    const names = new Map((profiles ?? []).map((profile) => [profile.id, profile.public_name]));
    const mappedRequests = (data ?? []).map((request) => {
      const otherId = request.sender_id === user.id ? request.receiver_id : request.sender_id;
      const service = Array.isArray(request.services) ? request.services[0] : request.services;
      return { ...request, service_title: service?.title ?? "Servicio no disponible", other_name: names.get(otherId) ?? "Talento de la comunidad", other_id: otherId, has_rating: false };
    }) as RequestItem[];
    const completedIds = mappedRequests.filter((request) => request.status === "completada").map((request) => request.id);
    if (completedIds.length > 0) {
      const { data: ratings } = await supabase.from("ratings").select("request_id").in("request_id", completedIds).eq("author_id", user.id);
      const ratedIds = new Set((ratings ?? []).map((rating) => rating.request_id));
      mappedRequests.forEach((request) => { request.has_rating = ratedIds.has(request.id); });
    }
    setRequests(mappedRequests);
    const acceptedIds = mappedRequests.filter((request) => request.status === "aceptada" || request.status === "completada").map((request) => request.id);
    if (acceptedIds.length > 0) {
      const { data: conversationData } = await supabase.from("conversations").select("id,request_id").in("request_id", acceptedIds);
      setConversations((conversationData ?? []).map((conversation) => ({ ...conversation, request: mappedRequests.find((request) => request.id === conversation.request_id)! })).filter((conversation) => conversation.request) as Conversation[]);
    } else {
      setConversations([]);
    }
    setLoading(false);
  }

  useEffect(() => {
    async function initializeRequests() {
      await loadRequests();
    }
    void initializeRequests();
    const supabase = createClient();
    const channel = supabase.channel("requests-live").on("postgres_changes", { event: "*", schema: "public", table: "requests" }, () => { void loadRequests(); }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, []);

  async function updateRequest(request: RequestItem, status: RequestItem["status"]) {
    const supabase = createClient();
    const { error } = await supabase.from("requests").update({ status, updated_at: new Date().toISOString() }).eq("id", request.id);
    if (error) {
      setErrorMessage("No pudimos actualizar la solicitud.");
      return;
    }
    if (status === "aceptada") {
      const { error: conversationError } = await supabase.from("conversations").insert({ request_id: request.id });
      if (conversationError && conversationError.code !== "23505") {
        setErrorMessage("La solicitud se aceptó, pero no pudimos abrir la conversación.");
      }
    }
    await loadRequests();
  }

  async function submitRating(request: RequestItem) {
    const draft = ratingDrafts[request.id];
    if (!draft || draft.stars < 1) return;
    const { error } = await createClient().from("ratings").insert({
      request_id: request.id,
      author_id: userId,
      target_id: request.other_id,
      stars: draft.stars,
      review: draft.review.trim() || null,
    });
    if (error) {
      setErrorMessage(error.code === "23505" ? "Ya calificaste este trueque." : "No pudimos guardar tu valoración.");
      return;
    }
    await loadRequests();
  }

  useEffect(() => {
    async function loadMessages() {
      if (!selectedConversationId) {
        setChatMessages([]);
        return;
      }
      const supabase = createClient();
      const { data, error } = await supabase.from("messages").select("id,conversation_id,sender_id,body,created_at,message_attachments(file_name,storage_path)").eq("conversation_id", selectedConversationId).order("created_at");
      if (error) {
        setErrorMessage("No pudimos cargar los mensajes.");
        return;
      }
      const hydratedMessages = await Promise.all((data ?? []).map(async (message) => {
        const attachments = await Promise.all((message.message_attachments ?? []).map(async (attachment) => {
          const { data: signed } = await supabase.storage.from("message-attachments").createSignedUrl(attachment.storage_path, 60 * 15);
          return { ...attachment, signed_url: signed?.signedUrl ?? "" };
        }));
        return { ...message, attachments };
      }));
      setChatMessages(hydratedMessages as ChatMessage[]);
    }
    async function initializeMessages() {
      await loadMessages();
    }
    void initializeMessages();
    if (!selectedConversationId) return;
    const supabase = createClient();
    const channel = supabase.channel(`messages-${selectedConversationId}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${selectedConversationId}` }, () => {
      void loadMessages();
    }).subscribe();
    return () => { void supabase.removeChannel(channel); };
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
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setErrorMessage("Tu sesión terminó. Vuelve a iniciar sesión.");
      setSendingMessage(false);
      return;
    }
    const { data: message, error } = await supabase.from("messages").insert({ conversation_id: selectedConversationId, sender_id: user.id, body: body || "Archivo adjunto" }).select("id").single();
    if (error || !message) {
      setErrorMessage("No pudimos enviar el mensaje.");
      setSendingMessage(false);
      return;
    }
    const uploadedPaths: string[] = [];
    for (const file of selectedFiles) {
      const extension = file.name.split(".").pop()?.toLowerCase() || "bin";
      const path = `${selectedConversationId}/${message.id}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("message-attachments").upload(path, file, { upsert: false, contentType: file.type });
      if (uploadError) {
        for (const uploadedPath of uploadedPaths) await supabase.storage.from("message-attachments").remove([uploadedPath]);
        await supabase.from("messages").delete().eq("id", message.id);
        setErrorMessage("No pudimos subir todos los adjuntos; el mensaje fue cancelado.");
        setSendingMessage(false);
        return;
      }
      uploadedPaths.push(path);
      const { error: attachmentError } = await supabase.from("message_attachments").insert({ message_id: message.id, storage_path: path, file_name: file.name, mime_type: file.type, size_bytes: file.size });
      if (attachmentError) {
        for (const uploadedPath of uploadedPaths) await supabase.storage.from("message-attachments").remove([uploadedPath]);
        await supabase.from("messages").delete().eq("id", message.id);
        setErrorMessage("No pudimos registrar todos los adjuntos; el mensaje fue cancelado.");
        setSendingMessage(false);
        return;
      }
    }
    setDraftMessage("");
    setSelectedFiles([]);
    setErrorMessage("");
    setSendingMessage(false);
  }

  async function deleteMessage(message: ChatMessage) {
    if (message.sender_id !== userId) return;
    const supabase = createClient();
    const paths = message.attachments.map((attachment) => attachment.storage_path);
    if (paths.length > 0) await supabase.storage.from("message-attachments").remove(paths);
    const { error } = await supabase.from("messages").delete().eq("id", message.id);
    if (error) {
      setErrorMessage("No pudimos eliminar el mensaje.");
      return;
    }
    setChatMessages((current) => current.filter((item) => item.id !== message.id));
  }

  const visibleRequests = requests.filter((request) => tab === "received" ? request.receiver_id === userId : request.sender_id === userId);

  return <AppShell active="/mensajes"><div className="container space-y-8 py-10">
    <div><p className="eyebrow">Solicitudes y contacto seguro</p><h1 className="mt-2 text-4xl font-bold">Mis mensajes</h1><p className="mt-2 muted">Gestiona tus propuestas de trueque y sus estados.</p></div>
    {errorMessage && <p role="alert" className="rounded-lg border border-[var(--accent)] p-3 text-sm text-[var(--accent)]">{errorMessage}</p>}
    <div className="flex gap-2" role="tablist" aria-label="Solicitudes"><button type="button" role="tab" aria-selected={tab === "received"} className={`btn ${tab === "received" ? "btn-primary" : "btn-secondary"}`} onClick={() => setTab("received")}>Recibidas</button><button type="button" role="tab" aria-selected={tab === "sent"} className={`btn ${tab === "sent" ? "btn-primary" : "btn-secondary"}`} onClick={() => setTab("sent")}>Enviadas</button></div>
    {loading && <p className="muted">Cargando solicitudes...</p>}
    {!loading && visibleRequests.length === 0 && <div className="surface card"><h2 className="text-xl font-bold">No hay solicitudes {tab === "received" ? "recibidas" : "enviadas"}</h2><p className="mt-2 muted">Las nuevas propuestas aparecerán aquí.</p></div>}
    <section className="grid gap-5 md:grid-cols-2" aria-label={tab === "received" ? "Solicitudes recibidas" : "Solicitudes enviadas"}>{visibleRequests.map((request) => <article key={request.id} className="surface card space-y-4"><div className="flex items-start justify-between gap-3"><div><p className="eyebrow">{request.service_title}</p><h2 className="mt-1 text-xl font-bold">{request.other_name}</h2></div><span className={`chip ${request.status === "aceptada" ? "chip-green" : request.status === "pendiente" ? "chip-blue" : "chip-warm"}`}>{statusLabels[request.status]}</span></div><p className="whitespace-pre-wrap muted">{request.message}</p><p className="text-sm muted">{new Date(request.created_at).toLocaleDateString("es-CO")}</p><div className="flex flex-wrap gap-2">{tab === "received" && request.status === "pendiente" && <><button type="button" className="btn btn-primary" onClick={() => updateRequest(request, "aceptada")}>Aceptar</button><button type="button" className="btn btn-secondary" onClick={() => updateRequest(request, "rechazada")}>Rechazar</button></>}{tab === "sent" && request.status === "pendiente" && <button type="button" className="btn btn-secondary" onClick={() => updateRequest(request, "cancelada")}>Cancelar</button>}{request.status === "aceptada" && <button type="button" className="btn btn-secondary" onClick={() => updateRequest(request, "completada")}>Marcar como completada</button>}</div>{request.status === "completada" && <div className="elevated rounded-xl p-4"><p className="font-bold">{request.has_rating ? "Ya valoraste este trueque" : "Valora este trueque"}</p>{!request.has_rating && <><div className="mt-2 flex gap-1" role="radiogroup" aria-label="Calificación de 1 a 5 estrellas">{[1, 2, 3, 4, 5].map((stars) => <button key={stars} type="button" className={`text-2xl ${stars <= (ratingDrafts[request.id]?.stars ?? 0) ? "text-[var(--accent)]" : "muted"}`} role="radio" aria-label={`${stars} estrellas`} aria-checked={stars === (ratingDrafts[request.id]?.stars ?? 0)} onClick={() => setRatingDrafts((current) => ({ ...current, [request.id]: { stars, review: current[request.id]?.review ?? "" } }))}>★</button>)}</div><textarea className="field mt-2 min-h-20" maxLength={250} aria-label="Reseña opcional" placeholder="Reseña opcional" value={ratingDrafts[request.id]?.review ?? ""} onChange={(event) => setRatingDrafts((current) => ({ ...current, [request.id]: { stars: current[request.id]?.stars ?? 0, review: event.target.value } }))} /><button type="button" className="btn btn-primary mt-2" disabled={!ratingDrafts[request.id]?.stars} onClick={() => submitRating(request)}>Guardar valoración</button></>}</div>}</article>)}</section>
    {conversations.length > 0 && <section className="grid gap-5 lg:grid-cols-[.8fr_1.2fr]"><aside className="surface card space-y-3" aria-label="Conversaciones"><h2 className="font-bold">Conversaciones activas</h2>{conversations.map((conversation) => <button key={conversation.id} type="button" className={`w-full rounded-lg p-3 text-left ${selectedConversationId === conversation.id ? "bg-[var(--primary-soft)]" : "elevated"}`} onClick={() => setSelectedConversationId(conversation.id)}><strong className="block">{conversation.request.service_title}</strong><span className="text-sm muted">{conversation.request.other_name}</span></button>)}</aside><section className="surface card flex min-h-96 flex-col">{selectedConversationId ? <><div className="border-b border-[var(--line)] pb-4"><h2 className="font-bold">{conversations.find((conversation) => conversation.id === selectedConversationId)?.request.other_name}</h2><p className="text-sm muted">Conversación segura · Solo participantes</p></div><div className="flex flex-1 flex-col gap-3 overflow-y-auto py-4">{chatMessages.length === 0 && <p className="m-auto text-center muted">Aún no hay mensajes. Inicia la conversación.</p>}{chatMessages.map((chatMessage) => <div key={chatMessage.id} className={`max-w-[85%] rounded-xl p-3 ${chatMessage.sender_id === userId ? "self-end bg-[var(--primary-soft)]" : "elevated self-start"}`}><p className="whitespace-pre-wrap">{chatMessage.body}</p>{chatMessage.attachments.length > 0 && <div className="mt-2 space-y-1">{chatMessage.attachments.map((attachment) => <a key={attachment.storage_path} href={attachment.signed_url} target="_blank" rel="noreferrer" className="block break-all text-sm font-bold underline">{attachment.file_name}</a>)}</div>}<div className="mt-1 flex items-center justify-between gap-3"><time className="text-xs muted">{new Date(chatMessage.created_at).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}</time>{chatMessage.sender_id === userId && <button type="button" className="text-xs underline muted" onClick={() => deleteMessage(chatMessage)}>Eliminar</button>}</div></div>)}</div><div className="space-y-2"><textarea aria-label="Escribe un mensaje" className="field min-h-12" maxLength={4000} value={draftMessage} onChange={(event) => setDraftMessage(event.target.value)} placeholder="Escribe un mensaje..." /><div className="flex flex-wrap items-center gap-2"><input aria-label="Adjuntar archivos" type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf" className="field flex-1" onChange={(event) => setSelectedFiles(Array.from(event.target.files ?? []))} /><span className="text-sm muted">{selectedFiles.length}/3 archivos</span><button className="btn btn-primary" type="button" disabled={sendingMessage || (!draftMessage.trim() && selectedFiles.length === 0)} onClick={sendMessage}>{sendingMessage ? "Enviando..." : "Enviar"}</button></div></div></> : <div className="flex flex-1 items-center justify-center text-center muted"><p>Selecciona una conversación para comenzar.</p></div>}</section></section>}
  </div></AppShell>;
}
