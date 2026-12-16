import type { MDXComponents } from 'mdx/types'
import { Callout } from './Callout'
import { ExplainBack } from './ExplainBack'
import { NumbersTable } from './NumbersTable'
import { Predict } from './Predict'
import { Quiz } from './Quiz'
import { ShapeTag } from './ShapeTag'
import { Sources } from './Sources'
import { Term } from './Term'

/** Components usable in any .mdx lesson without importing them. */
export const mdxComponents: MDXComponents = {
  Callout,
  ShapeTag,
  NumbersTable,
  Quiz,
  ExplainBack,
  Sources,
  Term,
  Predict,
  table: (props) => (
    <div className="overflow-x-auto">
      <table {...props} />
    </div>
  ),
}
