// The page shell: rail ("View as") | workspace | evidence. Story takes the workspace and the evidence column.
// Everything on the Check screen fits one 1440x900 window, so the presenter never scrolls.
//
// The other UI role fills components/manager, components/proof and components/story.
// Nothing in this file needs to change for that.
import { useState } from 'react'

import { ManagerView } from '@/components/manager/ManagerView'
import { PensionView } from '@/components/pension/PensionView'
import { ProofPanel } from '@/components/proof/ProofPanel'
import { Rail, TopBar } from '@/components/shell/Shell'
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
      <div className="grid h-dvh grid-cols-[240px_minmax(0,1fr)] bg-background">
        <Rail managers={managers} viewAs={viewAs} onViewAs={setViewAs} />

        <main className="flex min-h-0 min-w-0 flex-col">
          <TopBar title={title} subtitle={subtitle} screen={screen} onScreen={setScreen} source={source} online={online} run={run} />
          {screen === 'story' ? (
            <div className="min-h-0 flex-1 overflow-y-auto">
              <StoryPanel run={run} managers={managers} />
            </div>
          ) : (
            <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_340px]">
              <div className="min-h-0 overflow-y-auto">
                {manager ? (
                  <ManagerView manager={manager} run={run} managers={managers} />
                ) : (
                  <PensionView run={run} managers={managers} start={start} />
                )}
              </div>
              <aside aria-label="Evidence" className="min-h-0 overflow-y-auto border-l bg-paper-raised px-5 py-5">
                <ProofPanel run={run} managers={managers} />
              </aside>
            </div>
          )}
        </main>


      </div>
    </TooltipProvider>
  )
}
