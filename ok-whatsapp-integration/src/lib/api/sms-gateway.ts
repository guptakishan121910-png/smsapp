export interface SmsGatewayConfig {
  provider: string
  host?: string
  port?: number
  username?: string
  password?: string
}

export interface SmsSendRequest {
  to: string[]
  message: string
  senderId: string
  priority?: "normal" | "medium" | "fast" | "instant"
  scheduledAt?: string
}

export interface SmsSendResponse {
  success: boolean
  messageId?: string
  error?: string
}

export interface SmsDeliveryStatus {
  messageId: string
  status: "submitted" | "sent" | "delivered" | "failed"
  deliveredAt?: string
  errorCode?: string
}

export class SmsGatewayService {
  private config: SmsGatewayConfig

  constructor(config: SmsGatewayConfig) {
    this.config = config
  }

  async send(request: SmsSendRequest): Promise<SmsSendResponse> {
    // TODO: Replace with actual SMS provider API
    // Expected integration points:
    // - Kannel: http://HOST:PORT/sendsms?username=...&password=...&to=...&text=...
    // - SMPP: Use smpp npm package
    // - HTTP API: POST to provider endpoint with auth
    console.log("[SMS Gateway] Sending via", this.config.provider, request)
    return {
      success: true,
      messageId: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    }
  }

  async getDeliveryStatus(messageId: string): Promise<SmsDeliveryStatus> {
    // TODO: Query provider for actual delivery status
    return {
      messageId,
      status: Math.random() > 0.2 ? "delivered" : "failed",
      deliveredAt: new Date().toISOString(),
    }
  }

  async checkConnection(): Promise<boolean> {
    // TODO: Ping the provider to check connectivity
    return true
  }
}
