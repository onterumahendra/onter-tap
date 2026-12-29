import invalidQuestions from './__fixtures__/invalid-questions.json'
import longPromptFixture from './__fixtures__/ec-c08-long-prompt.json'
import { describe, expect, it } from 'vitest'
// import {
 //  emojiToOpenMojiCandidates,
 // emojiToOpenMojiFile,
  // emojiSrc,
//} from '../lib/emoji'
import {
  ChapterSchema,
  CATEGORIES,
  GeneratedMcqQuestionSchema,
  QuestionSchema,
  SubjectSchema,
} from './schema'
import {
  getChapter,
  getChapters,
  getSubjects,
  isPlayable,
  isStatusPlayable,
  validateChapterLocation,
} from './loader'
import { validateContentChapter } from '../../scripts/check-content'
// import { resolveOpenMojiFile } from '../../scripts/openmoji-utils'

const knownSubjects = new Set(['computers', 'english-lit', 'social-studies'])

function chapter(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    schemaVersion: 1,
    id: 'computers/sample',
    subject: 'computers',
    title: 'Sample Chapter',
    emoji: '⭐',
    order: 1,
    status: 'draft',
    source: 'Test source',
    flashcards: [],
    questions: [],
    ...overrides,
  }
}

function issueMessages(value: unknown): string[] {
  const parsed = QuestionSchema.safeParse(value)
  return parsed.success ? [] : parsed.error.issues.map((issue) => issue.message)
}

