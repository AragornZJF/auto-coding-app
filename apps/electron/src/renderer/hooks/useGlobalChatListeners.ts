import { useEffect } from 'react'
import { useSetAtom } from 'jotai'
import {
  streamingTextAtom,
  streamingThinkingAtom,
  isGeneratingAtom,
  streamErrorAtom,
  currentMessagesAtom,
  currentConversationIdAtom,
  conversationsAtom,
} from '../atoms/chat'
import type { ChatMessage, ConversationMeta } from '@autocoding/shared'

/** 全局 Chat 流式事件监听器，在 main.tsx 顶层挂载 */
export function useGlobalChatListeners() {
  const setStreamingText = useSetAtom(streamingTextAtom)
  const setStreamingThinking = useSetAtom(streamingThinkingAtom)
  const setIsGenerating = useSetAtom(isGeneratingAtom)
  const setStreamError = useSetAtom(streamErrorAtom)
  const setCurrentMessages = useSetAtom(currentMessagesAtom)
  const setCurrentConvId = useSetAtom(currentConversationIdAtom)
  const setConversations = useSetAtom(conversationsAtom)

  useEffect(() => {
    const unsubChunk = window.api.chat.onStreamChunk((data) => {
      setStreamingText(prev => prev + data.content)
    })

    const unsubThinking = window.api.chat.onStreamThinking((data) => {
      setStreamingThinking(prev => prev + data.content)
    })

    const unsubComplete = window.api.chat.onStreamComplete(async (data) => {
      setIsGenerating(false)
      setStreamingText('')
      setStreamingThinking('')
      setStreamError(null)
      // 刷新消息列表
      const messages = await window.api.chat.getMessages(data.conversationId)
      setCurrentMessages(messages)
      // 刷新对话列表（更新标题等）
      const convs = await window.api.chat.listConversations()
      setConversations(convs)
    })

    const unsubError = window.api.chat.onStreamError((data) => {
      setIsGenerating(false)
      setStreamError(data.error)
      console.error('Chat 流式错误:', data.error)
    })

    return () => {
      unsubChunk()
      unsubThinking()
      unsubComplete()
      unsubError()
    }
  }, [setStreamingText, setStreamingThinking, setIsGenerating, setStreamError, setCurrentMessages, setConversations])
}
