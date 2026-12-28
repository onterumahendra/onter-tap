import { z } from 'zod'
import { normalise } from './rules'

export const SUBJECT_IDS = [
  'computers',
  'english-lit',
  'social-studies',
] as const
export const CATEGORIES = [
  'trueFalse',
  'fillBlanks',
  'chooseAnswer',
  'pickPicture',
  'oneWord',
  'opposites',
  'meanings',
  'match',
  'goodOrBad',
  'sortIt',
  'whoSaid',
  'changeWord',
] as const
export const STATUSES = ['draft', 'approved'] as const

export const StatusSchema = z.enum(STATUSES)
export const SubjectIdSchema = z.enum(SUBJECT_IDS)
export const CategorySchema = z.enum(CATEGORIES)

const kebabCaseId = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u)
const optionalItemFields = {
  status: StatusSchema.optional(),
  concepts: z.array(z.string()).optional(),
  explain: z.string().optional(),
  image: z.string().optional(),
  reviewNote: z.string().optional(),
}

export const SubjectSchema = z
  .object({
    id: SubjectIdSchema,
    title: z.string(),
    emoji: z.string(),
    order: z.number().int().positive(),
  })
  .strict()

const WordBankEntryBaseSchema = z
  .object({
    word: z.string(),
    alsoAccept: z.array(z.string()).optional(),
    notWith: z.array(z.string()).optional(),
    reviewNote: z.string().optional(),
  })
  .strict()

export const OppositeEntrySchema = WordBankEntryBaseSchema.extend({
  opposite: z.string(),
}).strict()

export const MeaningEntrySchema = WordBankEntryBaseSchema.extend({
  meaning: z.string(),
}).strict()

export const WordBankSchema = z
  .object({
    opposites: z.array(OppositeEntrySchema).optional(),
    meanings: z.array(MeaningEntrySchema).optional(),
  })
  .strict()

export const FlashcardSchema = z
  .object({
    id: kebabCaseId,
    front: z.string(),
    back: z.string(),
    image: z.string().optional(),
    status: StatusSchema.optional(),
    reviewNote: z.string().optional(),
  })
  .strict()

const TrueFalseQuestionSchema = z
  .object({
    ...optionalItemFields,
    id: kebabCaseId,
    type: z.literal('trueFalse'),
    category: CategorySchema,
    prompt: z.string(),
    answer: z.boolean(),
  })
  .strict()

const McqQuestionSchema = z
  .object({
    ...optionalItemFields,
    id: kebabCaseId,
    type: z.literal('mcq'),
    category: CategorySchema,
    prompt: z.string(),
    options: z.array(z.string()).min(2).max(4),
    answer: z.string(),
  })
  .strict()

export const GeneratedMcqQuestionSchema = McqQuestionSchema.extend({
  candidateDistractors: z.array(z.string()).min(2),
})
  .strict()
  .superRefine((question, context) => {
    checkOptionSet(question.options, question.answer, context)
    const distractors = question.candidateDistractors.map(normalise)
    if (new Set(distractors).size !== distractors.length) {
      addIssue(
        context,
        ['candidateDistractors'],
        'Candidate distractors must be unique after normalising',
      )
    }
    if (distractors.includes(normalise(question.answer))) {
      addIssue(
        context,
        ['candidateDistractors'],
        'Candidate distractors must not contain the answer',
      )
    }
  })

const PicturePickQuestionSchema = z
  .object({
    ...optionalItemFields,
    id: kebabCaseId,
    type: z.literal('picturePick'),
    category: CategorySchema,
    prompt: z.string(),
    options: z
      .array(z.object({ label: z.string(), image: z.string() }).strict())
      .min(2)
      .max(4),
    answer: z.string(),
  })
  .strict()

const FillGapQuestionSchema = z
  .object({
    ...optionalItemFields,
    id: kebabCaseId,
    type: z.literal('fillGap'),
    category: CategorySchema,
    sentence: z.string(),
    options: z.array(z.string()).min(2).max(4),
    answer: z.string(),
  })
  .strict()

