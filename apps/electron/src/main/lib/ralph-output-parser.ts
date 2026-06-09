import type { AgentStreamEvent } from '@autocoding/shared'

/**
 * 解析 claude CLI 的 stream-json 输出行
 * 每行是一个 JSON 对象，格式参考 Claude CLI 文档
 */
export function parseStreamJsonLine(line: string): AgentStreamEvent | null {
  try {
    const json = JSON.parse(line)

    // claude CLI stream-json 格式
    switch (json.type) {
      case 'assistant':
        // 助手文本消息
        if (json.message?.content) {
          for (const block of json.message.content) {
            if (block.type === 'text') {
              return { type: 'text', content: block.text }
            }
            if (block.type === 'thinking') {
              return { type: 'thinking', content: block.thinking }
            }
          }
        }
        return null

      case 'tool_use':
        return {
          type: 'tool_start',
          toolName: json.name ?? json.tool_name,
          toolInput: typeof json.input === 'string' ? json.input : JSON.stringify(json.input),
        }

      case 'tool_result':
        return {
          type: 'tool_result',
          toolName: json.name ?? json.tool_name,
          toolOutput: typeof json.output === 'string' ? json.output : JSON.stringify(json.output),
        }

      case 'content_block_delta':
        if (json.delta?.type === 'text_delta') {
          return { type: 'text', content: json.delta.text }
        }
        if (json.delta?.type === 'thinking_delta') {
          return { type: 'thinking', content: json.delta.thinking }
        }
        return null

      case 'result':
        // 一次性返回完整结果
        if (json.result) {
          return { type: 'text', content: json.result }
        }
        return null

      case 'system':
        // 系统消息，忽略
        return null

      case 'error':
        return { type: 'error', error: json.error?.message ?? json.message ?? '未知错误' }

      default:
        // 尝试提取文本内容
        if (json.content && typeof json.content === 'string') {
          return { type: 'text', content: json.content }
        }
        if (json.text && typeof json.text === 'string') {
          return { type: 'text', content: json.text }
        }
        return null
    }
  } catch {
    // 非 JSON 行，作为纯文本处理
    if (line.trim()) {
      return { type: 'text', content: line }
    }
    return null
  }
}
