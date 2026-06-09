import { atom, useAtomValue } from 'jotai'
import type { EnvironmentCheckResult } from '@autocoding/shared'

/** 环境检测结果 */
export const environmentCheckResultAtom = atom<EnvironmentCheckResult | null>(null)

/** 环境检测加载状态 */
export const environmentLoadingAtom = atom(false)

/** 便捷 hook */
export function useEnvironmentAtom() {
  return {
    result: useAtomValue(environmentCheckResultAtom),
    loading: useAtomValue(environmentLoadingAtom),
  }
}
