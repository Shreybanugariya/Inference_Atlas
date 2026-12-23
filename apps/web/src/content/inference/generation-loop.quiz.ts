import type { QuizQuestion } from '@/components/lesson/Quiz'

export const quiz: QuizQuestion[] = [
  {
    id: 'input-includes',
    q: 'On the 10th turn of a chat, what is billed as input tokens?',
    options: ['Only your new message', 'Your new message and the system prompt', 'The system prompt, tools, every earlier turn, your new message and the chat template tokens', 'Only tokens that changed since the last turn'],
    answer: 2,
    explain: 'The model has no memory between calls. The whole conversation is sent and read again every turn, which is why prompt caching matters.',
  },
  {
    id: 'reasoning-ttft',
    q: 'A reasoning model writes 4,000 reasoning tokens, then a 200-token answer. When does the first visible word appear?',
    options: ['Right after prefill', 'After all 4,000 reasoning tokens have been decoded', 'After 200 tokens', 'At the same time as with no reasoning, because reasoning runs in parallel'],
    answer: 1,
    explain: 'Reasoning tokens are generated first, one decode pass each, through the same loop. The answer starts only after them.',
  },
  {
    id: 'reasoning-billing',
    q: 'How are hidden reasoning tokens billed by Anthropic and OpenAI?',
    options: ['Not billed', 'As input tokens', 'As output tokens, at their full length', 'Only the summary you see is billed'],
    answer: 2,
    explain: 'Both document that reasoning is billed as output tokens even though you do not see it (or see only a summary).',
  },
  {
    id: 'empty-reply',
    q: 'You set the output cap to 1,000 tokens and the model wants to reason for 3,000. What happens?',
    options: ['The model reasons less automatically and always answers', 'The request stops at 1,000 tokens, possibly with no visible answer, and the 1,000 tokens are billed', 'The cap only applies to the visible answer', 'The request is rejected before it starts'],
    answer: 1,
    explain: 'The cap counts reasoning and answer together. Reaching it mid-reasoning ends the request with nothing to show, but the tokens were generated and are billed.',
  },
  {
    id: 'end-token',
    q: 'What normally ends generation?',
    options: ['The model samples a special end token', 'The server counts sentences', 'The KV cache fills up', 'A timer'],
    answer: 0,
    explain: 'The end token (for example <|eot_id|> for Llama 3.1) is a vocabulary entry like any other; sampling it means "done". Caps and the context window are the safety limits.',
  },
]
