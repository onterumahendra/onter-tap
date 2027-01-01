import { REPO_URL } from '../config'
import { copy } from '../copy/en'

export interface FlagIssueItem {
  globalId: string
  chapter: string
  prompt: string
  answer: string
  contentHash: string
}

function issueUrl(item: FlagIssueItem, reason: string, prompt: string): string {
  const params = new URLSearchParams({
    title: copy.issueTitle(item.globalId),
    body: [
      copy.issueGlobalId(item.globalId),
      copy.issueChapter(item.chapter),
      copy.issuePrompt(prompt),
      copy.issueAnswer(item.answer),
      copy.issueReason(reason),
      copy.issueVersion(__APP_VERSION__),
      copy.issueContentHash(item.contentHash),
    ].join('\n'),
    labels: 'content',
  })
  return `${REPO_URL}/issues/new?${params.toString()}`
}

export function buildIssueUrl(item: FlagIssueItem, reason: string): string {
  const fullUrl = issueUrl(item, reason, item.prompt)
  if (fullUrl.length < 2000) return fullUrl

  // EC-F03: keep the complete report URL below GitHub's 2,000-character limit.
  let low = 0
  let high = item.prompt.length
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (issueUrl(item, reason, `${item.prompt.slice(0, middle)}…`).length < 2000) {
      low = middle
    } else {
      high = middle - 1
    }
  }
  return issueUrl(item, reason, `${item.prompt.slice(0, low)}…`)
}
