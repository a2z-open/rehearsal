import { useRef, useState } from 'react'

import { ManagerView } from '@/components/manager/ManagerView'
import { PensionView } from '@/components/pension/PensionView'
import { ProofPanel } from '@/components/proof/ProofPanel'
import { RunDetails } from '@/components/shell/RunDetails'
import { Rail, TopBar } from '@/components/shell/Shell'
import type { Screen, ViewAs } from '@/components/shell/Shell'
import { StoryPanel } from '@/components/story/StoryPanel'
import { TooltipProvider } from '@/components/ui/tooltip'
import { UmbraCheck } from '@/components/umbra/UmbraCheck'
import { UmbraFlow } from '@/components/umbra/UmbraFlow'
import { useManagers, useRun } from '@/lib/run'

export default function App() {
  const managers = useManagers()
  const { run, source, online, start } = useRun()
  const [viewAs, setViewAs] = useState<ViewAs>('pension')
  const [screen, setScreen] = useState<Screen>('check')

  const main = useRef<HTMLElement>(null)

  function switchPage(next: Screen) {
    setScreen(next)
    main.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }

  const manager = managers.find((m) => m.id === viewAs)
  const title = screen === 'story' ? 'Investment risk' : manager?.name ?? 'Pension'
  const subtitle = screen === 'story'
    ? 'Altimeter and Tiger Global in 2026'
    : manager ? 'Private holdings' : 'Comparing each hedge fund’s 10 largest holdings'

  return (
    <TooltipProvider>
      <div className="grid min-h-dvh bg-background lg:grid-cols-[272px_minmax(0,1fr)]">
        <Rail managers={managers} viewAs={viewAs} onViewAs={(view) => {
          setViewAs(view)
          setScreen('check')
        }} />

        <main ref={main} tabIndex={-1} className="min-w-0 focus:outline-none">
          <TopBar title={title} subtitle={subtitle} screen={screen} onScreen={switchPage} source={source} online={online} run={run} />
          {screen === 'story' ? (
            <StoryPanel onBack={() => switchPage('check')} />
          ) : manager ? (
            <>
              <ManagerView manager={manager} run={run} managers={managers} />
              <div className="mx-auto max-w-[1040px] px-4 pb-8 sm:px-8">
                <RunDetails>
                  <ProofPanel run={run} managers={managers} counts={false} />
                </RunDetails>
              </div>
            </>
          ) : (
            <>
              <div className="mx-auto max-w-[1180px] px-4 sm:px-8">
                <UmbraCheck run={run} online={online} start={start} managers={managers} />
              </div>
              {/* the decision, the comparison cards and the run details, under the 3D check */}
              <PensionView run={run} managers={managers} start={start} onStory={() => switchPage('story')} />
              <div className="mx-auto max-w-[1180px] px-4 sm:px-8">
                <UmbraFlow />
              </div>
            </>
          )}
        </main>
      </div>
    </TooltipProvider>
  )
}
