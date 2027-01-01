import type { SessionItem } from '../engine/types'
import { copy } from '../copy/en'

export interface QuestionDetails {
  prompt: string
  answer: string
}

export function questionDetails(item: SessionItem): QuestionDetails {
  switch (item.type) {
    case 'flashcard':
      return { prompt: item.front, answer: item.back }
    case 'trueFalse':
      return { prompt: item.prompt, answer: item.answer ? copy.trueValue : copy.falseValue }
    case 'mcq':
      return {
        prompt: item.prompt,
        answer: item.options[item.answerIndex] ?? '',
      }
    case 'fillGap':
      return {
        prompt: item.sentence,
        answer: item.options[item.answerIndex] ?? '',
      }
    case 'changeWord':
      return {
        prompt: `${item.sentence} ${item.instruction}`,
        answer: item.options[item.answerIndex] ?? '',
      }
    case 'picturePick':
      return {
        prompt: item.prompt,
        answer: item.options[item.answerIndex]?.label ?? '',
      }
    case 'matchPairs':
      return {
        prompt: item.prompt,
        answer: item.pairs.map(([left, right]) => `${left} — ${right}`).join(', '),
      }
    case 'sortBaskets':
      return {
        prompt: item.prompt,
        answer: item.items
          .map((entry) => {
            const basket = item.baskets.find((candidate) => candidate.id === entry.basket)
            return `${entry.text} — ${basket?.label ?? entry.basket}`
          })
          .join(', '),
      }
    case 'whoSaid':
      return {
        prompt: item.quote,
        answer: item.speakers[item.answerIndex]?.name ?? '',
      }
  }
}
