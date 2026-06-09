import type { EnvironmentCheckResult } from '@autocoding/shared'
import { detectNode } from './node-detector.ts'
import { detectGit } from './git-detector.ts'
import { detectWsl } from './wsl-detector.ts'

/** 并行检测所有环境工具 */
export async function checkEnvironment(): Promise<EnvironmentCheckResult> {
  const [node, git, wsl] = await Promise.all([
    Promise.resolve(detectNode()),
    Promise.resolve(detectGit()),
    Promise.resolve(detectWsl()),
  ])

  return {
    node,
    git,
    wsl,
    checkedAt: Date.now(),
  }
}
