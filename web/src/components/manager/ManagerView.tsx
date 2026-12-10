// PLACEHOLDER. Owner: Manager UI and story role. Replace the body; keep the name and the props.
// What one manager sees when "View as" is set to it (PLAN.md, "Manager UI and story", task 1).
import { Placeholder } from '@/components/shell/Shell'
import type { Manager, Run } from '@/lib/run'

export interface ManagerViewProps {
  /** The manager being viewed. `manager.positions` holds its own ten positions. */
  manager: Manager
  /** The current run. `run.managers` has this manager's ciphertext size and fingerprint once encrypted. */
  run: Run
  managers: Manager[]
}

export function ManagerView({ manager }: ManagerViewProps) {
  return (
    <div className="mx-auto max-w-[920px] px-8 py-8">
      <Placeholder title={`${manager.name}: manager view`} owner="Manager UI and story">
        Its own ten positions, marked private. The state of its encrypted file with size and fingerprint. What leaves
        this machine, and what the pension learns.
      </Placeholder>
    </div>
  )
}
