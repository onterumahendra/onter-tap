import type { SessionItem } from '../../engine/types'
import type { ReactNode } from 'react'
import { TrueFalse } from './TrueFalse'
import { Mcq } from './Mcq'
import { PicturePick } from './PicturePick'
import { FillGap } from './FillGap'
import { MatchPairs } from './MatchPairs'
import { SortBaskets } from './SortBaskets'
import { WhoSaid } from './WhoSaid'
import { ChangeWord } from './ChangeWord'

export type FeedbackStatus = 'correct' | 'wrong' | 'reveal'

export interface QuestionFeedback {
  (status: FeedbackStatus, firstTry: boolean, attempts: number): void
}

interface Props {
  item: SessionItem
  locked: boolean
  onFeedback: QuestionFeedback
}

export function QuestionRenderer({ item, locked, onFeedback }: Props) {
  let rendered: ReactNode
  switch (item.type) {
    case 'trueFalse':
      rendered = <TrueFalse item={item} locked={locked} onFeedback={onFeedback} />
      break
    case 'mcq':
      rendered = <Mcq item={item} locked={locked} onFeedback={onFeedback} />
      break
    case 'picturePick':
      rendered = <PicturePick item={item} locked={locked} onFeedback={onFeedback} />
      break
    case 'fillGap':
      rendered = <FillGap item={item} locked={locked} onFeedback={onFeedback} />
      break
    case 'matchPairs':
      rendered = <MatchPairs item={item} locked={locked} onFeedback={onFeedback} />
      break
    case 'sortBaskets':
      rendered = <SortBaskets item={item} locked={locked} onFeedback={onFeedback} />
      break
    case 'whoSaid':
      rendered = <WhoSaid item={item} locked={locked} onFeedback={onFeedback} />
      break
    case 'changeWord':
      rendered = <ChangeWord item={item} locked={locked} onFeedback={onFeedback} />
      break
    case 'flashcard':
      return null
  }
  return <div key={item.globalId}>{rendered}</div>
}
