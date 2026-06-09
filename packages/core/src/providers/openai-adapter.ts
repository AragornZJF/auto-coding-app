import type { ProviderAdapter, ProviderRequest, StreamRequestInput, StreamEvent } from './types.ts'

/**
 * OpenAI Chat Completions API 适配器
 * 兼容 OpenAI / 豆包 / 通义千问 / 自定义端点 等 OpenAI 协议供应商
 */
export class OpenAIAdapter implements ProviderAdapter {
  constructor(private providerId: string = 'openai') {}

  buildStreamRequest(input: StreamRequestInput, config: { baseUrl: string; apiKey: string }): ProviderRequest {
    const url = `${config.baseUrl.replace(/\/$/, '')}/v1/chat/completions`
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      'authorization': `Bearer ${config.apiKey}`,
    }

    const body = JSON.stringify({
      model: input.model,
      messages: input.messages.map(m => ({ role: m.role, content: m.content })),
      max_tokens: input.maxTokens ?? 4096,
      temperature: input.temperature ?? 0.7,
      stream: input.stream ?? true,
    })

    return { url, headers, body }
  }

  parseSSELine(line: string): StreamEvent[] {
    try {
      const json = JSON.parse(line)
      const events: StreamEvent[] = []

      const choice = json.choices?.[0]
      if (!choice) return events

      const delta = choice.delta
      if (delta?.reasoning_content) {
        events.push({ type: 'thinking', content: delta.reasoning_content })
      }
      if (delta?.content) {
        events.push({ type: 'text', content: delta.content })
      }
      if (choice.finish_reason) {
        events.push({ type: 'done' })
      }

      return events
    } catch {
      return []
    }
  }
}
