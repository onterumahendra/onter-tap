import { describe, expect, it } from 'vitest'
import { buildIssueUrl, type FlagIssueItem } from './flag'

const item: FlagIssueItem = {
  globalId: 'computers/data-and-storage#storage-device',
  chapter: 'Data and Storage',
  prompt: 'Which device stores the file?',
  answer: 'A hard disk',
  contentHash: 'abc123',
}

describe('buildIssueUrl', () => {
  it('includes the item ID and reason without personal fields (EC-F03)', () => {
    const url = new URL(buildIssueUrl(item, 'Confusing'))
    const body = url.searchParams.get('body') ?? ''
    expect(url.searchParams.get('title')).toContain(item.globalId)
    expect(body).toContain(item.globalId)
    expect(body).toContain('Reason: Confusing')
    expect(body).toContain('Chapter: Data and Storage')
    expect(body).not.toMatch(/^Child name:|^Age:|^Photo:/imu)
    expect(url.toString().length).toBeLessThan(2000)
  })

  it('truncates a long prompt to keep the URL below 2,000 characters (EC-F03)', () => {
    const url = buildIssueUrl({ ...item, prompt: 'worksheet '.repeat(4000) }, 'Other')
    expect(url.length).toBeLessThan(2000)
    expect(new URL(url).searchParams.get('body')).toContain('Prompt:')
  })
})
