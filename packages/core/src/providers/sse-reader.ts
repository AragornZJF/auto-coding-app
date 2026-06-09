/**
 * SSE 行解析器 — 从 ReadableStream 中提取 SSE 事件行
 */
export function createSSEReader() {
  let buffer = ''

  return {
    /** 喂入原始文本，返回解析出的 SSE data 行 */
    feed(chunk: string): string[] {
      buffer += chunk
      const lines: string[] = []

      let idx: number
      while ((idx = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, idx).replace(/\r$/, '')
        buffer = buffer.slice(idx + 1)

        if (line.startsWith('data: ')) {
          const data = line.slice(6)
          if (data === '[DONE]') continue
          lines.push(data)
        }
      }

      return lines
    },
  }
}
