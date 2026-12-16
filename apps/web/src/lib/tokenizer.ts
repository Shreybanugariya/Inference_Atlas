import { useEffect, useState } from 'react'

export interface TokenPiece {
  id: number
  text: string
}

type Encoding = { encode: (s: string) => number[]; decode: (ids: number[]) => string }
let loading: Promise<Encoding> | null = null

/** GPT-4's cl100k_base tokenizer, loaded only when a page asks for it (about 1 MB). */
function loadCl100k(): Promise<Encoding> {
  loading ??= import('gpt-tokenizer/encoding/cl100k_base').then((m) => ({ encode: m.encode, decode: m.decode }))
  return loading
}

export function useTokens(text: string): { tokens: TokenPiece[] | null; error: boolean } {
  const [state, setState] = useState<{ text: string; tokens: TokenPiece[] | null; error: boolean }>({ text: '', tokens: null, error: false })
  useEffect(() => {
    let cancelled = false
    loadCl100k()
      .then((enc) => {
        if (cancelled) return
        const ids = enc.encode(text)
        setState({ text, tokens: ids.map((id) => ({ id, text: enc.decode([id]) })), error: false })
      })
      .catch(() => !cancelled && setState({ text, tokens: null, error: true }))
    return () => {
      cancelled = true
    }
  }, [text])
  return state.text === text ? { tokens: state.tokens, error: state.error } : { tokens: null, error: false }
}
