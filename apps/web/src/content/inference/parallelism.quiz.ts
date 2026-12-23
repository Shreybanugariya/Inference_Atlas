import type { QuizQuestion } from '@/components/lesson/Quiz'

export const quiz: QuizQuestion[] = [
  {
    id: 'why-column-then-row',
    q: 'In a tensor-parallel MLP, why are gate_proj and up_proj split along their outputs, and down_proj along its inputs?',
    options: [
      'It balances memory better',
      'Each GPU can apply the activation to its own slice with no communication, and only one all-reduce is needed at the end',
      'Splitting along outputs is faster to multiply',
      'It keeps the KV cache on one GPU',
    ],
    answer: 1,
    explain: 'Splitting the outputs gives each GPU a complete slice of the hidden layer, so SiLU works locally. Splitting down_proj along its inputs then turns those slices into partial sums that one all-reduce adds up.',
  },
  {
    id: 'allreduce-count',
    q: 'How many all-reduces does a tensor-parallel forward pass of an 80-layer model need?',
    options: ['1', '80', '160', 'One per token'],
    answer: 2,
    explain: 'Two per layer (after attention and after the MLP), so 160 for 80 layers, on every forward pass.',
  },
  {
    id: 'tp-needs-nvlink',
    q: 'Why is tensor parallelism usually kept inside one server?',
    options: ['Licenses forbid crossing servers', 'It needs an all-reduce twice per layer, so it needs the fastest links (NVLink)', 'GPUs in different servers cannot share weights', 'Pipeline parallelism is always faster'],
    answer: 1,
    explain: 'Hundreds of all-reduces per pass make tensor parallelism sensitive to link speed. Pipeline parallelism, which only passes activations between stages, is the usual choice across servers.',
  },
  {
    id: 'dp-vs-tp',
    q: 'Your 8B model fits on one GPU and you need to serve 10x more users. What do you add?',
    options: ['Tensor parallelism', 'Pipeline parallelism', 'More replicas (data parallelism)', 'Expert parallelism'],
    answer: 2,
    explain: 'If the model fits, copies that do not talk to each other scale throughput best. Splitting a model only makes sense when it does not fit or a single request is too slow.',
  },
]
