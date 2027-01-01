import { shuffle, sample, type Rng } from './rng'
import type { PoolItem, SessionItem } from './types'
import type { Question } from '../content/schema'
import { copy } from '../copy/en'

export function materialise(poolItem: PoolItem, rng: Rng): SessionItem {
  const item = poolItem.item
  const base = {
    globalId: poolItem.globalId,
    category: poolItem.category,
    concepts: [...poolItem.concepts],
    explain: poolItem.explain,
    status: poolItem.status,
    chapterId: poolItem.chapterId,
  }
  if (!('type' in item)) {
    return { ...base, type: 'flashcard', front: item.front, back: item.back, image: item.image }
  }
  if (item.type === 'trueFalse') {
    return { ...base, type: 'trueFalse', prompt: item.prompt, answer: item.answer, options: [copy.trueValue, copy.falseValue], answerIndex: item.answer ? 0 : 1 }
  }
  if (item.type === 'mcq') {
    const mcq = item as Extract<Question, { type: 'mcq' }>
    let options: string[] = [...mcq.options]
    const mcqAnswer = mcq.answer as string
    if ('candidateDistractors' in mcq) {
      const candidateDistractors =
        mcq.candidateDistractors as readonly string[]
      const distractors = sample(rng, candidateDistractors, 2)
      options = [mcqAnswer, ...distractors]
    }
    options = shuffle(rng, options)
    return { ...base, type: 'mcq', prompt: mcq.prompt, options, answerIndex: options.indexOf(mcqAnswer) }
  }
  if (item.type === 'picturePick') {
    const options = shuffle(rng, item.options)
    return { ...base, type: 'picturePick', prompt: item.prompt, options, answerIndex: options.findIndex((option) => option.label === item.answer) }
  }
  if (item.type === 'fillGap') {
    const options = shuffle(rng, item.options)
    return { ...base, type: 'fillGap', sentence: item.sentence, options, answerIndex: options.indexOf(item.answer) }
  }
  if (item.type === 'matchPairs') {
    const selected = sample(rng, item.pairs, 4)
    const left = shuffle(rng, selected.map((pair) => pair.left))
    let right = shuffle(rng, selected.map((pair) => pair.right))
    if (selected.length >= 2) {
      for (let retry = 0; retry < 10 && right.every((value, index) => value === left[index]); retry += 1)
        right = shuffle(rng, right)
      if (right.every((value, index) => value === left[index]))
        right = [...right.slice(1), right[0]].filter((value): value is string => value !== undefined)
    }
    const pairs: [string, string][] = selected.map((pair) => [pair.left, pair.right])
    return { ...base, type: 'matchPairs', prompt: item.prompt, left, right, pairs }
  }
  if (item.type === 'sortBaskets') {
    const byBasket = new Map<string, typeof item.items>()
    for (const basket of item.baskets) byBasket.set(basket.id, item.items.filter((entry) => entry.basket === basket.id))
    const firstIds = item.baskets.map((basket) => {
      const entries = byBasket.get(basket.id) ?? []
      return entries[0]
    }).filter((entry): entry is (typeof item.items)[number] => entry !== undefined)
    const remaining = item.items.filter((entry) => !firstIds.includes(entry))
    const needed = Math.max(0, 4 - firstIds.length)
    const chosen = shuffle(rng, [...firstIds, ...sample(rng, remaining, needed)])
    return { ...base, type: 'sortBaskets', prompt: item.prompt, baskets: [...item.baskets], items: chosen.map((entry) => ({ text: entry.text, basket: entry.basket })).slice(0, 4) }
  }
  if (item.type === 'whoSaid') {
    const speakers = shuffle(rng, item.speakers)
    const answerIndex = speakers.findIndex((speaker) => speaker.name === item.answer)
    const listenerIndex = item.listener === undefined
      ? undefined
      : speakers.findIndex((speaker) => speaker.name === item.listener)
    return { ...base, type: 'whoSaid', quote: item.quote, speakers, answerIndex, listenerIndex }
  }
  const options = shuffle(rng, item.options)
  return { ...base, type: 'changeWord', sentence: item.sentence, target: item.target, instruction: item.instruction, options, answerIndex: options.indexOf(item.answer) }
}
