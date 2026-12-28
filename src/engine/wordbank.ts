import {
  FlashcardSchema,
  GeneratedMcqQuestionSchema,
  GeneratedMatchPairsSchema,
  QuestionSchema,
  type Chapter,
  type Flashcard,
  type GeneratedMcqQuestion,
  type GeneratedMatchPairs,
  type Question,
} from '../content/schema'
import {
  checkText,
  hasAllCaps,
  hasBalancedEmphasis,
  isCleanString,
  normalise,
  type LimitKey,
} from '../content/rules'

export type GeneratedQuestion =
  | Exclude<Question, { type: 'matchPairs' | 'mcq' }>
  | Extract<Question, { type: 'mcq' }>
  | GeneratedMcqQuestion
  | GeneratedMatchPairs

export interface SkippedGeneratedItem {
  id: string
  reason: string
}

export interface WordBankGeneration {
  questions: GeneratedQuestion[]
  flashcards: Flashcard[]
  skipped: SkippedGeneratedItem[]
}

interface PairEndpoint {
  word: string
  opposite: string
  alsoAccept: string[]
  notWith: string[]
}

interface MeaningEndpoint {
  word: string
  meaning: string
  alsoAccept: string[]
  notWith: string[]
}

function itemId(value: string): string {
  return value
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-|-$/gu, '')
}

function textFields(question: GeneratedQuestion): [string, LimitKey][] {
  const fields: [string, LimitKey][] = []
  if ('prompt' in question) fields.push([question.prompt, 'prompt'])
  if ('sentence' in question) fields.push([question.sentence, 'sentence'])
  if ('explain' in question && question.explain)
    fields.push([question.explain, 'explain'])
  if ('options' in question) {
    if (question.type === 'picturePick') {
      fields.push(
        ...question.options.map(({ label }): [string, LimitKey] => [
          label,
          'pictureLabel',
        ]),
      )
    } else {
      fields.push(
        ...question.options.map((option): [string, LimitKey] => [
          option,
          'optionText',
        ]),
      )
    }
    if ('candidateDistractors' in question) {
      fields.push(
        ...question.candidateDistractors.map((option): [string, LimitKey] => [
          option,
          'optionText',
        ]),
      )
    }
  }
  if (question.type === 'matchPairs') {
    fields.push(
      ...question.pairs.flatMap((pair): [string, LimitKey][] => [
        [pair.left, 'pairSide'],
        [pair.right, 'pairSide'],
      ]),
    )
  }
  return fields
}

function validateGeneratedQuestion(
  question: GeneratedQuestion,
): string | undefined {
  const result =
    question.type === 'matchPairs'
      ? GeneratedMatchPairsSchema.safeParse(question)
      : question.type === 'mcq' && 'candidateDistractors' in question
        ? GeneratedMcqQuestionSchema.safeParse(question)
        : QuestionSchema.safeParse(question)
  if (!result.success) {
    return `${result.error.issues[0]?.message ?? 'Invalid generated question'} (EC-C17)`
  }

  for (const [value, limitKey] of textFields(question)) {
    if (!isCleanString(value)) return 'String is not clean (EC-C21, EC-C17)'
    if (hasAllCaps(value)) return 'Contains an ALL-CAPS word (EC-C09, EC-C17)'
    if (!hasBalancedEmphasis(value))
      return 'Unpaired emphasis marker (EC-C10, EC-C17)'
    const issue = checkText(value, limitKey)[0]
    if (issue) {
      return issue.kind === 'words'
        ? `${issue.actual} words (max ${issue.limit}) (EC-C17)`
        : `${issue.actual} characters (max ${issue.limit}) (EC-C17)`
    }
  }
  return undefined
}

function validateGeneratedFlashcard(card: Flashcard): string | undefined {
  const result = FlashcardSchema.safeParse(card)
  if (!result.success) {
    return `${result.error.issues[0]?.message ?? 'Invalid generated flashcard'} (EC-C17)`
  }
  for (const [value, limitKey] of [
    [card.front, 'flashcardFront'],
    [card.back, 'flashcardBack'],
  ] as const) {
    if (!isCleanString(value)) return 'String is not clean (EC-C21, EC-C17)'
    if (hasAllCaps(value)) return 'Contains an ALL-CAPS word (EC-C09, EC-C17)'
    if (!hasBalancedEmphasis(value))
      return 'Unpaired emphasis marker (EC-C10, EC-C17)'
    const issue = checkText(value, limitKey)[0]
    if (issue) {
      return issue.kind === 'words'
        ? `${issue.actual} words (max ${issue.limit}) (EC-C17)`
        : `${issue.actual} characters (max ${issue.limit}) (EC-C17)`
    }
  }
  return undefined
}

