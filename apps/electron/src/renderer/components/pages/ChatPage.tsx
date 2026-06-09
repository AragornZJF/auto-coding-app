import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { useEffect, useCallback, useState, useRef } from "react";
import type {
  ConversationMeta,
  Channel,
  ChatMessage,
} from "@autocoding/shared";
import { useSTT } from "@/hooks/useSTT";
import {
  conversationsAtom,
  currentConversationIdAtom,
  currentMessagesAtom,
  streamingTextAtom,
  streamingThinkingAtom,
  isGeneratingAtom,
  streamErrorAtom,
  channelsAtom,
  selectedChannelIdAtom,
  selectedModelAtom,
} from "@/atoms/chat";

export function ChatPage() {
  const [conversationId, setConversationId] = useAtom(
    currentConversationIdAtom,
  );
  const setConversations = useSetAtom(conversationsAtom);
  const setMessages = useSetAtom(currentMessagesAtom);
  const setChannels = useSetAtom(channelsAtom);
  const conversations = useAtomValue(conversationsAtom);
  const channels = useAtomValue(channelsAtom);
  const setSelectedChannel = useSetAtom(selectedChannelIdAtom);
  const setSelectedModel = useSetAtom(selectedModelAtom);

  // 重命名状态
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const renameInputRef = useRef<HTMLInputElement>(null);

  // 删除确认状态
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletingTitle, setDeletingTitle] = useState("");

  useEffect(() => {
    async function load() {
      const [convs, chs] = await Promise.all([
        window.api.chat.listConversations(),
        window.api.channel.list(),
      ]);
      setConversations(convs);
      setChannels(chs);
      if (chs.length > 0) {
        setSelectedChannel(chs[0].id);
        if (chs[0].models.length > 0) {
          setSelectedModel(chs[0].models[0]);
        }
      }
    }
    load();
  }, [setConversations, setChannels, setSelectedChannel, setSelectedModel]);

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      return;
    }
    window.api.chat.getMessages(conversationId).then(setMessages);
  }, [conversationId, setMessages]);

  const createNew = useCallback(async () => {
    const conv = await window.api.chat.createConversation();
    setConversations(await window.api.chat.listConversations());
    setConversationId(conv.id);
  }, [setConversationId, setConversations]);

  const deleteConv = useCallback(
    async (id: string) => {
      const conv = conversations.find((c) => c.id === id);
      setDeletingTitle(conv?.title || "新对话");
      setDeletingId(id);
    },
    [conversations],
  );

  const confirmDelete = useCallback(async () => {
    if (!deletingId) return;
    await window.api.chat.deleteConversation(deletingId);
    if (conversationId === deletingId) setConversationId(null);
    setConversations(await window.api.chat.listConversations());
    setDeletingId(null);
  }, [deletingId, conversationId, setConversationId, setConversations]);

  const cancelDelete = useCallback(() => {
    setDeletingId(null);
  }, []);

  const startRename = useCallback((conv: ConversationMeta) => {
    setRenamingId(conv.id);
    setRenameValue(conv.title || "新对话");
    // 聚焦输入框（下一帧，等 DOM 更新）
    setTimeout(() => renameInputRef.current?.select(), 0);
  }, []);

  const confirmRename = useCallback(async () => {
    const id = renamingId;
    const value = renameValue;
    if (!id) return;
    setRenamingId(null); // 立即恢复界面
    const trimmed = value.trim();
    if (trimmed) {
      await window.api.chat.updateTitle(id, trimmed);
      setConversations(await window.api.chat.listConversations());
    }
  }, [renamingId, renameValue, setConversations]);

  const cancelRename = useCallback(() => {
    setRenamingId(null);
  }, []);

  return (
    <div className="flex h-full">
      {/* 左侧对话列表 */}
      <div className="w-[240px] border-r border-border/50 flex flex-col bg-background/30">
        <div className="p-3 pb-2">
          <button
            onClick={createNew}
            className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-[hsl(var(--dashed-border))] hover:border-[hsl(var(--dashed-border-hover))] bg-primary/5 hover:bg-primary/10 text-[12px] font-medium text-foreground/70 hover:text-foreground transition-colors duration-100 py-[7px]"
          >
            <span className="text-sm">+</span>
            <span>新对话</span>
          </button>
        </div>
        <div className="flex-1 overflow-auto px-2 pb-2 space-y-0.5 scrollbar-none">
          {conversations.length === 0 && (
            <div className="text-center py-8 text-[12px] text-foreground/30">
              暂无对话
            </div>
          )}
          {conversations.map((conv) => (
            <div
              key={conv.id}
              className={`group flex items-center gap-1 rounded-lg transition-colors duration-100 ${
                conversationId === conv.id
                  ? "bg-primary/10 text-foreground"
                  : "text-foreground/60 hover:bg-primary/5 hover:text-foreground"
              }`}
              onDoubleClick={() => startRename(conv)}
            >
              {renamingId === conv.id ? (
                /* 重命名输入框 */
                <input
                  ref={renameInputRef}
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") confirmRename();
                    if (e.key === "Escape") cancelRename();
                  }}
                  onBlur={confirmRename}
                  className="flex-1 mx-1.5 px-1.5 py-[5px] rounded-md text-[14px] leading-5 bg-background border border-primary/40 focus:outline-none focus:border-primary"
                  autoFocus
                />
              ) : (
                <>
                  <button
                    onClick={() => setConversationId(conv.id)}
                    className="flex-1 text-left px-2.5 py-[7px] truncate text-[14px] leading-5 cursor-pointer"
                  >
                    {conv.title || "新对话"}
                  </button>
                  <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 mr-1 transition-all duration-100">
                    {/* 重命名按钮 */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        startRename(conv);
                      }}
                      className="p-0.5 rounded text-foreground/30 hover:text-foreground/60 transition-colors duration-100"
                      title="重命名"
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </button>
                    {/* 删除按钮 */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteConv(conv.id);
                      }}
                      className="p-0.5 rounded text-foreground/30 hover:text-destructive transition-colors duration-100"
                      title="删除对话"
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                      </svg>
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 右侧主区域 */}
      <div className="flex flex-col flex-1 min-w-0">
        {conversationId ? (
          <ChatMainPanel conversationId={conversationId} channels={channels} />
        ) : (
          <EmptyChatState />
        )}
      </div>

      {/* 删除确认弹窗 */}
      {deletingId && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center"
          onClick={cancelDelete}
        >
          {/* 遮罩 */}
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" />
          {/* 弹窗卡片 */}
          <div
            className="relative bg-background rounded-xl shadow-lg border border-border/50 w-[320px] p-5 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-[12px] font-semibold text-foreground mb-2">
              删除对话
            </div>
            <div className="text-[12px] text-foreground/60 leading-relaxed">
              删除后，该对话将不可恢复
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={cancelDelete}
                className="px-4 py-[7px] rounded-lg text-[14px] text-foreground/50 hover:text-foreground hover:bg-muted transition-colors"
              >
                取消
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-[7px] rounded-lg text-[14px] font-medium bg-destructive text-destructive-foreground hover:opacity-90 transition-opacity"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EmptyChatState() {
  return (
    <div className="flex items-center justify-center flex-1">
      <div className="text-center animate-fade-in">
        <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 rounded-2xl bg-primary/10">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-primary"
          >
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
          </svg>
        </div>
        <div className="text-[12px] font-medium text-foreground/70 mb-1">
          开始新对话
        </div>
        <div className="text-[12px] text-foreground/30">
          从左侧选择或创建一个对话
        </div>
      </div>
    </div>
  );
}

interface ChatMainPanelProps {
  conversationId: string;
  channels: Channel[];
}

function ChatMainPanel({ conversationId, channels }: ChatMainPanelProps) {
  const messages = useAtomValue(currentMessagesAtom);
  const streamingText = useAtomValue(streamingTextAtom);
  const streamingThinking = useAtomValue(streamingThinkingAtom);
  const isGenerating = useAtomValue(isGeneratingAtom);
  const streamError = useAtomValue(streamErrorAtom);
  const setIsGenerating = useSetAtom(isGeneratingAtom);
  const setStreamingText = useSetAtom(streamingTextAtom);
  const setStreamError = useSetAtom(streamErrorAtom);
  const setCurrentMessages = useSetAtom(currentMessagesAtom);
  const selectedChannelId = useAtomValue(selectedChannelIdAtom);
  const selectedModel = useAtomValue(selectedModelAtom);
  const [input, setInput] = useState("");
  const {
    isListening,
    transcript,
    startListening,
    stopListening,
    clearTranscript,
  } = useSTT();
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (transcript) {
      setInput((prev) => prev + transcript);
      clearTranscript();
    }
  }, [transcript, clearTranscript]);

  // 自动滚动
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingText, streamingThinking]);

  // Textarea 自适应高度
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const ta = e.target;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 160) + "px";
  };

  const handleSend = useCallback(async () => {
    if (!input.trim() || isGenerating) return;
    if (!selectedChannelId || !selectedModel) {
      setStreamError("请先在设置中配置 AI 渠道和模型");
      return;
    }
    setStreamError(null);
    setIsGenerating(true);
    setStreamingText("");
    const content = input.trim();
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    // 立即在 UI 中显示用户消息
    const optimisticMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      createdAt: Date.now(),
    };
    setCurrentMessages((prev) => [...prev, optimisticMsg]);

    try {
      await window.api.chat.sendMessage({
        conversationId,
        content,
        channelId: selectedChannelId,
        model: selectedModel,
      });
    } catch (err) {
      setStreamError(err instanceof Error ? err.message : "发送失败");
      setIsGenerating(false);
    }
  }, [
    input,
    conversationId,
    selectedChannelId,
    selectedModel,
    isGenerating,
    setIsGenerating,
    setStreamingText,
    setStreamError,
    setCurrentMessages,
  ]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend],
  );

  const handleStop = useCallback(() => {
    window.api.chat.stopGeneration(conversationId);
  }, [conversationId]);

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* 消息区域 */}
      <div ref={scrollRef} className="flex-1 px-6 py-4 space-y-5 overflow-auto">
        {messages.length === 0 && !streamingText && !streamingThinking && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center animate-fade-in">
              <div className="text-[12px] text-foreground/30">
                发送消息开始对话
              </div>
            </div>
          </div>
        )}
        {messages.map((msg) => (
          <MessageBubble key={msg.id} msg={msg} />
        ))}

        {/* 流式思考 */}
        {streamingThinking && (
          <div className="flex gap-3 animate-fade-in">
            <div className="size-7 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
              <span className="text-[14px]">AI</span>
            </div>
            <div className="flex-1 min-w-0 pt-1.5">
              <div className="text-[13px] text-foreground/30 mb-1.5">
                思考中...
              </div>
              <div className="text-[14px] text-foreground/50 leading-relaxed whitespace-pre-wrap italic">
                {streamingThinking}
              </div>
            </div>
          </div>
        )}

        {/* 流式输出 */}
        {streamingText && (
          <div className="flex gap-3 animate-fade-in">
            <div className="size-7 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
              <span className="text-[14px]">AI</span>
            </div>
            <div className="flex-1 min-w-0 pt-1.5">
              <div className="text-[14px] text-foreground leading-relaxed whitespace-pre-wrap">
                {streamingText}
              </div>
            </div>
          </div>
        )}

        {/* 错误提示 */}
        {streamError && (
          <div className="flex gap-3 animate-fade-in">
            <div className="size-7 rounded-full bg-destructive/10 flex items-center justify-center shrink-0 mt-0.5">
              <span className="text-[14px] text-destructive">!</span>
            </div>
            <div className="flex-1 min-w-0 pt-1.5">
              <div className="text-[14px] text-destructive leading-relaxed bg-destructive/5 rounded-lg px-3 py-2">
                {streamError}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 底部输入区域 */}
      <div className="px-4 pt-1 pb-4">
        {channels.length === 0 ? (
          <div className="text-center py-6 text-[12px] text-foreground/30">
            请先在设置中添加 AI 渠道
          </div>
        ) : (
          <div className="relative rounded-[17px] border-[0.5px] border-border/80 bg-background/80 backdrop-blur-sm shadow-card">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="输入消息..."
              disabled={isGenerating}
              rows={1}
              className="w-full resize-none bg-transparent px-4 pt-3 pb-10 text-[14px] text-foreground placeholder:text-foreground/25 focus:outline-none disabled:opacity-50 leading-relaxed"
            />
            <div className="absolute flex items-center justify-between bottom-2 left-3 right-3">
              <div className="flex items-center gap-1">
                {/* 模型标签 */}
                <span className="text-[13px] text-foreground/25 px-1.5 py-0.5 rounded bg-muted/50">
                  {selectedModel || "选择模型"}
                </span>
              </div>
              <div className="flex items-center gap-1">
                {/* 语音按钮 */}
                <button
                  onClick={isListening ? stopListening : startListening}
                  className={`p-1.5 rounded-lg transition-colors duration-100 ${
                    isListening
                      ? "bg-red-500/10 text-red-500 hover:bg-red-500/20"
                      : "text-foreground/30 hover:text-foreground/60 hover:bg-muted/50"
                  }`}
                  title={isListening ? "停止录音" : "语音输入"}
                >
                  {isListening ? (
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <circle cx="12" cy="12" r="4">
                        <animate
                          attributeName="r"
                          values="4;6;4"
                          dur="1s"
                          repeatCount="indefinite"
                        />
                      </circle>
                    </svg>
                  ) : (
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
                      <path d="M19 10v2a7 7 0 01-14 0v-2" />
                      <line x1="12" y1="19" x2="12" y2="23" />
                      <line x1="8" y1="23" x2="16" y2="23" />
                    </svg>
                  )}
                </button>
                {/* 发送/停止按钮 */}
                {isGenerating ? (
                  <button
                    onClick={handleStop}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[13px] font-medium text-destructive hover:bg-[hsl(var(--stop-hover-bg))] transition-colors duration-100"
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <rect x="6" y="6" width="12" height="12" rx="2" />
                    </svg>
                    停止
                  </button>
                ) : (
                  <button
                    onClick={handleSend}
                    disabled={!input.trim()}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[13px] font-medium bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed transition-opacity duration-100"
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="22" y1="2" x2="11" y2="13" />
                      <polygon points="22 2 15 22 11 13 2 9 22 2" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** 消息气泡 */
function MessageBubble({
  msg,
}: {
  msg: { id: string; role: string; content: string; thinking?: string };
}) {
  const isUser = msg.role === "user";

  if (isUser) {
    return (
      <div className="flex justify-end gap-3 animate-fade-in">
        <div className="max-w-[75%] min-w-0">
          <div className="bg-primary/10 rounded-2xl rounded-tr-md px-4 py-2.5">
            <div className="text-[14px] text-foreground leading-relaxed whitespace-pre-wrap">
              {msg.content}
            </div>
          </div>
        </div>
        <div className="size-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0 mt-0.5">
          <span className="text-[13px] font-medium text-primary">U</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3 animate-fade-in">
      <div className="size-7 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
        <span className="text-[12px] text-foreground/50">AI</span>
      </div>
      <div className="flex-1 min-w-0 pt-1.5">
        {msg.thinking && (
          <details className="mb-2">
            <summary className="text-[13px] text-foreground/30 cursor-pointer hover:text-foreground/50 transition-colors">
              思考过程
            </summary>
            <div className="mt-1.5 text-[13px] text-foreground/40 leading-relaxed whitespace-pre-wrap italic bg-muted/30 rounded-lg px-3 py-2">
              {msg.thinking}
            </div>
          </details>
        )}
        <div className="text-[14px] text-foreground leading-relaxed whitespace-pre-wrap">
          {msg.content}
        </div>
      </div>
    </div>
  );
}
