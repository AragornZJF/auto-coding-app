import type { ChatMessage, ConversationMeta } from '@autocoding/shared'
import { readJsonFile, writeJsonFile, appendJsonlLine, readJsonlFile } from './storage-service.ts'
import { getConfigPaths } from './config-paths.ts'
import path from 'node:path'
import fs from 'node:fs'

interface ConversationsData {
  version: number
  conversations: ConversationMeta[]
}

/** 获取所有对话 */
export function listConversations(): ConversationMeta[] {
  const paths = getConfigPaths()
  const data = readJsonFile<ConversationsData>(paths.conversations, { version: 1, conversations: [] })
  return data.conversations.sort((a, b) => b.updatedAt - a.updatedAt)
}

/** 创建对话 */
export function createConversation(input?: { title?: string; channelId?: string; model?: string }): ConversationMeta {
  const paths = getConfigPaths()
  const data = readJsonFile<ConversationsData>(paths.conversations, { version: 1, conversations: [] })

  const conversation: ConversationMeta = {
    id: crypto.randomUUID(),
    title: input?.title ?? '新对话',
    channelId: input?.channelId,
    model: input?.model,
    messageCount: 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }

  data.conversations.push(conversation)
  writeJsonFile(paths.conversations, data)

  // 确保 JSONL 目录存在（appendJsonlLine 会自动创建文件，无需预写内容）
  const jsonlPath = path.join(paths.conversationsDir, `${conversation.id}.jsonl`)
  const dir = path.dirname(jsonlPath)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }

  return conversation
}

/** 获取对话消息 */
export function getMessages(conversationId: string): ChatMessage[] {
  const paths = getConfigPaths()
  const jsonlPath = path.join(paths.conversationsDir, `${conversationId}.jsonl`)
  return readJsonlFile<ChatMessage>(jsonlPath)
}

/** 追加消息 */
export function appendMessage(conversationId: string, message: ChatMessage): void {
  const paths = getConfigPaths()
  const jsonlPath = path.join(paths.conversationsDir, `${conversationId}.jsonl`)
  appendJsonlLine(jsonlPath, message)

  // 更新对话元数据
  const data = readJsonFile<ConversationsData>(paths.conversations, { version: 1, conversations: [] })
  const conv = data.conversations.find(c => c.id === conversationId)
  if (conv) {
    conv.messageCount++
    conv.updatedAt = Date.now()
    writeJsonFile(paths.conversations, data)
  }
}

/** 更新对话标题 */
export function updateTitle(conversationId: string, title: string): boolean {
  const paths = getConfigPaths()
  const data = readJsonFile<ConversationsData>(paths.conversations, { version: 1, conversations: [] })

  const conv = data.conversations.find(c => c.id === conversationId)
  if (!conv) return false

  conv.title = title
  conv.updatedAt = Date.now()
  writeJsonFile(paths.conversations, data)
  return true
}

/** 删除对话 */
export function deleteConversation(conversationId: string): boolean {
  const paths = getConfigPaths()
  const data = readJsonFile<ConversationsData>(paths.conversations, { version: 1, conversations: [] })

  const idx = data.conversations.findIndex(c => c.id === conversationId)
  if (idx === -1) return false

  data.conversations.splice(idx, 1)
  writeJsonFile(paths.conversations, data)

  // 删除 JSONL 文件
  const jsonlPath = path.join(paths.conversationsDir, `${conversationId}.jsonl`)
  try { require('fs').unlinkSync(jsonlPath) } catch { /* 忽略 */ }

  return true
}
