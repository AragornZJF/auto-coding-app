/** 聊天消息 */
export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  model?: string
  channelId?: string
  thinking?: string
  createdAt: number
}

/** 对话元数据 */
export interface ConversationMeta {
  id: string
  title: string
  channelId?: string
  model?: string
  messageCount: number
  createdAt: number
  updatedAt: number
}

/** 创建对话输入 */
export interface ConversationCreateInput {
  title?: string
  channelId?: string
  model?: string
}

/** 发送消息输入 */
export interface ChatSendInput {
  conversationId: string
  content: string
  channelId: string
  model: string
  attachments?: string[]
}

/** 流式事件类型 */
export type StreamEventType = 'text' | 'thinking' | 'done' | 'error'

/** 流式事件 */
export interface StreamEvent {
  type: StreamEventType
  content?: string
  error?: string
}
