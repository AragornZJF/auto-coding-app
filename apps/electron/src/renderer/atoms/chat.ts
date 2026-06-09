import { atom } from 'jotai'
import type { ConversationMeta, ChatMessage, Channel } from '@autocoding/shared'

/** 对话列表 */
export const conversationsAtom = atom<ConversationMeta[]>([])

/** 当前对话 ID */
export const currentConversationIdAtom = atom<string | null>(null)

/** 当前对话消息 */
export const currentMessagesAtom = atom<ChatMessage[]>([])

/** 流式状态：正在生成的文本 */
export const streamingTextAtom = atom('')

/** 流式思考内容 */
export const streamingThinkingAtom = atom('')

/** 是否正在生成 */
export const isGeneratingAtom = atom(false)

/** 流式错误信息 */
export const streamErrorAtom = atom<string | null>(null)

/** 渠道列表 */
export const channelsAtom = atom<Channel[]>([])

/** 当前选择的渠道 ID */
export const selectedChannelIdAtom = atom<string | undefined>(undefined)

/** 当前选择的模型 */
export const selectedModelAtom = atom<string | undefined>(undefined)
