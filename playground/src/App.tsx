import ExampleNav from './components/ExampleNav'
import { EXAMPLES } from './examples'
import { useHash } from './hooks/useHash'
import './App.css'

/** `?embed` in the address hides the tabs. The documentation shows the examples that way. */
const embedded = new URLSearchParams(window.location.search).has('embed')

/** Only picks the example to show. The examples do not depend on it. */
export default function App() {
  const hash = useHash()
  const { id, Example } = EXAMPLES.find((example) => example.id === hash) ?? EXAMPLES[0]

  return (
    <div className="playground">
      {!embedded && <ExampleNav current={id} />}
      <div className="example">
        <Example />
      </div>
    </div>
  )
}
