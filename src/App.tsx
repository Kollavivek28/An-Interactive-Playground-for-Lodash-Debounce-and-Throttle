import { useCallback, useEffect, useMemo, useReducer } from 'react'
import debounce from 'lodash/debounce'
import throttle from 'lodash/throttle'
import './App.css'

type Mode = 'none' | 'debounce' | 'throttle'
type LogKind = 'raw' | 'executed'

type EventPoint = {
  id: string
  time: number
  value: string
}

type LogEntry = {
  id: string
  time: number
  value: string
  kind: LogKind
}

type State = {
  inputValue: string
  mode: Mode
  delay: number
  logs: LogEntry[]
  rawEvents: EventPoint[]
  executedEvents: EventPoint[]
}

type Action =
  | { type: 'setInput'; payload: string }
  | { type: 'setMode'; payload: Mode }
  | { type: 'setDelay'; payload: number }
  | { type: 'addRaw'; payload: EventPoint }
  | { type: 'addExecuted'; payload: EventPoint }
  | { type: 'reset' }

const initialState: State = {
  inputValue: '',
  mode: 'none',
  delay: 500,
  logs: [],
  rawEvents: [],
  executedEvents: [],
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'setInput':
      return { ...state, inputValue: action.payload }
    case 'setMode':
      return { ...state, mode: action.payload }
    case 'setDelay':
      return { ...state, delay: action.payload }
    case 'addRaw':
      return {
        ...state,
        logs: [
          ...state.logs,
          {
            id: action.payload.id,
            time: action.payload.time,
            value: action.payload.value,
            kind: 'raw',
          },
        ],
        rawEvents: [...state.rawEvents, action.payload],
      }
    case 'addExecuted':
      return {
        ...state,
        logs: [
          ...state.logs,
          {
            id: action.payload.id,
            time: action.payload.time,
            value: action.payload.value,
            kind: 'executed',
          },
        ],
        executedEvents: [...state.executedEvents, action.payload],
      }
    case 'reset':
      return initialState
    default:
      return state
  }
}

declare global {
  interface Window {
    getChartData?: () => {
      rawEvents: Array<{ time: number; value: string }>
      executedEvents: Array<{ time: number; value: string }>
    }
  }
}

