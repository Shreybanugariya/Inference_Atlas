import type { QuizQuestion } from '@/components/lesson/Quiz'

export const quiz: QuizQuestion[] = [
  {
    id: 'temperature-effect',
    q: 'You lower the temperature from 1.0 to 0.5. What happens to the most likely token?',
    options: ['Its probability goes down', 'Its probability goes up', 'Nothing, temperature only affects the tail', 'It is removed'],
    answer: 1,
    explain: 'Dividing logits by 0.5 doubles every gap between them, so after softmax the favourite gets an even larger share.',
  },
  {
    id: 'temperature-zero',
    q: 'How do serving engines handle temperature 0?',
    options: ['They divide by a tiny number instead', 'They return an error', 'They skip the random draw and take the highest logit (greedy)', 'They use top-k = 50'],
    answer: 2,
    explain: 'Dividing by zero is undefined, so temperature 0 (vLLM: anything below 1e-5) is implemented as argmax.',
  },
  {
    id: 'top-p-adapts',
    q: 'With top-p = 0.9, how many tokens survive?',
    options: ['Always 90% of the vocabulary', 'Always 9', 'The fewest top tokens whose probabilities add up to at least 0.9: few when the model is sure, many when it is not', 'Exactly the tokens above 0.9 probability'],
    answer: 2,
    explain: 'Top-p keeps a fixed amount of probability, not a fixed number of tokens. That is why it adapts to confidence and top-k does not.',
  },
  {
    id: 'weighted-draw',
    q: 'After filtering, the probabilities are [0.5, 0.3, 0.2]. The random number is r = 0.65. Which token is picked?',
    options: ['The first (0.5)', 'The second (0.3)', 'The third (0.2)', 'None, r must be below 0.5'],
    answer: 1,
    explain: 'On the 0-to-1 line the segments are [0, 0.5), [0.5, 0.8), [0.8, 1). 0.65 falls in the second.',
  },
  {
    id: 'renormalize',
    q: 'Top-k = 2 keeps tokens with probabilities 0.3 and 0.1 and removes the rest. What are their probabilities when the draw happens?',
    options: ['0.3 and 0.1', '0.75 and 0.25', '0.5 and 0.5', '0.6 and 0.2'],
    answer: 1,
    explain: 'Survivors are renormalized to add up to 1: 0.3 / 0.4 = 0.75 and 0.1 / 0.4 = 0.25.',
  },
]
