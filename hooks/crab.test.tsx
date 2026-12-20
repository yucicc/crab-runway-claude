import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

const BAND = {
  plugin: 'crab-runway',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 20,
    bodyColumns: 60,
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

const DRAWN = ['desktop', 'mobile', 'vscode'] as const

// What the engine adds to a command the person typed at the prompt.
const TYPED = { origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } } as const

async function crab($: Engine, args: string): Promise<string> {
  return (await $.command.run({ command: 'crab', args, ...TYPED })).text ?? ''
}

async function svgOn($: Engine, surface: (typeof DRAWN)[number]) {
  const ui = await $.ui.mount({ ...BAND, surface })
  const svg = await ui.find({ type: 'Svg' })
  await ui.unmount()
  return svg
}

test('the crab says hello, then follows the work, on every surface', async ($, on) => {
  mock.store(on)
  const clock = mock.clock(on, { now: 1_000_000 })
  void clock
  on('command.register', () => ({ value: { command: 'crab' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('turn.complete', () => ({ text: '' }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of DRAWN) {
    const svg = await svgOn($, surface)
    expect(svg?.props.alt).toBe('小螃蟹在打招呼：你好呀')
    const source = String(svg?.props.source)
    expect(source.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true)
    expect(source.length < 131072).toBe(true)
  }

  const term = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await term.find({ type: 'Text' }))?.text).toBe('🦀 小螃蟹在打招呼：你好呀')
  await term.unmount()

  await $.tool.call({ tool: 'Edit', file_path: '/a.txt', old_string: 'a', new_string: 'b' })
  expect((await svgOn($, 'mobile'))?.props.alt).toBe('小螃蟹在打字：在写东西')

  await $.turn.complete({ answer: 'ok', durationMs: 10, isAborted: false, turnId: 't1', reason: 'answer' })
  expect((await svgOn($, 'desktop'))?.props.alt).toBe('小螃蟹在得意：做完啦')

  await clock.advance(46_000)
  expect((await svgOn($, 'desktop'))?.props.alt).toBe('小螃蟹在喝茶：歇会儿')

  // A thank-you makes it shy for a moment, even while Claude starts working.
  await $.prompt.submit({ text: '谢谢你', wait: false, origin: { kind: 'composer' } })
  await $.tool.call({ tool: 'Read', file_path: '/a.txt' })
  expect((await svgOn($, 'mobile'))?.props.alt).toBe('小螃蟹在害羞：嘿嘿不客气')
  await clock.advance(5_000)
  await $.tool.call({ tool: 'Read', file_path: '/a.txt' })
  expect((await svgOn($, 'mobile'))?.props.alt).toBe('小螃蟹在看书：在翻文件')
})

test('/crab keeps one action until /crab auto', async ($, on) => {
  mock.store(on)
  const clock = mock.clock(on, { now: 1_000_000 })
  void clock
  on('command.register', () => ({ value: { command: 'crab' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  expect(await crab($, '想你 想你啦')).toContain('想你')
  expect((await svgOn($, 'mobile'))?.props.alt).toBe('小螃蟹在想你：想你啦')

  await $.tool.call({ tool: 'Bash', command: 'ls' })
  expect((await svgOn($, 'mobile'))?.props.alt).toBe('小螃蟹在想你：想你啦')

  expect(await crab($, 'flying')).toContain('没有叫「flying」的动作')

  await crab($, 'auto')
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  expect((await svgOn($, 'mobile'))?.props.alt).toBe('小螃蟹在骑小电驴：跑命令中')
})

test('every action draws within the limits, the scenes too', async ($, on) => {
  mock.store(on)
  const clock = mock.clock(on, { now: 1_000_000 })
  void clock
  on('command.register', () => ({ value: { command: 'crab' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const list = await crab($, '')
  const ids = [...list.matchAll(/([a-z-]+)（/g)].map(m => m[1] ?? '')
  expect(ids.length).toBe(32)

  for (const id of ids) {
    await crab($, `${id} 测试<&>`)
    const svg = await svgOn($, 'mobile')
    const source = String(svg?.props.source)
    expect(source.length < 131072).toBe(true)
    expect(source).toContain('测试&lt;&amp;&gt;')
    expect(/<image|href=|<script|on[a-z]+=/i.test(source)).toBe(false)
  }
})
