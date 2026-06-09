import { Provider } from 'jotai'
import { AppShell } from './components/layout/AppShell'
import { useGlobalChatListeners } from './hooks/useGlobalChatListeners'
import { useGlobalAgentListeners } from './hooks/useGlobalAgentListeners'

function GlobalListeners() {
  useGlobalChatListeners()
  useGlobalAgentListeners()
  return null
}

export function App() {
  return (
    <Provider>
      <GlobalListeners />
      <AppShell />
    </Provider>
  )
}
