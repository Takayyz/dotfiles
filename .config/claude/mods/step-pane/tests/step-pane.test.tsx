import { expect, test } from 'claude-code/testing'

const TOOL = 'mcp__step-pane__set_steps'

const PANE = {
  plugin: 'step-pane',
  component: 'Pane',
  requestId: 'step-pane',
  props: {
    title: 'Steps',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

test('登録したステップは完了・進行中・未着手で印を変えて並ぶ', async ($, on) => {
  on('ui.open', () => ({ value: { isPlaced: true } }))

  await $.tool.call({ tool: TOOL, steps: ['調査', '実装', '確認'], current: 1 })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /進行中/ }))?.text).toBe('進行中 2/3')
    expect((await ui.find({ type: 'Text', text: /調査/ }))?.text).toBe('✓ 調査')
    expect((await ui.find({ type: 'Text', text: /実装/ }))?.text).toBe('▶ 実装')
    expect((await ui.find({ type: 'Text', text: /確認/ }))?.text).toBe('・確認')
    await ui.unmount()
  }
})

const BAND = {
  plugin: 'step-pane',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 4,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 4 },
    view: {},
  },
} as const

test('プロンプトの上には今のステップが番号付きで1行出る', async ($, on) => {
  await $.tool.call({ tool: TOOL, steps: ['調査', '実装', '確認'], current: 1 })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /実装/ }))?.text).toMatch(/▶ 2\/3 実装/)
    await ui.unmount()
  }
})

test('全ステップ完了後はプロンプトの上に何も出さない', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })
  await $.tool.call({ tool: TOOL, steps: ['調査'], current: 1 })

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine')
  await ui.unmount()
})

test('current にステップ数を渡すと全ステップ完了と表示される', async ($, on) => {
  on('ui.open', () => ({ value: { isPlaced: true } }))

  await $.tool.call({ tool: TOOL, steps: ['調査', '実装'], current: 2 })

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /完了/ }))?.text).toBe('完了 2/2')
  await ui.unmount()
})

test('/steps はパネルが開いていれば閉じ、閉じていれば開く', async ($, on) => {
  const openIds = new Set<string>()
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.open', (_, e) => {
    openIds.add(e.id)

    return { value: { isPlaced: true } }
  })
  on('ui.close', (_, e) => {
    openIds.delete(e.id)

    return { value: undefined }
  })
  on('ui.panes', () => ({
    value: [...openIds].map(id => ({ id, title: 'Steps', isShown: true, isFocused: false, isPlaced: true })),
  }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const typed = {
    command: 'steps',
    args: '',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 120 },
  } as const

  expect((await $.command.run(typed)).text).toBe('ステップのパネルを開きました。')
  expect((await $.command.run(typed)).text).toBe('ステップのパネルを閉じました。')
})

test('範囲外の current は拒否され、パネルは空のまま', async ($, on) => {
  on('ui.open', () => ({ value: { isPlaced: true } }))

  const ran = await $.tool.call({ tool: TOOL, steps: ['調査'], current: 5 })
  expect(ran.isError).toBe(true)
  expect(ran.text).toMatch(/current/)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text' }))?.text).toBe('ステップはまだありません。')
  await ui.unmount()
})
