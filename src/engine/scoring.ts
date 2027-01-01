import type { Answer, SessionItem } from './types'
import { copy } from '../copy/en'

export type AttemptStatus = 'active' | 'correct' | 'wrong' | 'reveal'

export interface AttemptState {
  status: AttemptStatus
  wrongCount: number
  wrongOptions: string[]
  answer: string
  options: readonly string[]
  revealed: boolean
}

export type AttemptAction =
  | { type: 'start'; item: SessionItem }
  | { type: 'tap'; option: string }

function answerFor(item: SessionItem): { answer: string; options: readonly string[] } {
  if (item.type === 'trueFalse') return { answer: item.answer ? copy.trueValue : copy.falseValue, options: item.options }
  if (item.type === 'mcq' || item.type === 'fillGap' || item.type === 'changeWord')
    return { answer: item.options[item.answerIndex] ?? '', options: item.options }
  if (item.type === 'picturePick')
    return { answer: item.options[item.answerIndex]?.label ?? '', options: item.options.map((option) => option.label) }
  if (item.type === 'whoSaid')
    return { answer: item.speakers[item.answerIndex]?.name ?? '', options: item.speakers.map((speaker) => speaker.name) }
  return { answer: '', options: [] }
}

export function startAttempt(item: SessionItem): AttemptState {
  const { answer, options } = answerFor(item)
  return {
    status: 'active',
    wrongCount: 0,
    wrongOptions: [],
    answer,
    options,
    revealed: false,
  }
}

export function tapAttempt(state: AttemptState, option: string): AttemptState {
  if (state.status === 'correct') return state
  if (state.status === 'reveal') {
    return option === state.answer
      ? { ...state, status: 'correct' }
      : state
  }
  if (state.wrongOptions.includes(option)) return state
  if (option === state.answer) return { ...state, status: 'correct' }
  const wrongOptions = [...state.wrongOptions, option]
  const wrongCount = state.wrongCount + 1
  const remainingOptions = state.options.filter(
    (candidate) => candidate !== state.answer && !wrongOptions.includes(candidate),
  )
  const revealAt = state.options.length === 2 ? 1 : 2
  if (wrongCount >= revealAt || remainingOptions.length === 0) {
    return { ...state, status: 'reveal', wrongCount, wrongOptions, revealed: true }
  }
  return { ...state, status: 'wrong', wrongCount, wrongOptions }
}

export function attemptReducer(
  state: AttemptState | undefined,
  action: AttemptAction,
): AttemptState | undefined {
  if (action.type === 'start') return startAttempt(action.item)
  if (state === undefined) return undefined
  return tapAttempt(state, action.option)
}

export interface MatchAttemptState {
  status: 'active' | 'correct'
  selectedLeft?: string
  selectedRight?: string
  matched: [string, string][]
  mistakes: number
  wrongPair?: [string, string]
}

export type MatchAction =
  | { type: 'selectLeft'; item: string }
  | { type: 'selectRight'; item: string }

export function startMatchAttempt(_item: Extract<SessionItem, { type: 'matchPairs' }>): MatchAttemptState {
  void _item
  return { status: 'active', matched: [], mistakes: 0 }
}

export function matchAttemptReducer(
  state: MatchAttemptState,
  action: MatchAction,
  item: Extract<SessionItem, { type: 'matchPairs' }>,
): MatchAttemptState {
  if (state.status === 'correct') return state
  if (action.type === 'selectLeft') {
    if (state.matched.some(([left]) => left === action.item)) return state
    if (state.selectedLeft === action.item) {
      return { ...state, selectedLeft: undefined, wrongPair: undefined }
    }
    const next = { ...state, selectedLeft: action.item, wrongPair: undefined }
    if (state.selectedRight !== undefined) {
      return resolveMatch(next, action.item, state.selectedRight, item)
    }
    return next
  }
  if (state.matched.some(([, right]) => right === action.item)) return state
  if (state.selectedRight === action.item) {
    return { ...state, selectedRight: undefined, wrongPair: undefined }
  }
  const next = { ...state, selectedRight: action.item, wrongPair: undefined }
  if (state.selectedLeft !== undefined) {
    return resolveMatch(next, state.selectedLeft, action.item, item)
  }
  return next
}

