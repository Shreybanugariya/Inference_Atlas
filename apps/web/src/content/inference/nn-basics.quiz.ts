import type { QuizQuestion } from '@/components/lesson/Quiz'

export const quiz: QuizQuestion[] = [
  {
    id: 'layer-is-matmul',
    q: 'A layer has 4,096 inputs and 14,336 neurons, with no biases. What is it, computationally?',
    options: ['14,336 separate if-statements', 'One matrix multiply with a [14,336, 4,096] weight matrix (out, in)', 'A lookup table with 14,336 rows', 'A sorting step'],
    answer: 1,
    explain: 'Each neuron is a dot product of the input with its row of weights. All neurons together are one matrix multiply, which is exactly what GPUs are built to do fast.',
  },
  {
    id: 'why-activation',
    q: 'Why does a network need an activation function such as ReLU or SiLU between layers?',
    options: ['To make the math faster', 'Without it, stacked layers collapse into a single linear layer', 'To normalize the outputs between 0 and 1', 'It stores the KV cache'],
    answer: 1,
    explain: 'A product of matrices is just another matrix. Without a nonlinearity, 100 layers can only represent what one layer can: a straight-line function.',
  },
  {
    id: 'inference-vs-training',
    q: 'What does inference run?',
    options: ['Forward pass, loss, backward pass, and weight update', 'Only the forward pass, with fixed weights', 'Only the backward pass', 'The optimizer, to keep improving the weights per request'],
    answer: 1,
    explain: 'Inference uses frozen weights and runs the forward pass only. Gradients, the loss, and weight updates belong to training.',
  },
  {
    id: 'embedding-is-lookup',
    q: 'Which part of an LLM uses learned weights but does no matrix multiply?',
    options: ['The MLP', 'The attention projections', 'The embedding lookup', 'The LM head'],
    answer: 2,
    explain: 'The embedding matrix is learned, but using it is indexing: the token ID picks one row. Mathematically it equals a one-hot vector times the matrix, so it is still part of the network.',
  },
]