describe('content schemas', () => {
  it('provides the twelve SPEC categories and validates subjects', () => {
    expect(CATEGORIES).toHaveLength(12)
    expect(
      SubjectSchema.safeParse({
        id: 'computers',
        title: 'Computers',
        emoji: '💻',
        order: 1,
      }).success,
    ).toBe(true)
    expect(
      SubjectSchema.safeParse({
        id: 'other',
        title: 'Other',
        emoji: '⭐',
        order: 1,
      }).success,
    ).toBe(false)
    expect(ChapterSchema.safeParse(chapter({ status: 'review' })).success).toBe(
      false,
    )
  })

  it('accepts all eight discriminated practice question types', () => {
    const validQuestions = [
      {
        id: 'tf',
        type: 'trueFalse',
        category: 'trueFalse',
        prompt: 'A cat is an animal.',
        answer: true,
      },
      {
        id: 'mcq',
        type: 'mcq',
        category: 'chooseAnswer',
        prompt: 'Choose one.',
        options: ['cat', 'dog'],
        answer: 'cat',
      },
      {
        id: 'picture',
        type: 'picturePick',
        category: 'pickPicture',
        prompt: 'Pick a bird.',
        options: [
          { label: 'parrot', image: '🦜' },
          { label: 'pigeon', image: '🕊️' },
        ],
        answer: 'parrot',
      },
      {
        id: 'gap',
        type: 'fillGap',
        category: 'fillBlanks',
        sentence: 'A ___ can fly.',
        options: ['bird', 'fish'],
        answer: 'bird',
      },
      {
        id: 'match',
        type: 'matchPairs',
        category: 'match',
        prompt: 'Match these.',
        pairs: [
          { left: 'cat', right: 'kitten' },
          { left: 'dog', right: 'puppy' },
          { left: 'bird', right: 'chick' },
        ],
      },
      {
        id: 'sort',
        type: 'sortBaskets',
        category: 'sortIt',
        prompt: 'Sort these.',
        baskets: [
          { id: 'old', label: 'Old', emoji: '⌛' },
          { id: 'new', label: 'New', emoji: '📱' },
        ],
        items: [
          { text: 'letter', basket: 'old' },
          { text: 'email', basket: 'new' },
        ],
      },
      {
        id: 'said',
        type: 'whoSaid',
        category: 'whoSaid',
        quote: 'Good morning.',
        speakers: [
          { name: 'Asha', image: '👧' },
          { name: 'Ravi', image: '👦' },
        ],
        answer: 'Asha',
      },
      {
        id: 'change',
        type: 'changeWord',
        category: 'changeWord',
        sentence: 'The day is bright.',
        target: 'bright',
        instruction: 'Change to the opposite',
        options: ['dark', 'light'],
        answer: 'dark',
      },
    ]
    for (const question of validQuestions) {
      expect(QuestionSchema.safeParse(question).success, question.type).toBe(
        true,
      )
    }
  })

  it('rejects duplicate item IDs across flashcards and questions (EC-C01)', () => {
    const parsed = ChapterSchema.safeParse(
      chapter({
        flashcards: [{ id: 'shared-id', front: 'Front', back: 'Back' }],
        questions: [
          {
            id: 'shared-id',
            type: 'trueFalse',
            category: 'trueFalse',
            prompt: 'A cat can meow.',
            answer: true,
          },
        ],
      }),
    )
    expect(parsed.success).toBe(false)
    if (!parsed.success) {
      expect(
        parsed.error.issues.some((issue) => issue.message.includes('EC-C01')),
      ).toBe(true)
    }
  })

  it('checks answer membership and normalised duplicate options (EC-C03)', () => {
    expect(
      issueMessages(invalidQuestions.answerNotInOptions).join(' '),
    ).toContain('EC-C03')
    expect(
      issueMessages(invalidQuestions.duplicateOptions).join(' '),
    ).toContain('EC-C03')
    expect(
      issueMessages(invalidQuestions.pictureAnswerNotInOptions).join(' '),
    ).toContain('EC-C03')
  })

  it('requires exactly one gap marker (EC-C04)', () => {
    expect(
      issueMessages(invalidQuestions.fillGapWithoutGap).join(' '),
    ).toContain('EC-C04')
    const tooMany = {
      ...invalidQuestions.fillGapWithoutGap,
      sentence: 'A ___ and a ___ are here.',
    }
    expect(issueMessages(tooMany).join(' ')).toContain('EC-C04')
    expect(
      issueMessages(invalidQuestions.fillGapWithFourUnderscores).join(' '),
    ).toContain('EC-C04')
  })

  it('requires one whole-word target and a different answer (EC-C05)', () => {
    expect(
      issueMessages(invalidQuestions.changeWordMissingTarget).join(' '),
    ).toContain('EC-C05')
    expect(
      issueMessages(invalidQuestions.changeWordEqualAnswer).join(' '),
    ).toContain('EC-C05')
    const repeated = {
      ...invalidQuestions.changeWordMissingTarget,
      sentence: 'Dark is not dark.',
      target: 'dark',
      answer: 'light',
      options: ['light', 'dark'],
    }
    expect(issueMessages(repeated).join(' ')).toContain('EC-C05')
  })

  it('checks match-pair cardinality and unique sides (EC-C06)', () => {
    expect(
      issueMessages(invalidQuestions.matchDuplicateLeft).join(' '),
    ).toContain('EC-C06')
    expect(
      issueMessages(invalidQuestions.matchDuplicateRight).join(' '),
    ).toContain('EC-C06')
    expect(
      issueMessages(invalidQuestions.matchTooFewPairs).join(' '),
    ).toContain('3')
  })

  it('checks two unique baskets, known destinations, non-empty baskets, and item count (EC-C07)', () => {
    expect(
      issueMessages(invalidQuestions.sortInvalidBaskets).join(' '),
    ).toContain('EC-C07')
    expect(
      issueMessages(invalidQuestions.sortDuplicateBaskets).join(' '),
    ).toContain('EC-C07')
  })

  it('enforces the speaker and listener relationship', () => {
    const messages = issueMessages({
      id: 'speaker-check',
      type: 'whoSaid',
      category: 'whoSaid',
      quote: 'Good morning.',
      speakers: [
        { name: 'Asha', image: '👧' },
        { name: 'Ravi', image: '👦' },
      ],
      answer: 'Unknown',
      listener: 'Unknown',
    })
    expect(messages.join(' ')).toContain('Answer must name one of the speakers')
    expect(messages.join(' ')).toContain('Listener must be a different speaker')
  })

  it('requires strict objects and catches unknown keys (EC-C22)', () => {
    const parsed = ChapterSchema.safeParse(chapter({ surprise: true }))
    expect(parsed.success).toBe(false)
    if (!parsed.success) {
      expect(
        parsed.error.issues.some((issue) => issue.code === 'unrecognized_keys'),
      ).toBe(true)
    }
  })

  it('requires generated MCQs to retain two or more candidate distractors', () => {
    const generated = {
      id: 'generated-item',
      type: 'mcq',
      category: 'meanings',
      prompt: 'What does *stuck* mean?',
      options: ['unable to move', 'not well-behaved', 'to pick'],
      answer: 'unable to move',
      candidateDistractors: ['not well-behaved', 'to pick', 'ready to eat'],
      status: 'draft',
    }
    expect(GeneratedMcqQuestionSchema.safeParse(generated).success).toBe(true)
    expect(
      GeneratedMcqQuestionSchema.safeParse({
        ...generated,
        candidateDistractors: ['to pick'],
      }).success,
    ).toBe(false)
    expect(
      QuestionSchema.safeParse({
        ...generated,
        candidateDistractors: ['to pick', 'ready to eat'],
      }).success,
    ).toBe(false)
  })

  it('checks file identity and configured subject membership (EC-C02, EC-C12)', () => {
    expect(
      validateChapterLocation(
        'computers/other',
        'computers',
        './chapters/computers/sample.json',
        knownSubjects,
      ),
    ).toContain(
      'Chapter id/subject must match path "./chapters/computers/sample.json" (expected id "computers/sample", subject "computers") (EC-C02)',
    )
    expect(
      validateChapterLocation(
        'english-lit/sample',
        'english-lit',
        './chapters/english-lit/sample.json',
        new Set(),
      ),
    ).toContain('Unknown subject "english-lit" (EC-C12)')

    const mismatch = validateContentChapter(
      chapter({ id: 'computers/other' }),
      'computers/sample.json',
      knownSubjects,
      'unused',
    )
    expect(
      mismatch.diagnostics.some((item) => item.message.includes('EC-C02')),
    ).toBe(true)
  })

  it('reports readable limits, caps, emphasis, and clean-string failures (EC-C08–C10, EC-C21)', () => {
    const longPrompt =
      'one two three four five six seven eight nine ten eleven twelve thirteen'
    const result = validateContentChapter(
      chapter({
        questions: [
          {
            id: 'too-long',
            type: 'trueFalse',
            category: 'trueFalse',
            prompt: longPrompt,
            answer: true,
          },
          {
            id: 'caps',
            type: 'trueFalse',
            category: 'trueFalse',
            prompt: 'THIS is loud.',
            answer: true,
          },
          {
            id: 'emphasis',
            type: 'trueFalse',
            category: 'trueFalse',
            prompt: 'A *broken sentence.',
            answer: false,
          },
        ],
        title: '  Cafe\u0301  Lesson ',
      }),
      'computers/sample.json',
      knownSubjects,
      'unused',
    )
    expect(result.diagnostics.map((item) => item.message).join('\n')).toContain(
      'computers/sample#too-long › prompt: 13 words (max 12) (EC-C08)',
    )
    expect(
      result.diagnostics.some((item) => item.message.includes('EC-C09')),
    ).toBe(true)
    expect(
      result.diagnostics.some((item) => item.message.includes('EC-C10')),
    ).toBe(true)
    expect(
      result.diagnostics.some((item) => item.message.includes('EC-C21')),
    ).toBe(true)

    const fixtureResult = validateContentChapter(
      longPromptFixture,
      'computers/long-prompt.json',
      knownSubjects,
      'unused',
    )
    expect(
      fixtureResult.diagnostics.map((item) => item.message).join('\n'),
    ).toContain(
      'computers/long-prompt#m-fg-ripe › prompt: 13 words (max 12) (EC-C08)',
    )
  })

  it('warns when no approved question is playable and counts draft content (EC-C13, EC-C14)', () => {
    const result = validateContentChapter(
      chapter({
        questions: [
          {
            id: 'draft-one',
            type: 'trueFalse',
            category: 'trueFalse',
            prompt: 'A cat can meow.',
            answer: true,
          },
        ],
      }),
      'computers/sample.json',
      knownSubjects,
      'unused',
    )
    expect(
      result.diagnostics.some((item) => item.message.includes('EC-C13')),
    ).toBe(true)
    expect(
      result.diagnostics.some((item) =>
        item.message.includes('1 draft items (EC-C14)'),
      ),
    ).toBe(true)
  })

  it('prints the EC-C06 human-review reminder for authored matches', () => {
    const result = validateContentChapter(
      chapter({
        questions: [
          {
            id: 'match-review',
            type: 'matchPairs',
            category: 'match',
            prompt: 'Match these words.',
            pairs: [
              { left: 'cat', right: 'kitten' },
              { left: 'dog', right: 'puppy' },
              { left: 'bird', right: 'chick' },
            ],
          },
        ],
      }),
      'computers/sample.json',
      knownSubjects,
      'unused',
    )
    expect(
      result.diagnostics.filter((item) => item.message.includes('EC-C06')),
    ).toHaveLength(1)
  })

  it('warns about duplicate normalized question and answer pairs (EC-C18)', () => {
    const result = validateContentChapter(
      chapter({
        status: 'approved',
        questions: [
          {
            id: 'first',
            type: 'trueFalse',
            category: 'trueFalse',
            prompt: 'A cat can meow!',
            answer: true,
          },
          {
            id: 'second',
            type: 'trueFalse',
            category: 'trueFalse',
            prompt: 'a cat can meow',
            answer: true,
          },
        ],
      }),
      'computers/sample.json',
      knownSubjects,
      'unused',
    )
    expect(
      result.diagnostics.some((item) => item.message.includes('EC-C18')),
    ).toBe(true)
  })

  it('warns when over 75% of True/False answers match (EC-C20)', () => {
    const questions = [true, true, true, true, false].map((answer, index) => ({
      id: `tf-${index}`,
      type: 'trueFalse',
      category: 'trueFalse',
      prompt: `Statement ${index + 1} is here.`,
      answer,
    }))
    const result = validateContentChapter(
      chapter({ status: 'approved', questions }),
      'computers/sample.json',
      knownSubjects,
      'unused',
    )
    expect(
      result.diagnostics.some((item) => item.message.includes('EC-C20')),
    ).toBe(true)
  })

  // it('uses exact OpenMoji then FE0F-free fallback filenames (EC-C11)', () => {
  //   expect(emojiToOpenMojiFile('⭐')).toBe('2B50')
  //   expect(emojiToOpenMojiCandidates('☺️')).toEqual(['263A-FE0F', '263A'])
  //   expect(emojiSrc('⭐')).toContain('openmoji/2B50.svg')
  //   const result = resolveOpenMojiFile('☺️', 'svg', (path) =>
  //     path.endsWith('263A.svg'),
  //   )
  //   expect(result).toEqual({
  //     source: joinPath('svg', '263A.svg'),
  //     destinationName: '263A-FE0F.svg',
  //   })
  //   expect(resolveOpenMojiFile('🦄', 'svg', () => false)).toBeUndefined()
  //   expect(
  //     validateContentChapter(
  //       chapter({ emoji: '🦄' }),
  //       'computers/sample.json',
  //       knownSubjects,
  //       'unused',
  //     ).diagnostics.some((item) => item.message.includes('EC-C11')),
  //   ).toBe(true)
  // })

  it('keeps development drafts playable and resolves chapters by subject (EC-C14)', () => {
    const raw = chapter({
      questions: [
        {
          id: 'draft-item',
          type: 'trueFalse',
          category: 'trueFalse',
          prompt: 'A cat can meow.',
          answer: true,
        },
      ],
    })
    const sample = ChapterSchema.parse(raw)
    expect(isPlayable(sample.questions[0] ?? {}, sample)).toBe(true)
    expect(isStatusPlayable('draft', false)).toBe(false)
    expect(isStatusPlayable('approved', false)).toBe(true)
    expect(getChapter('computers/data-and-storage')?.subject).toBe('computers')
    expect(getChapters('computers').length).toBeGreaterThan(0)
    expect(getSubjects().map((subject) => subject.id)).toContain('computers')
  })
})

// function joinPath(directory: string, file: string): string {
//   return `${directory}\\${file}`
// }