const MatchPairSchema = z
  .object({ left: z.string(), right: z.string() })
  .strict()

const MatchPairsQuestionShape = {
  ...optionalItemFields,
  id: kebabCaseId,
  type: z.literal('matchPairs'),
  category: CategorySchema,
  prompt: z.string(),
}

export const MatchPairsQuestionSchema = z
  .object({
    ...MatchPairsQuestionShape,
    pairs: z.array(MatchPairSchema).min(3).max(8),
  })
  .strict()

export const GeneratedMatchPairsSchema = z
  .object({
    ...MatchPairsQuestionShape,
    pairs: z.array(MatchPairSchema).min(3),
  })
  .strict()

const BasketSchema = z
  .object({ id: kebabCaseId, label: z.string(), emoji: z.string() })
  .strict()
const SortItemSchema = z
  .object({ text: z.string(), basket: z.string() })
  .strict()

const SortBasketsQuestionSchema = z
  .object({
    ...optionalItemFields,
    id: kebabCaseId,
    type: z.literal('sortBaskets'),
    category: CategorySchema,
    prompt: z.string(),
    baskets: z.array(BasketSchema),
    items: z.array(SortItemSchema).max(10),
  })
  .strict()

const WhoSaidQuestionSchema = z
  .object({
    ...optionalItemFields,
    id: kebabCaseId,
    type: z.literal('whoSaid'),
    category: CategorySchema,
    quote: z.string(),
    speakers: z
      .array(z.object({ name: z.string(), image: z.string() }).strict())
      .min(2)
      .max(4),
    answer: z.string(),
    listener: z.string().optional(),
  })
  .strict()

const ChangeWordQuestionSchema = z
  .object({
    ...optionalItemFields,
    id: kebabCaseId,
    type: z.literal('changeWord'),
    category: CategorySchema,
    sentence: z.string(),
    target: z.string(),
    instruction: z.string(),
    options: z.array(z.string()).min(2).max(4),
    answer: z.string(),
  })
  .strict()

function addIssue(
  context: z.RefinementCtx,
  path: (string | number)[],
  message: string,
): void {
  context.addIssue({ code: 'custom', path, message })
}

function checkOptionSet(
  options: string[],
  answer: string,
  context: z.RefinementCtx,
): void {
  const normalizedOptions = options.map(normalise)
  if (new Set(normalizedOptions).size !== normalizedOptions.length) {
    addIssue(
      context,
      ['options'],
      'Options must be unique after normalising (EC-C03)',
    )
  }
  if (!normalizedOptions.includes(normalise(answer))) {
    addIssue(context, ['answer'], 'Answer must be one of the options (EC-C03)')
  }
}

