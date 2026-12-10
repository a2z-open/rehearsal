import { useState } from 'react'

import { ManagerView } from '@/components/manager/ManagerView'
import { PensionView } from '@/components/pension/PensionView'
import { ProofPanel } from '@/components/proof/ProofPanel'
import { RunDetails } from '@/components/shell/RunDetails'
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
    ? 'This hedge fund’s own holdings'
    : 'Shows how many stocks the hedge funds share'

  return (
    <TooltipProvider>
      <div className="grid min-h-dvh bg-background lg:grid-cols-[184px_minmax(0,1fr)]">
        <Rail managers={managers} viewAs={viewAs} onViewAs={setViewAs} />

        <main className="min-w-0">
          <TopBar title={title} subtitle={subtitle} screen={screen} onScreen={setScreen} source={source} online={online} run={run} />
          {screen === 'story' ? (
            <StoryPanel run={run} managers={managers} />
          ) : manager ? (
            <>
              <ManagerView manager={manager} run={run} managers={managers} />
              <div className="mx-auto max-w-[1040px] px-4 pb-8 sm:px-8">
                <RunDetails>
                  <ProofPanel run={run} managers={managers} />
                </RunDetails>
              </div>
            </>
          ) : (
            <PensionView run={run} managers={managers} start={start} />
          )}
        </main>
      </div>
    </TooltipProvider>
  )
}
