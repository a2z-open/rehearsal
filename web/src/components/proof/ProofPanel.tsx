// PLACEHOLDER. Owner: Manager UI and story role. Replace the body; keep the name and the props.
// The evidence panel (PLAN.md, "Manager UI and story", task 2). It sits in the right-hand inspector,
// about 340 px wide, and scrolls on its own.
import { Placeholder } from '@/components/shell/Shell'
import type { Manager, Run } from '@/lib/run'

export interface ProofPanelProps {
  run: Run
  managers: Manager[]
}

export function ProofPanel(_props: ProofPanelProps) {
  return (
    <Placeholder title="Evidence" owner="Manager UI and story">
      Mode badge, Fog job ID, total wall time, a bar that splits the time across the five steps, bytes up and down, and
      a table of decrypted value, plaintext answer and error for each pair.
    </Placeholder>
  )
}