function countWholeWord(sentence: string, target: string): number {
  if (target.length === 0) return 0
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`,
    'giu',
  )
  return [...sentence.matchAll(pattern)].length
}

export const QuestionSchema = z
  .discriminatedUnion('type', [
    TrueFalseQuestionSchema,
    McqQuestionSchema,
    PicturePickQuestionSchema,
    FillGapQuestionSchema,
    MatchPairsQuestionSchema,
    SortBasketsQuestionSchema,
    WhoSaidQuestionSchema,
    ChangeWordQuestionSchema,
  ])
  .superRefine((question, context) => {
    if (
      question.type === 'mcq' ||
      question.type === 'fillGap' ||
      question.type === 'changeWord'
    ) {
      checkOptionSet(question.options, question.answer, context)
    } else if (question.type === 'picturePick') {
      checkOptionSet(
        question.options.map((option) => option.label),
        question.answer,
        context,
      )
    }

    if (
      question.type === 'fillGap' &&
      (question.sentence.match(/(?<!_)___(?!_)/gu)?.length ?? 0) !== 1
    ) {
      addIssue(
        context,
        ['sentence'],
        'Sentence must contain exactly one ___ (EC-C04)',
      )
    }

    if (question.type === 'changeWord') {
      const occurrences = countWholeWord(question.sentence, question.target)
      if (occurrences !== 1) {
        addIssue(
          context,
          ['target'],
          'Target must appear exactly once as a whole word in sentence (EC-C05)',
        )
      }
      if (normalise(question.answer) === normalise(question.target)) {
        addIssue(context, ['answer'], 'Answer must not equal target (EC-C05)')
      }
    }

    if (question.type === 'matchPairs') {
      const left = question.pairs.map((pair) => normalise(pair.left))
      const right = question.pairs.map((pair) => normalise(pair.right))
      if (new Set(left).size !== left.length) {
        addIssue(context, ['pairs'], 'Left sides must be unique (EC-C06)')
      }
      if (new Set(right).size !== right.length) {
        addIssue(context, ['pairs'], 'Right sides must be unique (EC-C06)')
      }
    }

    if (question.type === 'sortBaskets') {
      const basketIds = question.baskets.map((basket) => normalise(basket.id))
      if (question.baskets.length !== 2 || new Set(basketIds).size !== 2) {
        addIssue(
          context,
          ['baskets'],
          'Must have exactly 2 unique baskets (EC-C07)',
        )
      }
      const ids = new Set(question.baskets.map((basket) => basket.id))
      for (const [index, item] of question.items.entries()) {
        if (!ids.has(item.basket)) {
          addIssue(
            context,
            ['items', index, 'basket'],
            'Item points to an unknown basket (EC-C07)',
          )
        }
      }
      for (const basket of question.baskets) {
        if (!question.items.some((item) => item.basket === basket.id)) {
          addIssue(
            context,
            ['baskets'],
            `Basket "${basket.id}" must contain at least one item (EC-C07)`,
          )
        }
      }
      if (question.items.length < 2) {
        addIssue(context, ['items'], 'Must have at least 2 items (EC-C07)')
      }
    }

    if (question.type === 'whoSaid') {
      const speakerNames = question.speakers.map((speaker) =>
        normalise(speaker.name),
      )
      if (!speakerNames.includes(normalise(question.answer))) {
        addIssue(context, ['answer'], 'Answer must name one of the speakers')
      }
      if (
        question.listener !== undefined &&
        (!speakerNames.includes(normalise(question.listener)) ||
          normalise(question.listener) === normalise(question.answer))
      ) {
        addIssue(context, ['listener'], 'Listener must be a different speaker')
      }
    }
  })

export const ChapterSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.string(),
    subject: SubjectIdSchema,
    title: z.string(),
    emoji: z.string(),
    order: z.number().int().positive(),
    status: StatusSchema,
    source: z.string(),
    reviewNote: z.string().optional(),
    wordBank: WordBankSchema.optional(),
    flashcards: z.array(FlashcardSchema),
    questions: z.array(QuestionSchema),
  })
  .strict()
  .superRefine((chapter, context) => {
    const ids = [
      ...chapter.flashcards.map((item) => item.id),
      ...chapter.questions.map((item) => item.id),
    ]
    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: 'custom',
        path: ['questions'],
        message: 'Item IDs must be unique within the chapter (EC-C01)',
      })
    }
  })

export type Subject = z.infer<typeof SubjectSchema>
export type Status = z.infer<typeof StatusSchema>
export type Category = z.infer<typeof CategorySchema>
export type WordBank = z.infer<typeof WordBankSchema>
export type OppositeEntry = z.infer<typeof OppositeEntrySchema>
export type MeaningEntry = z.infer<typeof MeaningEntrySchema>
export type Flashcard = z.infer<typeof FlashcardSchema>
export type Question = z.infer<typeof QuestionSchema>
export type Chapter = z.infer<typeof ChapterSchema>
export type GeneratedMatchPairs = z.infer<typeof GeneratedMatchPairsSchema>
export type GeneratedMcqQuestion = z.infer<typeof GeneratedMcqQuestionSchema>
