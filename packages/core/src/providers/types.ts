/** 流式请求输入 */
export interface StreamRequestInput {
  model: string
  messages: Array<{
    role: 'user' | 'assistant' | 'system'
    content: string
  }>
  maxTokens?: number
  temperature?: number
  stream?: boolean
}

/** 构建后的 HTTP 请求 */
export interface ProviderRequest {
  url: string
  headers: Record<string, string>
  body: string
}

/** 流式事件 */
export type StreamEventType = 'text' | 'thinking' | 'done' | 'error'

export interface StreamEvent {
  type: StreamEventType
  content?: string
  error?: string
}

/** Provider 适配器接口 */
export interface ProviderAdapter {
  buildStreamRequest(input: StreamRequestInput, config: { baseUrl: string; apiKey: string }): ProviderRequest
  parseSSELine(line: string): StreamEvent[]
}
