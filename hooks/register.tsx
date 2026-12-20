import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import type { Pet } from '../types'
import { SPRITES } from './sprites'
import type { Sprite } from './sprites'

// What the crab shows now. Change the tag when Pet's fields change: it
// declines what an earlier version stored, which outlives a reload.
const pet = atom(
  { plugin: 'crab-runway', key: 'pet' } as const,
  { action: 'wave', status: '你好呀', mode: 'auto' } as Pet,
  { shape: 'pet-1' },
)

// ---------- choosing what it does ----------

// Words in the person's message that give the crab a mood for a moment.
const MOODS: [RegExp, string, string][] = [
  [/想你|miss you/i, 'miss', '想你啦'],
  [/爱你|喜欢你|love you/i, 'love', '我也是'],
  [/抱抱|hug/i, 'hug', '抱抱'],
  [/谢谢|感谢|thank/i, 'shy', '嘿嘿不客气'],
  [/难过|伤心|不开心|好累|sad/i, 'comfort', '抱抱你'],
  [/哈哈|笑死|lol|haha/i, 'laugh', '哈哈哈'],
  [/生气|气死/, 'angry-run', '替你生气'],
  [/下雨|rain/i, 'rain', '听雨'],
  [/海边|放假|度假|beach|vacation/i, 'beach', '晒太阳'],
  [/下雪|snow/i, 'snowball', '滚雪球'],
  [/你好|嗨|hello|\bhi\b/i, 'wave', '你好呀'],
  [/厉害|真棒|好棒|good job|awesome/i, 'proud', '嘿嘿'],
]

// What it does while Claude uses each tool.
function forTool(tool: string): [string, string] {
  if (/^(Read|Grep|Glob|LS|NotebookRead)$/.test(tool)) return ['read', '在翻文件']
  if (/^(WebFetch|WebSearch)$/.test(tool)) return ['read', '在上网查']
  if (/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(tool)) return ['type', '在写东西']
  if (tool === 'Bash') return ['scooter', '跑命令中']
  if (tool === 'Agent' || tool === 'Task') return ['paperplane', '派小帮手']
  if (tool === 'AskUserQuestion') return ['puzzled', '想问问你']
  if (/^(TodoWrite|Task(Create|Update|List|Get))$/.test(tool)) return ['cart', '列清单']
  if (tool === 'ToolSearch') return ['butterfly', '找工具中']
  if (tool.startsWith('mcp__')) return ['cart', '去拿东西']
  return ['hop', '忙碌中']
}

const IDLE_AFTER_MS = 45_000
const MOOD_HOLD_MS = 4_000

// Plain module values: a reload starts them over, which is harmless here.
let idle: Timer | undefined
let holdUntil = 0

async function show($: EngineInterface, action: string, status: string) {
  await update($, pet, (now): Pet =>
    now.mode === 'manual' ? now : { action, status: clip(status), mode: 'auto' },
  )
}

// Changes made while Claude works wait out a mood the person's words set.
async function busy($: EngineInterface, action: string, status: string) {
  if ((await $.clock.now()) < holdUntil) return
  await show($, action, status)
}

function clip(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  const parts =
    typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(flat), p => p.segment)
      : Array.from(flat)
  return parts.length > 10 ? parts.slice(0, 9).join('') + '…' : flat
}

function findAction(word: string): string | undefined {
  if (SPRITES[word]) return word
  return Object.keys(SPRITES).find(id => SPRITES[id]?.label === word)
}

function isPet(value: unknown): value is Pet {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return typeof v.action === 'string' && typeof v.status === 'string' && SPRITES[v.action] !== undefined
}

// ---------- drawing ----------

const WIDTH = 300
// One height for every crab and scene, so the band stays small and does not
// jump as the crab changes. Drawings taller than FIT are drawn a little smaller.
const CRAB_HEIGHT = 62
const FIT = 60
const WORDS_ROOM = 12

function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

// A rough width of the words: wide for Chinese, narrow for letters.
function wordsWidth(text: string): number {
  let w = 0
  for (const ch of text) w += /[\u0000-\u00ff]/.test(ch) ? 6.5 : 11
  return Math.ceil(w)
}

function drawing(s: Sprite, x: number, y: number, w: number, h: number): string {
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${s.viewBox}" shape-rendering="crispEdges">${s.body}</svg>`
}

const BASE_STYLE =
  ".crw-t{font:400 11px system-ui,-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;fill:#553f62;stroke:#fff;stroke-width:3px;stroke-linejoin:round;paint-order:stroke}" +
  '@media (prefers-reduced-motion:reduce){*{animation:none!important}}'

