import { atom, useAtomValue } from 'jotai'
import type { AppSettings, ThemeMode } from '@autocoding/shared'

/** 应用设置 */
export const settingsAtom = atom<AppSettings>({
  themeMode: 'system',
  language: 'zh-CN',
})

/** 当前主题 */
export const themeAtom = atom<ThemeMode>((get) => get(settingsAtom).themeMode)

/** 便捷 hook */
export function useSettings() {
  return {
    settings: useAtomValue(settingsAtom),
    theme: useAtomValue(themeAtom),
  }
}
