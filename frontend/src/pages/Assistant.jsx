import { MessagesSquare } from 'lucide-react'
import { useState } from 'react'
import { callApi } from '../api.js'
import Badge from '../components/Badge.jsx'
import './Assistant.css'

export const page = { path: '/assistant', label: 'Assistant', icon: MessagesSquare, order: 7 }

const EXAMPLES = [
  'Why is demand high at 8 am on working days?',
  'How many rentals in July 2012?',
  'What is rebalancing?',
  'What are the limitations of the model?',
]
const METHODS = {
  calculated: ['good', 'Calculated from the dataset'],
  generated: ['info', 'Written by a language model from the sources below'],
  quoted: ['info', 'Quoted from the sources below'],
  none: ['quiet', 'Not enough evidence'],
}

function Answer({ item }) {
  return (
    <article className="answer">
      <h2>{item.question}</h2>
      {item.error && <p role="alert">{item.error}</p>}
      {!item.error && !item.reply && <div className="skeleton" style={{ height: 70 }} role="status">Looking for evidence</div>}
      {item.reply && (
        <>
          <p className="answer-text">{item.reply.answer}</p>
          <div><Badge tone={METHODS[item.reply.method][0]}>{METHODS[item.reply.method][1]}</Badge></div>
          {item.reply.sources.length > 0 && (
            <ol className="sources">
              {item.reply.sources.map((source, index) => (
                <li key={index}>
                  <details>
                    <summary>{source.title}: {source.section}</summary>
                    <blockquote>{source.text}</blockquote>
                    <p className="note">
                      {source.source}
                      {source.url && <>. <a href={source.url} target="_blank" rel="noreferrer">Open the related reference</a></>}
                    </p>
                  </details>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </article>
  )
}

export default function Assistant() {
  const [text, setText] = useState('')
  const [history, setHistory] = useState([])
  const busy = history.some((item) => !item.reply && !item.error)

  const send = async (question) => {
    if (busy || question.trim().length < 3) return
    const id = Date.now()
    setText('')
    setHistory((old) => [{ id, question }, ...old])
    const finish = (extra) => setHistory((old) => old.map((item) => (item.id === id ? { ...item, ...extra } : item)))
    try {
      finish({ reply: await callApi('/ask', { body: { question } }) })
    } catch (error) {
      finish({ error: error.message })
    }
  }

  return (
    <>
      <div className="intro">
        <h1>Ask about bicycle demand</h1>
        <p>Explanations come from the project's documents. Figures are calculated from the dataset. Each answer shows its source.</p>
      </div>
      <section className="panel">
        <form className="ask" onSubmit={(event) => { event.preventDefault(); send(text) }}>
          <label>
            Your question
            <input value={text} minLength={3} maxLength={300} required onChange={(event) => setText(event.target.value)} />
          </label>
          <button disabled={busy}>Ask</button>
        </form>
        <div className="examples">
          {EXAMPLES.map((example) => (
            <button key={example} type="button" className="quiet" disabled={busy} onClick={() => send(example)}>{example}</button>
          ))}
        </div>
      </section>
      <div aria-live="polite" className="answers">
        {history.length === 0 && (
          <div className="empty">
            <MessagesSquare size={40} aria-hidden="true" />
            <p>Choose an example or type a question. Your answers will appear here.</p>
          </div>
        )}
        {history.map((item) => <Answer key={item.id} item={item} />)}
      </div>
    </>
  )
}
