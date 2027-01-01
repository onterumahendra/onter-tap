import type { SessionItem } from '../../engine/types'
import { QuestionRenderer } from '../../components/questions/QuestionRenderer'
import { copy } from '../../copy/en'

const base = {
  category: 'chooseAnswer' as const,
  concepts: [],
  chapterId: 'computers/gallery',
  status: 'approved' as const,
}

const items: SessionItem[] = [
  { ...base, globalId: 'tf', type: 'trueFalse', prompt: 'This is a very long allowed true or false question.', answer: true, options: [copy.trueValue, copy.falseValue], answerIndex: 0 },
  { ...base, globalId: 'mcq', type: 'mcq', prompt: 'Which answer is correct?', options: ['A very long option', 'Another option', 'Third option'], answerIndex: 0 },
  { ...base, globalId: 'pic', type: 'picturePick', prompt: 'Pick the picture.', options: [{ label: 'A very long label', image: '💻' }, { label: 'Second label', image: '🐒' }], answerIndex: 0 },
  { ...base, globalId: 'gap', type: 'fillGap', sentence: 'The computer has a very long ___ in this sentence.', options: ['answer', 'other', 'last'], answerIndex: 0 },
  { ...base, globalId: 'match', type: 'matchPairs', prompt: 'Match every pair.', left: ['one', 'two', 'three'], right: ['1', '2', '3'], pairs: [['one', '1'], ['two', '2'], ['three', '3']] },
  { ...base, globalId: 'sort', type: 'sortBaskets', prompt: 'Sort every item.', baskets: [{ id: 'a', label: 'A very long label', emoji: 'A' }, { id: 'b', label: 'Second basket', emoji: 'B' }], items: [{ text: 'A very long sort item', basket: 'a' }, { text: 'Second item', basket: 'b' }] },
  { ...base, globalId: 'who', type: 'whoSaid', quote: 'This is a very long quote for the speaker question.', speakers: [{ name: 'A very long name', image: '🐒' }, { name: 'Second speaker', image: '💻' }], answerIndex: 0 },
  { ...base, globalId: 'change', type: 'changeWord', sentence: 'The target word is big.', target: 'big', instruction: 'Change to the opposite', options: ['small', 'tall', 'other'], answerIndex: 0 },
]

export function DevGallery() {
  return (
    <div className="fixed inset-0 overflow-y-auto bg-surface-50 p-4">
      <h1 className="mb-4 text-3xl font-bold">{copy.questionGallery}</h1>
      <div className="grid gap-6 md:grid-cols-2">
        {items.map((item) => (
          <section key={item.globalId} className="rounded-3xl border border-neutral-300 bg-white p-4">
            <p className="mb-2 text-sm font-bold">{item.type}</p>
            <QuestionRenderer item={item} locked={false} onFeedback={() => undefined} />
          </section>
        ))}
      </div>
    </div>
  )
}
