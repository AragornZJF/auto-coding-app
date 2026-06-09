import type { BrowserWindow } from 'electron'
import type { ChatMessage, ChatSendInput, StreamEvent } from '@autocoding/shared'
import { CHAT_IPC_CHANNELS } from '@autocoding/shared'
import { getAdapter, createSSEReader } from '@autocoding/core'
import { getChannel, decryptApiKey } from './channel-manager.ts'
import { appendMessage, getMessages, updateTitle } from './conversation-manager.ts'

/** 活跃的 abort 控制器，按 conversationId 管理 */
const abortControllers = new Map<string, AbortController>()

/** 发送消息并流式返回 */
export async function sendMessage(
  win: BrowserWindow,
  input: ChatSendInput,
): Promise<void> {
  const channel = getChannel(input.channelId)
  if (!channel) {
    win.webContents.send(CHAT_IPC_CHANNELS.STREAM_ERROR, {
      conversationId: input.conversationId,
      error: '渠道不存在',
    })
    return
  }

  const apiKey = decryptApiKey(channel.apiKey)
  const adapter = getAdapter(channel.providerType)
  if (!adapter) {
    win.webContents.send(CHAT_IPC_CHANNELS.STREAM_ERROR, {
      conversationId: input.conversationId,
      error: `不支持的供应商: ${channel.providerType}`,
    })
    return
  }

  // 保存用户消息
  const userMessage: ChatMessage = {
    id: crypto.randomUUID(),
    role: 'user',
    content: input.content,
    createdAt: Date.now(),
  }
  appendMessage(input.conversationId, userMessage)

  // 构建消息历史
  const history = getMessages(input.conversationId)
  const messages = history.map(m => ({ role: m.role, content: m.content }))

  // 构建 HTTP 请求
  const request = adapter.buildStreamRequest({
    model: input.model,
    messages,
    stream: true,
  }, { baseUrl: channel.baseUrl, apiKey })

  // 创建 abort controller
  const abortController = new AbortController()
  abortControllers.set(input.conversationId, abortController)

  try {
    const response = await fetch(request.url, {
      method: 'POST',
      headers: request.headers,
      body: request.body,
      signal: abortController.signal,
    })

    if (!response.ok) {
      const errorText = await response.text().catch(() => '')
      throw new Error(`HTTP ${response.status}: ${errorText.slice(0, 200)}`)
    }

    if (!response.body) {
      throw new Error('响应体为空')
    }

    // SSE 流式读取
    const reader = response.body.getReader()
    const sseReader = createSSEReader()
    const decoder = new TextDecoder()
    let assistantContent = ''
    let thinkingContent = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const chunk = decoder.decode(value, { stream: true })
      const sseLines = sseReader.feed(chunk)

      for (const line of sseLines) {
        const events = adapter.parseSSELine(line)
        for (const event of events) {
          switch (event.type) {
            case 'text':
              assistantContent += event.content ?? ''
              win.webContents.send(CHAT_IPC_CHANNELS.STREAM_CHUNK, {
                conversationId: input.conversationId,
                content: event.content,
              })
              break
            case 'thinking':
              thinkingContent += event.content ?? ''
              win.webContents.send(CHAT_IPC_CHANNELS.STREAM_THINKING, {
                conversationId: input.conversationId,
                content: event.content,
              })
              break
            case 'error':
              win.webContents.send(CHAT_IPC_CHANNELS.STREAM_ERROR, {
                conversationId: input.conversationId,
                error: event.error,
              })
              break
          }
        }
      }
    }

    // 保存助手消息
    if (assistantContent) {
      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: assistantContent,
        model: input.model,
        channelId: input.channelId,
        thinking: thinkingContent || undefined,
        createdAt: Date.now(),
      }
      appendMessage(input.conversationId, assistantMessage)
    }

    // 自动生成标题（第一条用户消息后，用消息内容命名会话）
    if (history.length === 1 && assistantContent) {
      const title = input.content.slice(0, 50) + (input.content.length > 50 ? '...' : '')
      updateTitle(input.conversationId, title)
    }

    win.webContents.send(CHAT_IPC_CHANNELS.STREAM_COMPLETE, {
      conversationId: input.conversationId,
    })
  } catch (err) {
    if ((err as Error).name !== 'AbortError') {
      win.webContents.send(CHAT_IPC_CHANNELS.STREAM_ERROR, {
        conversationId: input.conversationId,
        error: err instanceof Error ? err.message : '请求失败',
      })
    }
  } finally {
    abortControllers.delete(input.conversationId)
  }
}

/** 停止生成 */
export function stopGeneration(conversationId: string): void {
  const controller = abortControllers.get(conversationId)
  if (controller) {
    controller.abort()
    abortControllers.delete(conversationId)
  }
}
