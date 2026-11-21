export class ApiClientError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = "API_ERROR") {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { credentials: "same-origin", ...init });
  let payload: { data?: T; error?: { message?: string; code?: string } };
  try {
    payload = await response.json() as typeof payload;
  } catch {
    throw new ApiClientError("El servidor devolvió una respuesta inválida.", response.status);
  }
  if (!response.ok || !payload.data) {
    throw new ApiClientError(payload.error?.message ?? "No pudimos completar la solicitud.", response.status, payload.error?.code);
  }
  return payload.data;
}

export function apiJson(method: string, body: unknown): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}
