import path from 'node:path'
import os from 'node:os'
import fs from 'node:fs'

/** 获取应用数据根目录 */
export function getAppDataDir(): string {
  const isDev = !('electron' in globalThis) || process.env.NODE_ENV === 'development'
  const dirName = isDev ? '.auto-coding-app-dev' : '.auto-coding-app'
  return path.join(os.homedir(), dirName)
}

/** 确保目录存在 */
export function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
}

/** 配置文件路径集合 */
export function getConfigPaths() {
  const root = getAppDataDir()
  return {
    root,
    settings: path.join(root, 'settings.json'),
    channels: path.join(root, 'channels.json'),
    conversations: path.join(root, 'conversations.json'),
    conversationsDir: path.join(root, 'conversations'),
    agentSessions: path.join(root, 'agent-sessions.json'),
    agentSessionsDir: path.join(root, 'agent-sessions'),
    agentProjects: path.join(root, 'agent-projects'),
    attachments: path.join(root, 'attachments'),
  }
}

/** 初始化所有必要目录 */
export function initAppDirs(): void {
  const paths = getConfigPaths()
  const dirs = [
    paths.root,
    paths.conversationsDir,
    paths.agentSessionsDir,
    paths.agentProjects,
    paths.attachments,
  ]
  for (const dir of dirs) {
    ensureDir(dir)
  }
}