function chooseDistractors(
  candidates: string[],
  target: string,
  excluded: string[],
): string[] {
  const exclusions = new Set([target, ...excluded].map(normalise))
  const unique = new Set<string>()
  return candidates.filter((candidate) => {
    const key = normalise(candidate)
    if (
      key.length === 0 ||
      exclusions.has(key) ||
      unique.has(key) ||
      checkText(candidate, 'optionText').length > 0 ||
      !isCleanString(candidate) ||
      hasAllCaps(candidate) ||
      !hasBalancedEmphasis(candidate)
    ) {
      return false
    }
    unique.add(key)
    return true
  })
}

function addAnswer(
  answers: Map<string, Set<string>>,
  target: string,
  answer: string,
): void {
  const key = normalise(target)
  const values = answers.get(key) ?? new Set<string>()
  values.add(normalise(answer))
  answers.set(key, values)
}

function addQuestion(
  generation: WordBankGeneration,
  question: GeneratedQuestion,
): void {
  if (
    generation.questions.some((item) => item.id === question.id) ||
    generation.flashcards.some((item) => item.id === question.id)
  ) {
    generation.skipped.push({
      id: question.id,
      reason: 'Duplicate generated ID (EC-C01)',
    })
    return
  }
  const reason = validateGeneratedQuestion(question)
  if (reason) {
    generation.skipped.push({ id: question.id, reason })
  } else {
    generation.questions.push(question)
  }
}

function addFlashcard(generation: WordBankGeneration, card: Flashcard): void {
  if (
    generation.questions.some((item) => item.id === card.id) ||
    generation.flashcards.some((item) => item.id === card.id)
  ) {
    generation.skipped.push({
      id: card.id,
      reason: 'Duplicate generated ID (EC-C01)',
    })
    return
  }
  const reason = validateGeneratedFlashcard(card)
  if (reason) {
    generation.skipped.push({ id: card.id, reason })
  } else {
    generation.flashcards.push(card)
  }
}

