import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { StepPlan } from '../types'

const PANE = 'step-pane'
const TOOL = 'set_steps'
const TOOL_LISTED = `mcp__step-pane__${TOOL}`
const MAX_STEPS = 30

const plan = atom(
  { plugin: 'step-pane', key: 'plan' } as const,
  { steps: [], current: -1 },
  { shape: 'plan-1' },
)

const GUIDANCE = [
  `複数の手順がある作業では、着手前に ${TOOL_LISTED} で全体のステップを登録し、ステップを進めるたびに current を更新して呼び直すこと。`,
  '今のステップはプロンプトの上に表示されるので、チャットでは全体の手順を繰り返さず、今のステップのやり取りに絞ること。',
  'ステップは3〜8個程度の粗さにし、1つの返答で終わる単発の質問では使わないこと。',
].join('\n')

/**
 * 入力がステップ一覧として使えるか確かめ、使えなければ理由を返す。
 * @param steps モデルが渡した steps
 * @param current モデルが渡した current
 * @returns 正しい場合は StepPlan、誤りがある場合は理由の文字列
 */
const parsePlan = (steps: unknown, current: unknown): StepPlan | string => {
  if (!Array.isArray(steps) || steps.length === 0 || steps.length > MAX_STEPS) {
    return `steps は1〜${MAX_STEPS}個の文字列の配列にしてください。`
  }
  const texts = steps.filter((step): step is string => typeof step === 'string' && step.trim() !== '')
  if (texts.length !== steps.length) {
    return 'steps には空でない文字列だけを入れてください。'
  }
  if (typeof current !== 'number' || !Number.isInteger(current) || current < 0 || current > texts.length) {
    return `current は 0〜${texts.length} の整数にしてください（${texts.length} は全ステップ完了）。`
  }

  return { steps: texts.map(step => step.trim()), current }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.tool.register({
      name: TOOL,
      title: 'ステップ更新',
      description:
        '作業全体のステップ一覧を登録し、今取り組んでいるステップをプロンプトの上に表示する（全体は /steps のパネルで見られる）。' +
        'ステップを進めるたびに一覧ごと送り直す。current は今のステップの0始まりの番号で、steps の個数を渡すと全ステップ完了になる。',
      inputSchema: {
        type: 'object',
        properties: {
          steps: { type: 'array', items: { type: 'string' }, description: '全体のステップ（短い名詞句）' },
          current: { type: 'integer', minimum: 0, description: '今のステップの番号（0始まり）。完了時は steps の個数' },
        },
        required: ['steps', 'current'],
      },
      isDeferred: false,
      isConcurrencySafe: true,
    })
    await $.command.register({ name: 'steps', description: 'ステップのパネルを開く・閉じる' })
    void $.ui.close({ id: PANE })

    return next(e)
  })

  on('command.run', { command: 'steps' }, async $ => {
    const isOpen = (await $.ui.panes()).some(pane => pane.id === PANE)
    if (isOpen) {
      await $.ui.close({ id: PANE })

      return { text: 'ステップのパネルを閉じました。' }
    }
    await $.ui.open({ id: PANE, title: 'Steps' })

    return { text: 'ステップのパネルを開きました。' }
  })

  on('tool.run', { tool: TOOL_LISTED }, async ($, e) => {
    const parsed = parsePlan(e.steps, e.current)
    if (typeof parsed === 'string') {
      return { deny: parsed }
    }
    await update($, plan, () => parsed, { lasts: 'transcript' })

    const isDone = parsed.current >= parsed.steps.length

    return {
      result: isDone ? '全ステップ完了として表示しました。' : `ステップ ${parsed.current + 1}/${parsed.steps.length} を表示しました。`,
    }
  })

  on('prompt.compose', async ($, e, next) => {
    const composed = await next(e)
    if (!e.tools.includes(TOOL_LISTED)) {
      return composed
    }

    return {
      sections: [...composed.sections, { id: 'step-pane:guidance', text: GUIDANCE, scope: 'session' }],
    }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const { steps, current } = await read($, plan)
    if (e.props.hasSurvey || steps.length === 0 || current >= steps.length) {
      return next(e)
    }
    const { Text } = $.ui.resolve(e)

    return (
      <Text>
        <Text bold color="claude">▶ {current + 1}/{steps.length}</Text> {steps[current]}
        <Text dimColor>（/steps で全体）</Text>
      </Text>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const { steps, current } = await read($, plan)

    if (steps.length === 0) {
      return (
        <Box flexDirection="column">
          <Text dimColor>ステップはまだありません。</Text>
        </Box>
      )
    }

    const isAllDone = current >= steps.length

    return (
      <Box flexDirection="column" gap={0}>
        <Text dimColor>{isAllDone ? `完了 ${steps.length}/${steps.length}` : `進行中 ${current + 1}/${steps.length}`}</Text>
        {steps.map((step, index) =>
          index < current ? (
            <Text dimColor>✓ {step}</Text>
          ) : index === current ? (
            <Text bold color="claude">▶ {step}</Text>
          ) : (
            <Text>・{step}</Text>
          ),
        )}
      </Box>
    )
  })
}
