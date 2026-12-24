import { EXAMPLES } from '../examples'
import './ExampleNav.css'

const CODE = 'https://github.com/rrijvy/rx-pdf-viewer/tree/main/playground/src/examples'

export default function ExampleNav({ current }: { current: string }) {
  return (
    <nav className="examples" aria-label="Examples">
      {EXAMPLES.map((example) => (
        <a key={example.id} href={`#${example.id}`} aria-current={example.id === current ? 'page' : undefined}>
          {example.title}
        </a>
      ))}
      <a className="code-link" href={`${CODE}/${current}`} target="_blank" rel="noreferrer">
        Code
      </a>
    </nav>
  )
}