function resolveMatch(
  state: MatchAttemptState,
  left: string,
  right: string,
  item: Extract<SessionItem, { type: 'matchPairs' }>,
): MatchAttemptState {
  const valid = item.pairs.some(([pairLeft, pairRight]) => pairLeft === left && pairRight === right)
  if (valid) {
    const matched: [string, string][] = [...state.matched, [left, right]]
    return {
      status: matched.length === item.pairs.length ? 'correct' : 'active',
      matched,
      mistakes: state.mistakes,
      selectedLeft: undefined,
      selectedRight: undefined,
    }
  }
  return {
    ...state,
    mistakes: state.mistakes + 1,
    selectedLeft: undefined,
    selectedRight: undefined,
    wrongPair: [left, right],
  }
}

export interface SortAttemptState {
  status: 'active' | 'wrong' | 'reveal' | 'correct'
  index: number
  mistakes: number
  firstTry: boolean
  revealedBasket?: string
}

export type SortAction = { type: 'tap'; basket: string }

export function startSortAttempt(_item: Extract<SessionItem, { type: 'sortBaskets' }>): SortAttemptState {
  void _item
  return { status: 'active', index: 0, mistakes: 0, firstTry: true }
}

export function sortAttemptReducer(
  state: SortAttemptState,
  action: SortAction,
  item: Extract<SessionItem, { type: 'sortBaskets' }>,
): SortAttemptState {
  if (state.status === 'correct') return state
  const current = item.items[state.index]
  if (current === undefined) return { ...state, status: 'correct' }
  if (state.status === 'reveal') {
    if (action.basket !== current.basket) return state
    return advanceSort({ ...state, revealedBasket: undefined }, item)
  }
  if (action.basket === current.basket)
    return advanceSort(state, item)
  return {
    ...state,
    status: 'reveal',
    mistakes: state.mistakes + 1,
    firstTry: false,
    revealedBasket: current.basket,
  }
}

function advanceSort(
  state: SortAttemptState,
  item: Extract<SessionItem, { type: 'sortBaskets' }>,
): SortAttemptState {
  const nextIndex = state.index + 1
  if (nextIndex >= item.items.length)
    return { ...state, status: 'correct', index: nextIndex }
  return { ...state, status: 'active', index: nextIndex }
}

export interface WhoSaidAttemptState {
  step: 'speaker' | 'listener'
  status: 'active' | 'wrong' | 'reveal' | 'correct'
  mistakes: number
  answerIndex: number
  listenerIndex?: number
  wrongSpeakerNames: string[]
  wrongListenerNames: string[]
}

export type WhoSaidAction = { type: 'tap'; name: string }

export function startWhoSaidAttempt(item: Extract<SessionItem, { type: 'whoSaid' }>): WhoSaidAttemptState {
  return {
    step: 'speaker',
    status: 'active',
    mistakes: 0,
    answerIndex: item.answerIndex,
    listenerIndex: item.listenerIndex,
    wrongSpeakerNames: [],
    wrongListenerNames: [],
  }
}

export function whoSaidAttemptReducer(
  state: WhoSaidAttemptState,
  action: WhoSaidAction,
  item: Extract<SessionItem, { type: 'whoSaid' }>,
): WhoSaidAttemptState {
  if (state.status === 'correct') return state
  if (state.step === 'speaker') {
    const answerName = item.speakers[item.answerIndex]?.name
    if (action.name === answerName) {
      return item.listenerIndex === undefined
        ? { ...state, status: 'correct' }
        : { ...state, step: 'listener', status: 'active' }
    }
    const wrongSpeakerNames = [...state.wrongSpeakerNames, action.name]
    if (state.status === 'reveal') return state
    return {
      ...state,
      status: wrongSpeakerNames.length >= 2
        ? 'reveal'
        : 'wrong',
      mistakes: state.mistakes + 1,
      wrongSpeakerNames,
    }
  }
  const answerName = item.speakers[item.listenerIndex ?? -1]?.name
  if (action.name === answerName)
    return { ...state, status: 'correct' }
  const wrongListenerNames = [...state.wrongListenerNames, action.name]
  return {
    ...state,
    status: wrongListenerNames.length >= 2
      ? 'reveal'
      : 'wrong',
    mistakes: state.mistakes + 1,
    wrongListenerNames,
  }
}

export function sessionStars(answers: readonly Answer[]): number {
  const scored = answers.filter((answer) => !answer.skipped)
  if (scored.length === 0) return 1
  const percentage = firstTryCount(scored) / scored.length
  if (percentage >= 0.9) return 3
  if (percentage >= 0.6) return 2
  return 1
}

export function firstTryCount(answers: readonly Answer[]): number {
  return answers.filter((answer) => !answer.skipped && answer.firstTry).length
}
