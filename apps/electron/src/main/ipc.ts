import { ipcMain, type BrowserWindow } from "electron";
import {
  ENVIRONMENT_IPC_CHANNELS,
  SETTINGS_IPC_CHANNELS,
  CHANNEL_IPC_CHANNELS,
  CHAT_IPC_CHANNELS,
  AGENT_IPC_CHANNELS,
} from "@autocoding/shared";
import type {
  AppSettings,
  ChannelCreateInput,
  FetchModelsInput,
  AgentLoopConfig,
  AgentInterventionCommand,
} from "@autocoding/shared";
import { checkEnvironment } from "./lib/environment-checker.ts";
import { getConfigPaths } from "./lib/config-paths.ts";
import { readJsonFile, writeJsonFile } from "./lib/storage-service.ts";
import {
  listChannels,
  createChannel,
  updateChannel,
  deleteChannel,
  testChannel,
  fetchModels,
} from "./lib/channel-manager.ts";
import {
  listConversations,
  createConversation,
  getMessages,
  deleteConversation,
  updateTitle,
} from "./lib/conversation-manager.ts";
import { sendMessage, stopGeneration } from "./lib/chat-service.ts";
import {
  startSTTSession,
  sendSTTAudio,
  stopSTTSession,
} from "./lib/stt-service.ts";
import {
  startLoop,
  stopLoop,
  pauseLoop,
  resumeLoop,
  getAgentStatus,
} from "./lib/ralph-orchestrator.ts";

const defaultSettings: AppSettings = {
  themeMode: "system",
  language: "zh-CN",
};

/** 获取当前窗口 */
function getWindow(event: Electron.IpcMainInvokeEvent): BrowserWindow {
  return event.sender.getOwnerBrowserWindow();
}

/** 注册所有 IPC 处理器 */
export function registerIpcHandlers(): void {
  // ===== 环境检测 =====
  ipcMain.handle(ENVIRONMENT_IPC_CHANNELS.CHECK, async () => {
    return checkEnvironment();
  });

  // ===== 设置 =====
  ipcMain.handle(SETTINGS_IPC_CHANNELS.GET, async () => {
    const paths = getConfigPaths();
    return readJsonFile<AppSettings>(paths.settings, defaultSettings);
  });

  ipcMain.handle(
    SETTINGS_IPC_CHANNELS.SET,
    async (_event, settings: Partial<AppSettings>) => {
      const paths = getConfigPaths();
      const current = readJsonFile<AppSettings>(
        paths.settings,
        defaultSettings,
      );
      const updated = { ...current, ...settings };
      writeJsonFile(paths.settings, updated);
      return updated;
    },
  );

  // ===== 渠道管理 =====
  ipcMain.handle(CHANNEL_IPC_CHANNELS.LIST, async () => listChannels());
  ipcMain.handle(
    CHANNEL_IPC_CHANNELS.CREATE,
    async (_event, input: ChannelCreateInput) => createChannel(input),
  );
  ipcMain.handle(
    CHANNEL_IPC_CHANNELS.UPDATE,
    async (_event, id: string, updates: Partial<ChannelCreateInput>) =>
      updateChannel(id, updates),
  );
  ipcMain.handle(CHANNEL_IPC_CHANNELS.DELETE, async (_event, id: string) =>
    deleteChannel(id),
  );
  ipcMain.handle(CHANNEL_IPC_CHANNELS.TEST, async (_event, id: string) =>
    testChannel(id),
  );
  ipcMain.handle(
    CHANNEL_IPC_CHANNELS.FETCH_MODELS,
    async (_event, input: FetchModelsInput) => fetchModels(input),
  );

  // ===== Chat =====
  ipcMain.handle(CHAT_IPC_CHANNELS.LIST_CONVERSATIONS, async () =>
    listConversations(),
  );
  ipcMain.handle(
    CHAT_IPC_CHANNELS.CREATE_CONVERSATION,
    async (_event, input?: { title?: string }) => createConversation(input),
  );
  ipcMain.handle(CHAT_IPC_CHANNELS.GET_MESSAGES, async (_event, id: string) =>
    getMessages(id),
  );
  ipcMain.handle(CHAT_IPC_CHANNELS.SEND_MESSAGE, async (event, input) => {
    await sendMessage(getWindow(event), input);
  });
  ipcMain.handle(
    CHAT_IPC_CHANNELS.STOP_GENERATION,
    async (_event, id: string) => stopGeneration(id),
  );
  ipcMain.handle(
    CHAT_IPC_CHANNELS.DELETE_CONVERSATION,
    async (_event, id: string) => deleteConversation(id),
  );
  ipcMain.handle(
    CHAT_IPC_CHANNELS.UPDATE_TITLE,
    async (_event, id: string, title: string) => updateTitle(id, title),
  );

  // ===== Agent (Ralph Wiggum) =====
  ipcMain.handle(
    AGENT_IPC_CHANNELS.START_LOOP,
    async (event, config: AgentLoopConfig) => {
      await startLoop(getWindow(event), config);
    },
  );

  ipcMain.handle(AGENT_IPC_CHANNELS.STOP_LOOP, async (_event) => {
    const status = getAgentStatus();
    if (status.config) stopLoop(status.config.projectPath);
  });

  ipcMain.handle(AGENT_IPC_CHANNELS.PAUSE_LOOP, async (_event) => {
    const status = getAgentStatus();
    if (status.config) pauseLoop(status.config.projectPath);
  });

  ipcMain.handle(AGENT_IPC_CHANNELS.RESUME_LOOP, async (event) => {
    await resumeLoop(getWindow(event));
  });

  ipcMain.handle(AGENT_IPC_CHANNELS.GET_STATUS, async () => {
    return getAgentStatus();
  });

  // ===== STT 语音输入 =====
  ipcMain.handle("stt:start", async (event) => {
    return startSTTSession(getWindow(event));
  });

  ipcMain.handle("stt:send-audio", async (_event, audioData: ArrayBuffer) => {
    sendSTTAudio(audioData);
  });

  ipcMain.handle("stt:stop", async () => {
    stopSTTSession();
  });
}