function stage(s: Sprite, status: string): string {
  const words = esc(status)

  if (s.scene) {
    const sceneHeight = CRAB_HEIGHT - WORDS_ROOM
    const sceneWidth = sceneHeight * 6
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${sceneWidth}" height="${CRAB_HEIGHT}" viewBox="0 0 ${sceneWidth} ${CRAB_HEIGHT}">` +
      `<style>${BASE_STYLE}</style>` +
      (words ? `<text class="crw-t" x="${sceneWidth / 2}" y="10" text-anchor="middle">${words}</text>` : '') +
      drawing(s, 0, WORDS_ROOM, sceneWidth, sceneHeight) +
      '</svg>'
    )
  }

  const scale = s.h > FIT ? FIT / s.h : 1
  const w = Math.round(s.w * scale)
  const h = Math.round(s.h * scale)
  const bottom = CRAB_HEIGHT - 1
  const gap = 4
  const label = words ? wordsWidth(status) : 0
  const groupWidth = w + (label ? gap + label : 0)
  const margin = 6
  const travel = WIDTH - groupWidth - margin * 2

  // Walking ones cross the runway, rest a moment at the end, and start over,
  // at the pace the original package gives each.
  let motion = ''
  if (s.speed > 0 && travel > 0) {
    const crossMs = Math.round(270_000 / s.speed)
    const totalMs = crossMs + 1400
    const stop = ((crossMs / totalMs) * 100).toFixed(2)
    motion =
      `.crw-lap{animation:crw-lap ${totalMs}ms linear infinite}` +
      `@keyframes crw-lap{0%{transform:translateX(0)}${stop}%{transform:translateX(${travel}px)}100%{transform:translateX(${travel}px)}}`
  }

  // The words go beside the crab, level with its body, and walk with it.
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${CRAB_HEIGHT}" viewBox="0 0 ${WIDTH} ${CRAB_HEIGHT}">` +
    `<style>${BASE_STYLE}${motion}</style>` +
    `<g transform="translate(${margin} 0)"><g class="crw-lap">` +
    drawing(s, 0, bottom - h, w, h) +
    (words ? `<text class="crw-t" x="${w + gap}" y="${bottom - 18}">${words}</text>` : '') +
    '</g></g></svg>'
  )
}

// ---------- the /crab command's words ----------

function actionList(): string {
  const rows = Object.entries(SPRITES).map(([id, s]) => `${id}（${s.label}）`)
  return [
    '小螃蟹的动作：',
    rows.join('、'),
    '',
    '用法：/crab 动作 短句，例如 /crab love 想你啦 或 /crab 想你 想你啦',
    '/crab auto：让它跟着 Claude 的工作自己换动作',
  ].join('\n')
}

// ---------- hooks ----------

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'crab',
      description: '让小螃蟹换个动作，或者用 /crab auto 让它自己动',
      argumentHint: '[动作] [短句] | auto',
    })

    const saved = await $.store.get('manual')
    if (isPet(saved)) {
      await update($, pet, (): Pet => ({ ...saved, mode: 'manual' }))
    } else {
      await update($, pet, (): Pet => ({ action: 'wave', status: '你好呀', mode: 'auto' }))
    }

    return next(e)
  })

  on('command.run', { command: 'crab' }, async ($, e) => {
    const [first = '', ...rest] = e.args.trim().split(/\s+/)

    if (first === '' || first === 'list' || first === '列表') {
      return { text: actionList() }
    }

    if (first === 'auto' || first === '自动') {
      await $.store.delete('manual')
      await update($, pet, (): Pet => ({ action: 'wave', status: '我自己来啦', mode: 'auto' }))
      return { text: '好的，小螃蟹会跟着 Claude 的工作自己换动作。' }
    }

    const id = findAction(first)
    if (id === undefined) {
      return { text: `没有叫「${first}」的动作。输入 /crab 看全部动作。` }
    }

    const value: Pet = { action: id, status: clip(rest.join(' ')), mode: 'manual' }
    await update($, pet, () => value)
    await $.store.set('manual', value)
    const label = SPRITES[id]?.label ?? id
    return {
      text: `小螃蟹现在：${label}${value.status ? `「${value.status}」` : ''}。它会一直保持这样，输入 /crab auto 让它恢复自动。`,
    }
  })

  on('prompt.submit', async ($, e, next) => {
    if (e.command !== undefined || e.isMeta === true) return next(e)

    idle?.cancel()
    const mood = MOODS.find(([words]) => words.test(e.text))
    if (mood) {
      holdUntil = (await $.clock.now()) + MOOD_HOLD_MS
      await show($, mood[1], mood[2])
    } else {
      holdUntil = 0
      await show($, 'excited', '收到！')
    }

    return next(e)
  }).catch(($, e, next) => next(e))

  on('tool.call', async ($, e, next) => {
    const [action, status] = forTool(e.tool)
    await busy($, action, status)

    const ran = await next(e)
    if (ran.deny !== undefined) {
      await busy($, 'guilty', '好吧不做')
    } else if (ran.isError === true) {
      await busy($, 'startled', '哎呀出错')
    }

    return ran
  }).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)

    idle?.cancel()
    holdUntil = 0
    if (e.reason === 'answer') {
      await show($, 'proud', '做完啦')
      idle = $.clock.after(IDLE_AFTER_MS, () => {
        void show($, 'tea', '歇会儿')
      })
    } else if (e.reason === 'aborted') {
      await show($, 'guilty', '停下啦')
    } else if (e.reason === 'refusal') {
      await show($, 'wronged', '这个不行')
    } else {
      await show($, 'startled', '出错了')
    }

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)

    const now = await read($, pet)
    const sprite = SPRITES[now.action] ?? SPRITES.wave
    if (sprite === undefined) return next(e)
    const alt = `小螃蟹在${sprite.label}${now.status ? `：${now.status}` : ''}`

    if (e.surface === 'terminal') {
      const { Text } = $.ui.resolve(e)
      return <Text dimColor>🦀 {alt}</Text>
    }

    const { Box, Svg } = $.ui.resolve(e)
    return (
      <Box>
        <Svg source={stage(sprite, now.status)} alt={alt} isInteractive />
      </Box>
    )
  }).catch(($, e) => {
    // Where the drawing is refused, a line of text still shows the crab is there.
    const { Text } = $.ui.resolve(e)
    return <Text dimColor>🦀 小螃蟹</Text>
  })
}
