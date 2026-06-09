import type { ProviderAdapter, ProviderRequest, StreamRequestInput, StreamEvent } from './types.ts'

/**
 * Anthropic Messages API 适配器
 * 兼容 Anthropic / DeepSeek / Kimi / MiniMax / 智谱 等 Anthropic 协议供应商
 */
export class AnthropicAdapter implements ProviderAdapter {
  constructor(private providerId: string = 'anthropic') {}

  buildStreamRequest(input: StreamRequestInput, config: { baseUrl: string; apiKey: string }): ProviderRequest {
    const url = `${config.baseUrl.replace(/\/$/, '')}/v1/messages`
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
    }

    // 某些兼容供应商用 Authorization header
    if (this.providerId !== 'anthropic') {
      headers['authorization'] = `Bearer ${config.apiKey}`
      delete headers['x-api-key']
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

      switch (json.type) {
        case 'content_block_delta':
          if (json.delta?.type === 'thinking_delta') {
            events.push({ type: 'thinking', content: json.delta.thinking })
          } else if (json.delta?.type === 'text_delta') {
            events.push({ type: 'text', content: json.delta.text })
          }
          break
        case 'message_stop':
          events.push({ type: 'done' })
          break
        case 'error':
          events.push({ type: 'error', error: json.error?.message ?? '未知错误' })
          break
      }

      return events
    } catch {
      return []
    }
  }
}
