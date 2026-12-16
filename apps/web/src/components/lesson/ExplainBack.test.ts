import { describe, expect, it } from 'vitest'
import { checkKeyPoints } from './ExplainBack'

describe('explain-back key points', () => {
  const points = [
    { label: 'cache', match: [['kv', 'key'], ['cache', 'store']] },
    { label: 'layers', match: [['layer']] },
  ]
  it('needs a hit in every group', () => {
    expect(checkKeyPoints('The KV cache grows', points)).toEqual([true, false])
    expect(checkKeyPoints('keys per layer', points)).toEqual([false, true])
  })
})