function generateOpposites(
  chapter: Chapter,
  generation: WordBankGeneration,
): void {
  const source = chapter.wordBank?.opposites ?? []
  if (source.length > 0 && source.length < 3) {
    generation.skipped.push({
      id: 'gen-opp',
      reason: 'Opposites need at least 3 pairs',
    })
    return
  }

  const pairs: PairEndpoint[] = source.map((entry) => ({
    word: entry.word,
    opposite: entry.opposite,
    alsoAccept: entry.alsoAccept ?? [],
    notWith: entry.notWith ?? [],
  }))
  const validAnswers = new Map<string, Set<string>>()
  for (const pair of pairs) {
    addAnswer(validAnswers, pair.word, pair.opposite)
    for (const accepted of pair.alsoAccept)
      addAnswer(validAnswers, pair.word, accepted)
    addAnswer(validAnswers, pair.opposite, pair.word)
  }
  const ambiguousAnswers = new Set(
    [...validAnswers.entries()]
      .filter(([, answers]) => answers.size > 1)
      .map(([target]) => target),
  )

  const endpoints = new Map<
    string,
    { word: string; answer: string; excluded: string[] }
  >()
  for (const pair of pairs) {
    const forwardKey = normalise(pair.word)
    if (!endpoints.has(forwardKey)) {
      endpoints.set(forwardKey, {
        word: pair.word,
        answer: pair.opposite,
        excluded: [...pair.alsoAccept, ...pair.notWith],
      })
    }
    const reverseKey = normalise(pair.opposite)
    if (!endpoints.has(reverseKey)) {
      endpoints.set(reverseKey, {
        word: pair.opposite,
        answer: pair.word,
        excluded: [],
      })
    }
  }

  const candidates = pairs.flatMap((pair) => [pair.word, pair.opposite])
  for (const endpoint of endpoints.values()) {
    const rightAnswers = validAnswers.get(normalise(endpoint.word))
    const blocked = [...endpoint.excluded, ...(rightAnswers ?? [])]
    const distractors = chooseDistractors(
      candidates.filter(
        (candidate) => !ambiguousAnswers.has(normalise(candidate)),
      ),
      endpoint.word,
      blocked,
    )
    if (distractors.length < 2) {
      generation.skipped.push({
        id: `gen-opp-${itemId(endpoint.word)}`,
        reason: 'Fewer than 2 valid distractors (EC-C15)',
      })
      continue
    }
    const answerSet = rightAnswers ?? new Set([normalise(endpoint.answer)])
    const answer = [...answerSet].includes(normalise(endpoint.answer))
      ? endpoint.answer
      : ([...answerSet][0] ?? endpoint.answer)
    addQuestion(generation, {
      id: `gen-opp-${itemId(endpoint.word)}`,
      type: 'mcq',
      category: 'opposites',
      prompt: `What is the opposite of *${endpoint.word}*?`,
      options: [answer, ...distractors.slice(0, 2)],
      candidateDistractors: distractors,
      answer,
      status: chapter.status,
      concepts: [`word:${endpoint.word}`, `word:${answer}`],
      explain: `The opposite of ${endpoint.word} is ${answer}.`,
    })
  }

  const pairSides = pairs.map((pair) => ({
    left: pair.word,
    right: pair.opposite,
  }))
  const uniqueLeft = new Set(pairSides.map((pair) => normalise(pair.left)))
  const uniqueRight = new Set(pairSides.map((pair) => normalise(pair.right)))
  if (pairSides.length === 0) {
    return
  }
  if (
    pairSides.length < 3 ||
    uniqueLeft.size !== pairSides.length ||
    uniqueRight.size !== pairSides.length
  ) {
    generation.skipped.push({
      id: 'gen-opp-match',
      reason: 'Opposite pairs need at least 3 unique left and right sides',
    })
  } else {
    addQuestion(generation, {
      id: 'gen-opp-match',
      type: 'matchPairs',
      category: 'opposites',
      prompt: 'Match the opposites.',
      pairs: pairSides,
      status: chapter.status,
      concepts: pairSides.flatMap((pair) => [
        `word:${pair.left}`,
        `word:${pair.right}`,
      ]),
    })
  }

  for (const pair of pairs) {
    addFlashcard(generation, {
      id: `gen-oppcard-${itemId(pair.word)}`,
      front: `Opposite of *${pair.word}*`,
      back: pair.opposite,
      status: chapter.status,
    })
  }
}

