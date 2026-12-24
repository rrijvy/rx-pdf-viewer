import { useSyncExternalStore } from 'react'
import Basic from './examples/basic/Basic'
import CustomComponents from './examples/custom-components/CustomComponents'
import FullViewer from './examples/full-viewer/FullViewer'
import './App.css'

/** `id` is the address after the `#`, and the example's folder in `src/examples`. */
const EXAMPLES = [
  { id: 'basic', title: 'Basic', Example: Basic },
  { id: 'custom-components', title: 'Custom components', Example: CustomComponents },
  { id: 'full-viewer', title: 'Full viewer', Example: FullViewer },
]

const CODE = 'https://github.com/rrijvy/rx-pdf-viewer/tree/main/playground/src/examples'

const useHash = () =>
  useSyncExternalStore(
    (onChange) => {
      window.addEventListener('hashchange', onChange)
      return () => window.removeEventListener('hashchange', onChange)
    },
    () => window.location.hash.slice(1),
  )

/** Only picks the example to show. The examples do not depend on it. */
export default function App() {
  const hash = useHash()
  const { id, Example } = EXAMPLES.find((example) => example.id === hash) ?? EXAMPLES[0]

  return (
    <div className="playground">
      <nav className="examples" aria-label="Examples">
        {EXAMPLES.map((example) => (
          <a key={example.id} href={`#${example.id}`} aria-current={example.id === id ? 'page' : undefined}>
            {example.title}
          </a>
        ))}
        <a className="code-link" href={`${CODE}/${id}`} target="_blank" rel="noreferrer">
          Code
        </a>
      </nav>
      <div className="example">
        <Example />
      </div>
    </div>
  )
}
