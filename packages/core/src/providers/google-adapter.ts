import type { ProviderAdapter, ProviderRequest, StreamRequestInput, StreamEvent } from './types.ts'

/**
 * Google Gemini API 适配器
 */
export class GoogleAdapter implements ProviderAdapter {
  buildStreamRequest(input: StreamRequestInput, config: { baseUrl: string; apiKey: string }): ProviderRequest {
    const url = `${config.baseUrl.replace(/\/$/, '')}/v1beta/models/${input.model}:streamGenerateContent?alt=sse&key=${config.apiKey}`
    const headers: Record<string, string> = {
      'content-type': 'application/json',
    }

    const body = JSON.stringify({
      contents: input.messages
        .filter(m => m.role !== 'system')
        .map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
      generationConfig: {
        maxOutputTokens: input.maxTokens ?? 4096,
        temperature: input.temperature ?? 0.7,
      },
    })

    return { url, headers, body }
  }

  parseSSELine(line: string): StreamEvent[] {
    try {
      const json = JSON.parse(line)
      const events: StreamEvent[] = []

      const candidate = json.candidates?.[0]
      if (!candidate) return events

      const parts = candidate.content?.parts ?? []
      for (const part of parts) {
        if (part.text) {
          events.push({ type: 'text', content: part.text })
        }
        if (part.thought) {
          events.push({ type: 'thinking', content: part.thought })
        }
      }

      if (candidate.finishReason) {
        events.push({ type: 'done' })
      }

      return events
    } catch {
      return []
    }
  }
}