function App() {
  const [state, dispatch] = useReducer(reducer, initialState)

  const createId = useCallback(
    () => `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    [],
  )

  const handleExecuted = useCallback(
    (value: string) => {
      dispatch({
        type: 'addExecuted',
        payload: {
          id: createId(),
          time: Date.now(),
          value,
        },
      })
    },
    [createId],
  )

  const wrappedCallback = useMemo(() => {
    if (state.mode === 'debounce') {
      const debounced = debounce((value: string) => handleExecuted(value), state.delay)
      return { invoke: debounced, cancel: () => debounced.cancel() }
    }

    if (state.mode === 'throttle') {
      const throttled = throttle((value: string) => handleExecuted(value), state.delay)
      return { invoke: throttled, cancel: () => throttled.cancel() }
    }

    return { invoke: (value: string) => handleExecuted(value), cancel: () => undefined }
  }, [handleExecuted, state.delay, state.mode])

  useEffect(() => {
    return () => wrappedCallback.cancel()
  }, [wrappedCallback])

  useEffect(() => {
    window.getChartData = () => ({
      rawEvents: state.rawEvents.map(({ time, value }) => ({ time, value })),
      executedEvents: state.executedEvents.map(({ time, value }) => ({ time, value })),
    })

    return () => {
      delete window.getChartData
    }
  }, [state.executedEvents, state.rawEvents])

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value
    const now = Date.now()

    dispatch({ type: 'setInput', payload: value })
    dispatch({
      type: 'addRaw',
      payload: { id: createId(), time: now, value },
    })

    wrappedCallback.invoke(value)
  }

  const handleReset = () => {
    wrappedCallback.cancel()
    dispatch({ type: 'reset' })
  }

  const chartModel = useMemo(() => {
    const points = [...state.rawEvents, ...state.executedEvents]
    const baseTime = points.length > 0 ? Math.min(...points.map((item) => item.time)) : Date.now()
    const maxTime = points.length > 0 ? Math.max(...points.map((item) => item.time)) : baseTime
    const range = Math.max(maxTime - baseTime, 1)
    const width = 1000
    const padding = 60

    const scaleX = (time: number) => {
      const normalized = (time - baseTime) / range
      return padding + normalized * (width - padding * 2)
    }

    return {
      width,
      height: 220,
      baseTime,
      range,
      rawPoints: state.rawEvents.map((event) => ({
        ...event,
        x: scaleX(event.time),
        y: 70,
      })),
      executedPoints: state.executedEvents.map((event) => ({
        ...event,
        x: scaleX(event.time),
        y: 150,
      })),
    }
  }, [state.executedEvents, state.rawEvents])

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="app-eyebrow">Debounce vs Throttle Playground</p>
          <h1>Visualize event control in real time</h1>
          <p className="app-subtitle">
            Type into the input to generate raw events. Switch modes to see how debounce and
            throttle change execution timing.
          </p>
        </div>
        <div className="app-badge">Powered by Lodash</div>
      </header>

      <section className="panel-grid">
        <section className="panel" data-testid="control-panel">
          <h2>Control Panel</h2>
          <div className="control-group">
            <label htmlFor="playground-input">Type to trigger events</label>
            <input
              id="playground-input"
              data-testid="text-input"
              type="text"
              value={state.inputValue}
              onChange={handleInputChange}
              placeholder="Start typing..."
            />
          </div>

          <div className="control-group">
            <span className="label">Mode</span>
            <div className="radio-row">
              <label>
                <input
                  data-testid="mode-selector-none"
                  type="radio"
                  name="mode"
                  value="none"
                  checked={state.mode === 'none'}
                  onChange={() => dispatch({ type: 'setMode', payload: 'none' })}
                />
                None
              </label>
              <label>
                <input
                  data-testid="mode-selector-debounce"
                  type="radio"
                  name="mode"
                  value="debounce"
                  checked={state.mode === 'debounce'}
                  onChange={() => dispatch({ type: 'setMode', payload: 'debounce' })}
                />
                Debounce
              </label>
              <label>
                <input
                  data-testid="mode-selector-throttle"
                  type="radio"
                  name="mode"
                  value="throttle"
                  checked={state.mode === 'throttle'}
                  onChange={() => dispatch({ type: 'setMode', payload: 'throttle' })}
                />
                Throttle
              </label>
            </div>
          </div>

          <div className="control-group">
            <label htmlFor="delay-slider" className="label">
              Delay
            </label>
            <input
              id="delay-slider"
              data-testid="delay-slider"
              type="range"
              min={0}
              max={2000}
              step={50}
              value={state.delay}
              onChange={(event) =>
                dispatch({ type: 'setDelay', payload: Number(event.target.value) })
              }
            />
            <div className="delay-row" data-testid="delay-label">
              Delay: {state.delay}ms
            </div>
          </div>

          <button className="reset-button" data-testid="reset-button" onClick={handleReset}>
            Reset playground
          </button>
        </section>

        <section className="panel" data-testid="log-panel">
          <h2>Event Log</h2>
          <div className="log-output" data-testid="log-output">
            {state.logs.length === 0 ? (
              <p className="log-empty">Logs will appear here as you type.</p>
            ) : (
              state.logs.map((entry) => (
                <div
                  key={entry.id}
                  data-testid={entry.kind === 'raw' ? 'log-entry-raw' : 'log-entry-executed'}
                  className={`log-entry ${entry.kind}`}
                >
                  <span className="log-time">
                    {new Date(entry.time).toLocaleTimeString()}:{entry.time % 1000}
                  </span>
                  <span className="log-label">
                    {entry.kind === 'raw' ? 'Raw input' : 'Function executed'}
                  </span>
                  <span className="log-value">"{entry.value}"</span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="panel" data-testid="visualization-panel">
          <h2>Visualization</h2>
          <div className="chart-container" data-testid="visualization-chart">
            <svg viewBox={`0 0 ${chartModel.width} ${chartModel.height}`} role="img">
              <line x1={60} y1={70} x2={chartModel.width - 60} y2={70} className="axis" />
              <line x1={60} y1={150} x2={chartModel.width - 60} y2={150} className="axis" />
              <text x={20} y={74} className="axis-label">
                Raw events
              </text>
              <text x={20} y={154} className="axis-label">
                Executed calls
              </text>
              <text x={chartModel.width - 40} y={200} className="axis-label">
                Time
              </text>

              {chartModel.rawPoints.map((point) => (
                <circle key={point.id} cx={point.x} cy={point.y} r={6} className="dot raw" />
              ))}
              {chartModel.executedPoints.map((point) => (
                <circle
                  key={point.id}
                  cx={point.x}
                  cy={point.y}
                  r={6}
                  className="dot executed"
                />
              ))}
            </svg>
          </div>
        </section>
      </section>

      <section className="education-grid">
        <article className="panel" data-testid="debounce-explanation">
          <h3>Debounce</h3>
          <p>
            Debounce waits for a pause in activity before running a function. It groups bursts of
            input into a single execution, making it perfect for search suggestions, form
            validation, or autosave.
          </p>
        </article>
        <article className="panel" data-testid="throttle-explanation">
          <h3>Throttle</h3>
          <p>
            Throttle limits how often a function can run in a continuous stream of events. It
            guarantees periodic updates, which is ideal for scrolling, resizing, or streaming
            analytics.
          </p>
        </article>
      </section>
    </div>
  )
}

export default App
