// PLACEHOLDER. Owner: Manager UI and story role. Replace the body; keep the name and the props.
// The "Story" screen (PLAN.md, "Manager UI and story", task 3): the three-point timeline and the
// "Why each side wants this" table. It fills the main workspace when the top bar is set to Story.
import { Placeholder } from '@/components/shell/Shell'
import type { Manager, Run } from '@/lib/run'

export interface StoryPanelProps {
  run: Run
  managers: Manager[]
}

export function StoryPanel(_props: StoryPanelProps) {
  return (
    <div className="mx-auto max-w-[920px] px-8 py-8">
      <Placeholder title="Story" owner="Manager UI and story">
        A three-point timeline (September 30 positions, November 5 selloff, November 16 filings public) and the "Why
        each side wants this" table.
      </Placeholder>
    </div>
  )
}
