export interface WaConfig {
  phoneNumberId: string
  businessAccountId: string
  accessToken: string
  apiVersion?: string
}

export interface WaTextMessage {
  type: "text"
  to: string
  text: { body: string; preview_url?: boolean }
}

export interface WaTemplateMessage {
  type: "template"
  to: string
  template: {
    name: string
    language: { code: string }
    components?: {
      type: "header" | "body" | "button"
      parameters: { type: string; [key: string]: unknown }[]
      sub_type?: string
      index?: number
    }[]
  }
}

export interface WaMediaMessage {
  type: "image" | "video" | "audio" | "document"
  to: string
  media: { id?: string; link?: string; caption?: string; filename?: string }
}

export type WaMessageRequest = WaTextMessage | WaTemplateMessage | WaMediaMessage

export interface WaMessageSuccessResponse {
  messaging_product: "whatsapp"
  contacts: { input: string; wa_id: string }[]
  messages: { id: string }[]
}

export interface WaApiError {
  error: {
    message: string
    type: string
    code: number
    error_subcode?: number
    fbtrace_id: string
  }
}

export interface WaTemplate {
  id: string
  name: string
  category: string
  language: string
  status: string
  components?: { type: string; text?: string; format?: string }[]
  rejected_reason?: string
}

export interface WaTemplatesResponse {
  data: WaTemplate[]
  paging?: { cursors: { before: string; after: string }; next?: string }
}

export interface WaMediaUploadResponse {
  id: string
}

export class WhatsAppApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public fbCode?: number,
    public fbTraceId?: string,
  ) {
    super(message)
    this.name = "WhatsAppApiError"
  }
}

export class WhatsAppApiService {
  private config: WaConfig
  private baseUrl: string

  constructor(config: WaConfig) {
    this.config = config
    this.baseUrl = `https://graph.facebook.com/${config.apiVersion || "v22.0"}`
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    contentType = "application/json",
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.config.accessToken}`,
    }
    if (contentType) {
      headers["Content-Type"] = contentType
    }

    const response = await fetch(url, {
      method,
      headers,
      body: body ? (contentType === "application/json" ? JSON.stringify(body) : (body as BodyInit)) : undefined,
    })

    if (!response.ok) {
      let errorData: WaApiError | null = null
      try {
        errorData = await response.json()
      } catch {
        // ignore parse error
      }
      throw new WhatsAppApiError(
        errorData?.error?.message || `WhatsApp API returned ${response.status}`,
        response.status,
        errorData?.error?.code,
        errorData?.error?.fbtrace_id,
      )
    }

    return response.json() as Promise<T>
  }

  async sendMessage(request: WaMessageRequest): Promise<WaMessageSuccessResponse> {
    let payload: Record<string, unknown>

    switch (request.type) {
      case "text":
        payload = {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: request.to,
          type: "text",
          text: request.text,
        }
        break
      case "template":
        payload = {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: request.to,
          type: "template",
          template: request.template,
        }
        break
      case "image":
      case "video":
      case "audio":
      case "document":
        payload = {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: request.to,
          type: request.type,
          [request.type]: request.media,
        }
        break
      default:
        throw new WhatsAppApiError(`Unsupported message type: ${(request as WaMessageRequest).type}`, 400)
    }

    return this.request<WaMessageSuccessResponse>("POST", `/${this.config.phoneNumberId}/messages`, payload)
  }

  async getTemplates(
    options?: { limit?: number; status?: string; after?: string },
  ): Promise<WaTemplatesResponse> {
    const params = new URLSearchParams()
    if (options?.limit) params.set("limit", String(options.limit))
    if (options?.status) params.set("status", options.status)
    if (options?.after) params.set("after", options.after)
    const query = params.toString()
    return this.request<WaTemplatesResponse>(
      "GET",
      `/${this.config.businessAccountId}/message_templates${query ? `?${query}` : ""}`,
    )
  }

  async uploadMedia(
    file: Buffer,
    type: string,
    filename?: string,
  ): Promise<WaMediaUploadResponse> {
    const formData = new FormData()
    const blob = new Blob([new Uint8Array(file)], { type })
    formData.append("file", blob, filename || "media")
    formData.append("type", type)
    formData.append("messaging_product", "whatsapp")

    const url = `${this.baseUrl}/${this.config.phoneNumberId}/media`
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.config.accessToken}`,
      },
      body: formData,
    })

    if (!response.ok) {
      let errorData: WaApiError | null = null
      try {
        errorData = await response.json()
      } catch {
        // ignore
      }
      throw new WhatsAppApiError(
        errorData?.error?.message || `Media upload failed with ${response.status}`,
        response.status,
        errorData?.error?.code,
        errorData?.error?.fbtrace_id,
      )
    }

    return response.json() as Promise<WaMediaUploadResponse>
  }

  async downloadMedia(mediaId: string): Promise<Response> {
    const url = `${this.baseUrl}/${mediaId}`
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${this.config.accessToken}`,
      },
    })
    if (!response.ok) {
      throw new WhatsAppApiError(`Media download failed with ${response.status}`, response.status)
    }
    return response
  }

  async checkHealth(): Promise<boolean> {
    try {
      const result = await this.getTemplates({ limit: 1 })
      return Array.isArray(result.data)
    } catch {
      return false
    }
  }
}
