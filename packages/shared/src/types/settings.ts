/** 主题模式 */
export type ThemeMode = 'light' | 'dark' | 'system'

/** 应用设置 */
export interface AppSettings {
  themeMode: ThemeMode
  language: 'zh-CN' | 'en-US'
  proxy?: string
  sttProvider?: 'doubao' | 'whisper'
  sttApiKey?: string
  sttApiUrl?: string
}
