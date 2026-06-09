/** 工具检测结果 */
export interface ToolCheckResult {
  name: string
  installed: boolean
  version?: string
  path?: string
  error?: string
  meetsRequirement: boolean
  minVersion?: string
}

/** 环境检测结果 */
export interface EnvironmentCheckResult {
  node: ToolCheckResult
  git: ToolCheckResult
  wsl: ToolCheckResult
  bun?: ToolCheckResult
  checkedAt: number
}
