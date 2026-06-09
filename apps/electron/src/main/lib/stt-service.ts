import type { BrowserWindow } from 'electron'
import { getConfigPaths } from './config-paths.ts'
import { readJsonFile } from './storage-service.ts'
import type { AppSettings } from '@autocoding/shared'
import crypto from 'node:crypto'
import zlib from 'node:zlib'

/** STT 会话状态 */
interface STTSession {
  ws: WebSocket | null
  status: 'idle' | 'connecting' | 'listening' | 'error'
}

let session: STTSession = { ws: null, status: 'idle' }

/** 获取 STT 配置 */
async function getSTTConfig(): Promise<{ provider: string; apiUrl: string; apiKey: string } | null> {
  const paths = getConfigPaths()
  const settings = readJsonFile<AppSettings>(paths.settings, { themeMode: 'system', language: 'zh-CN' })
  if (!settings.sttProvider || !settings.sttApiUrl || !settings.sttApiKey) return null
  return { provider: settings.sttProvider, apiUrl: settings.sttApiUrl, apiKey: settings.sttApiKey }
}

/** 启动 STT 会话（豆包 ASR WebSocket 协议） */
export async function startSTTSession(win: BrowserWindow): Promise<boolean> {
  if (session.status === 'listening') return true

  const config = await getSTTConfig()
  if (!config) {
    win.webContents.send('stt:state-change', { status: 'error', message: '请先在设置中配置语音输入服务' })
    return false
  }

  session.status = 'connecting'
  win.webContents.send('stt:state-change', { status: 'connecting', message: '正在连接...' })

  return new Promise((resolve) => {
    try {
      // 构造带认证的 WebSocket URL
      const url = new URL(config.apiUrl)
      if (config.provider === 'doubao') {
        // 豆包 ASR 需要特定的认证参数
        url.searchParams.set('token', config.apiKey)
      }

      const ws = new WebSocket(url.toString())

      ws.onopen = () => {
        session.ws = ws
        session.status = 'listening'
        win.webContents.send('stt:state-change', { status: 'listening', message: '正在监听' })
        resolve(true)
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data as string)

          // 通用 ASR 响应处理
          if (data.result || data.text) {
            const text = data.result?.text ?? data.text ?? ''
            const isFinal = data.result?.is_final ?? data.is_final ?? false
            win.webContents.send('stt:transcript', { text, isFinal })
          }

          // 豆包 ASR 格式
          if (data.payload_msg?.result) {
            const result = data.payload_msg.result
            win.webContents.send('stt:transcript', {
              text: result.text ?? '',
              isFinal: result.is_final ?? false,
            })
          }
        } catch { /* 忽略非 JSON 消息 */ }
      }

      ws.onerror = () => {
        session.status = 'error'
        win.webContents.send('stt:state-change', { status: 'error', message: 'WebSocket 连接错误' })
        resolve(false)
      }

      ws.onclose = () => {
        session.ws = null
        session.status = 'idle'
        win.webContents.send('stt:state-change', { status: 'idle', message: '' })
      }

      // 连接超时
      setTimeout(() => {
        if (session.status === 'connecting') {
          ws.close()
          resolve(false)
        }
      }, 10000)
    } catch (err) {
      session.status = 'error'
      win.webContents.send('stt:state-change', { status: 'error', message: err instanceof Error ? err.message : '连接失败' })
      resolve(false)
    }
  })
}

/** 发送音频数据 */
export function sendSTTAudio(audioData: ArrayBuffer): void {
  if (session.ws && session.ws.readyState === WebSocket.OPEN) {
    session.ws.send(audioData)
  }
}

/** 停止 STT 会话 */
export function stopSTTSession(): void {
  if (session.ws) {
    session.ws.close()
    session.ws = null
  }
  session.status = 'idle'
}
