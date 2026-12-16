export type StepPlan = { steps: string[]; current: number }

declare module 'claude-code' {
  interface PluginState {
    'step-pane': { plan: Shaped<StepPlan> }
  }
}
