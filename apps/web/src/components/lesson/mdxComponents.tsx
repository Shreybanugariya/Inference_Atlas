import type { MDXComponents } from 'mdx/types'
import { Link } from 'react-router'
import { Callout } from './Callout'
import { ConceptCard } from './ConceptCard'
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
  ConceptCard,
  ShapeTag,
  NumbersTable,
  Quiz,
  ExplainBack,
  Sources,
  Term,
  Predict,
  // Internal links go through the router (works with hash routing too); external ones open a new tab.
  a: ({ href = '', children, ...rest }) =>
    href.startsWith('/') ? (
      <Link to={href} {...rest}>
        {children}
      </Link>
    ) : (
      <a href={href} target={href.startsWith('#') ? undefined : '_blank'} rel="noreferrer" {...rest}>
        {children}
      </a>
    ),
  table: (props) => (
    <div className="overflow-x-auto">
      <table {...props} />
    </div>
  ),
}