function generateMeanings(
  chapter: Chapter,
  generation: WordBankGeneration,
): void {
  const source = chapter.wordBank?.meanings ?? []
  if (source.length > 0 && source.length < 3) {
    generation.skipped.push({
      id: 'gen-mean',
      reason: 'Meanings need at least 3 entries',
    })
    return
  }

  const entries: MeaningEndpoint[] = source.map((entry) => ({
    word: entry.word,
    meaning: entry.meaning,
    alsoAccept: entry.alsoAccept ?? [],
    notWith: entry.notWith ?? [],
  }))
  const validAnswers = new Map<string, Set<string>>()
  for (const entry of entries) {
    addAnswer(validAnswers, entry.meaning, entry.word)
    for (const accepted of entry.alsoAccept)
      addAnswer(validAnswers, entry.meaning, accepted)
    addAnswer(validAnswers, entry.word, entry.meaning)
  }
  const ambiguousTargets = new Set(
    [...validAnswers.entries()]
      .filter(([, answers]) => answers.size > 1)
      .map(([target]) => target),
  )
  const ambiguousAnswers = new Set(
    [...validAnswers.entries()]
      .filter(([, answers]) => answers.size > 1)
      .flatMap(([, answers]) => [...answers]),
  )

  const uniqueEntries = new Map<string, MeaningEndpoint>()
  for (const entry of entries) {
    const key = normalise(entry.word)
    if (!uniqueEntries.has(key)) uniqueEntries.set(key, entry)
  }
  for (const entry of uniqueEntries.values()) {
    const alternateAnswers =
      validAnswers.get(normalise(entry.meaning)) ?? new Set()
    const wordDistractors = chooseDistractors(
      entries
        .map((candidate) => candidate.word)
        .filter((candidate) => !ambiguousTargets.has(normalise(candidate))),
      entry.word,
      [
        ...entry.alsoAccept,
        ...entry.notWith,
        ...(validAnswers.get(normalise(entry.word)) ?? []),
      ],
    )
    if (wordDistractors.length < 2) {
      generation.skipped.push({
        id: `gen-word-${itemId(entry.word)}`,
        reason: 'Fewer than 2 valid distractors (EC-C15)',
      })
    } else {
      addQuestion(generation, {
        id: `gen-word-${itemId(entry.word)}`,
        type: 'mcq',
        category: 'oneWord',
        prompt: `One word for: *${entry.meaning}*`,
        options: [entry.word, ...wordDistractors.slice(0, 2)],
        answer: entry.word,
        status: chapter.status,
        concepts: [`word:${entry.word}`],
        candidateDistractors: wordDistractors,
      })
    }

    const meaningDistractors = chooseDistractors(
      entries
        .map((candidate) => candidate.meaning)
        .filter((candidate) => !ambiguousAnswers.has(normalise(candidate)))
        .filter((meaning) => checkText(meaning, 'optionText').length === 0),
      entry.meaning,
      [...entry.alsoAccept, ...entry.notWith, ...alternateAnswers],
    )
    if (
      checkText(entry.meaning, 'optionText').length > 0 ||
      meaningDistractors.length < 2
    ) {
      generation.skipped.push({
        id: `gen-mean-${itemId(entry.word)}`,
        reason:
          checkText(entry.meaning, 'optionText').length > 0
            ? 'Answer breaks option readability rules (EC-C17)'
            : 'Fewer than 2 valid distractors (EC-C15)',
      })
    } else {
      addQuestion(generation, {
        id: `gen-mean-${itemId(entry.word)}`,
        type: 'mcq',
        category: 'meanings',
        prompt: `What does *${entry.word}* mean?`,
        options: [entry.meaning, ...meaningDistractors.slice(0, 2)],
        answer: entry.meaning,
        status: chapter.status,
        concepts: [`word:${entry.word}`],
        candidateDistractors: meaningDistractors,
      })
    }

    addFlashcard(generation, {
      id: `gen-meancard-${itemId(entry.word)}`,
      front: `*${entry.word}*`,
      back: entry.meaning,
      status: chapter.status,
    })
  }

  const matchPairs = entries
    .filter((entry) => checkText(entry.word, 'pairSide').length === 0)
    .filter((entry) => checkText(entry.meaning, 'pairSide').length === 0)
    .map((entry) => ({ left: entry.word, right: entry.meaning }))
  const uniqueLeft = new Set(matchPairs.map((pair) => normalise(pair.left)))
  const uniqueRight = new Set(matchPairs.map((pair) => normalise(pair.right)))
  if (matchPairs.length === 0) {
    return
  }
  if (
    matchPairs.length < 3 ||
    uniqueLeft.size !== matchPairs.length ||
    uniqueRight.size !== matchPairs.length
  ) {
    generation.skipped.push({
      id: 'gen-mean-match',
      reason: 'Meaning pairs need at least 3 unique readable pairs',
    })
  } else {
    addQuestion(generation, {
      id: 'gen-mean-match',
      type: 'matchPairs',
      category: 'meanings',
      prompt: 'Match each word to its meaning.',
      pairs: matchPairs,
      status: chapter.status,
      concepts: matchPairs.flatMap((pair) => [
        `word:${pair.left}`,
        `word:${pair.right}`,
      ]),
    })
  }
}

export function generateFromWordBank(chapter: Chapter): WordBankGeneration {
  const generation: WordBankGeneration = {
    questions: [],
    flashcards: [],
    skipped: [],
  }
  generateOpposites(chapter, generation)
  generateMeanings(chapter, generation)
  const manualIds = new Set([
    ...chapter.questions.map((question) => question.id),
    ...chapter.flashcards.map((flashcard) => flashcard.id),
  ])
  generation.questions = generation.questions.filter((question) => {
    if (!manualIds.has(question.id)) return true
    generation.skipped.push({
      id: question.id,
      reason: 'Generated ID is already used by a manual item (EC-C01)',
    })
    return false
  })
  generation.flashcards = generation.flashcards.filter((flashcard) => {
    if (!manualIds.has(flashcard.id)) return true
    generation.skipped.push({
      id: flashcard.id,
      reason: 'Generated ID is already used by a manual item (EC-C01)',
    })
    return false
  })
  return generation
}
