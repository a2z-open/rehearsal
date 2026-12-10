// The page shell. One window, three panes, one status line:
//
//   rail ("View as")  |  workspace (Check or Story)  |  inspector (Evidence)
//   ---------------------------- status bar ----------------------------
//
// The other UI role fills components/manager, components/proof and components/story.
// Nothing in this file needs to change for that.
import { useState } from 'react'

import { ManagerView } from '@/components/manager/ManagerView'
import { PensionView } from '@/components/pension/PensionView'
import { ProofPanel } from '@/components/proof/ProofPanel'
import { Rail, StatusBar, TopBar } from '@/components/shell/Shell'
import type { Screen, ViewAs } from '@/components/shell/Shell'
import { StoryPanel } from '@/components/story/StoryPanel'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useManagers, useRun } from '@/lib/run'

export default function App() {
  const managers = useManagers()
  const { run, source, online, start } = useRun()
  const [viewAs, setViewAs] = useState<ViewAs>('pension')
  const [screen, setScreen] = useState<Screen>('check')

  const manager = managers.find((m) => m.id === viewAs)
  const title = manager ? manager.name : 'Pension'
  const subtitle = manager
    ? manager.role === 'candidate'
      ? 'Candidate manager. Sees its own positions only.'
      : 'Current manager. Sees its own positions only.'
    : 'Investment committee. Sees one number per pair.'

  return (
    <TooltipProvider>
      <div className="grid h-dvh grid-cols-[236px_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_30px] bg-background xl:grid-cols-[236px_minmax(0,1fr)_344px]">
        <Rail managers={managers} viewAs={viewAs} onViewAs={setViewAs} />

        <main className="flex min-h-0 min-w-0 flex-col">
          <TopBar title={title} subtitle={subtitle} screen={screen} onScreen={setScreen} source={source} online={online} />
          <div className="min-h-0 flex-1 overflow-y-auto">
            {screen === 'story' ? (
              <StoryPanel run={run} managers={managers} />
            ) : manager ? (
              <ManagerView manager={manager} run={run} managers={managers} />
            ) : (
              <PensionView run={run} managers={managers} start={start} />
            )}
            {/* below the xl width there is no room for the inspector, so the evidence follows the view */}
            <div className="border-t px-8 py-6 xl:hidden">
              <ProofPanel run={run} managers={managers} />
            </div>
          </div>
        </main>

        <aside aria-label="Evidence" className="hidden min-h-0 flex-col border-l bg-paper-raised xl:flex">
          <div className="label-mono flex h-[52px] shrink-0 items-center border-b px-5 text-ink-muted">Evidence</div>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            <ProofPanel run={run} managers={managers} />
          </div>
        </aside>

        <StatusBar run={run} />
      </div>
    </TooltipProvider>
  )
}
