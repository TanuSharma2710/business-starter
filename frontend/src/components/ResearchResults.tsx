import { useState, useRef, useEffect } from 'react'
import { ResearchData } from '../App'

interface ResearchResultsProps {
  data: ResearchData
  startRecording: () => Promise<void>
  stopRecording: () => Promise<string>
}

function formatValue(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(formatValue).join(', ')
  if (value === null || value === undefined) return ''
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>
    const nameKey = ['name', 'company', 'player', 'title', 'label'].find(k => k in obj)
    if (nameKey) {
      const name = String(obj[nameKey])
      const extras = Object.keys(obj)
        .filter(k => k !== nameKey)
        .map(k => String(obj[k]))
        .filter(Boolean)
        .join(', ')
      return extras ? `${name} (${extras})` : name
    }
    return Object.values(obj).map(v => String(v)).filter(Boolean).join(' - ')
  }
  return String(value)
}

function isValidData(data: unknown): boolean {
  if (typeof data !== 'object' || data === null) return false
  return Object.keys(data).length > 0
}

function DataCard({ label, value }: { label: string; value: unknown }) {
  const formattedValue = formatValue(value)
  if (!formattedValue || formattedValue.includes('research') || formattedValue.includes('pending')) return null
  return (
    <div className="data-card">
      <span className="label">{label}</span>
      <span className="value">{formattedValue}</span>
    </div>
  )
}

function ListSection({ title, items }: { title: string; items: unknown }) {
  if (!items || (Array.isArray(items) && items.length === 0)) return null
  const itemsArray = Array.isArray(items) ? items : [items]
  return (
    <div className="info-section">
      <h3>{title}</h3>
      <div className="items-grid wide">
        {itemsArray.slice(0, 12).map((item, index) => (
          <span key={index} className="info-tag">{formatValue(item)}</span>
        ))}
      </div>
    </div>
  )
}

function StepSection({ steps }: { steps: unknown }) {
  if (!steps || (Array.isArray(steps) && steps.length === 0)) return null
  const stepsArray = Array.isArray(steps) ? steps : [steps]
  return (
    <div className="info-section">
      <h3>Step by Step</h3>
      <ol className="steps-list clean">
        {stepsArray.map((step, index) => (
          <li key={index}>
            <span className="step-number">{index + 1}</span>
            <span className="step-text">{formatValue(step)}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

export default function ResearchResults({ data, startRecording, stopRecording }: ResearchResultsProps) {
  const { business_idea, market_size, requirements, tam_data } = data
  const [question, setQuestion] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [chatLoading, setChatLoading] = useState(false)
  const [chatAnswer, setChatAnswer] = useState<string | null>(null)
  const [audioLevel, setAudioLevel] = useState(0)
  const [barHeights, setBarHeights] = useState<number[]>(Array(12).fill(10))
  const animationRef = useRef<number>(0)

  useEffect(() => {
    if (isRecording) {
      navigator.mediaDevices.getUserMedia({ audio: true }).then(s => {
        const audioContext = new AudioContext()
        const source = audioContext.createMediaStreamSource(s)
        const analyser = audioContext.createAnalyser()
        analyser.fftSize = 256
        source.connect(analyser)

        const updateLevel = () => {
          const dataArray = new Uint8Array(analyser.frequencyBinCount)
          analyser.getByteFrequencyData(dataArray)
          
          const newHeights = Array(12).fill(0)
          for (let i = 0; i < 12; i++) {
            const idx = i * Math.floor(dataArray.length / 12)
            newHeights[i] = Math.max(10, (dataArray[idx] / 255) * 100)
          }
          setBarHeights(newHeights)
          
          if (isRecording) {
            animationRef.current = requestAnimationFrame(updateLevel)
          }
        }
        updateLevel()
      })
    } else {
      setBarHeights(Array(12).fill(10))
    }

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
    }
  }, [isRecording])

  const handleVoiceClick = async () => {
    if (isRecording) {
      const text = await stopRecording()
      if (text) setQuestion(text)
      setIsRecording(false)
    } else {
      await startRecording()
      setIsRecording(true)
    }
  }

  const handleChat = async () => {
    if (!question.trim()) return
    setChatLoading(true)
    setChatAnswer(null)

    try {
      const response = await fetch('/api/research/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ business_idea, question, current_data: data })
      })
      if (!response.ok) throw new Error('Chat failed')
      const result = await response.json()
      setChatAnswer(result.answer)
    } catch (err) {
      setChatAnswer(err instanceof Error ? err.message : 'Failed')
    } finally {
      setChatLoading(false)
    }
  }

  const hasData = isValidData(market_size) || isValidData(requirements) || isValidData(tam_data)

  if (!hasData) {
    return (
      <div className="results">
        <div className="result-section">
          <p>Research in progress...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="results">
      <div className="result-section result-header">
        <h2>Research Report</h2>
        <p className="date">{new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>

      {isValidData(market_size) && (
        <div className="result-section">
          <h2>Market Analysis</h2>
          <div className="data-grid">
            <DataCard label="Global Market" value={market_size.market_size_global} />
            <DataCard label="US Market" value={market_size.market_size_us} />
            <DataCard label="Growth Rate" value={market_size.growth_rate} />
          </div>
          
          {market_size.regional_players && market_size.regional_players.length > 0 && (
            <div className="overview-card">
              <p><strong>Regional Players in your market:</strong> {Array.isArray(market_size.regional_players) ? market_size.regional_players.map(formatValue).join(', ') : formatValue(market_size.regional_players)}</p>
            </div>
          )}
          {market_size.industry_overview && (
            <div className="overview-card">
              <p>{formatValue(market_size.industry_overview)}</p>
            </div>
          )}
          <ListSection title="Key Players" items={market_size.key_players} />
          <ListSection title="Market Trends" items={market_size.market_trends} />
          <ListSection title="Global Competitors" items={market_size.competitors} />
          <ListSection title="Regional Players" items={market_size.regional_players} />
        </div>
      )}

      {isValidData(requirements) && (
        <div className="result-section">
          <h2>Requirements</h2>
          <div className="data-grid">
            <DataCard label="Initial Investment" value={requirements.initial_investment} />
            <DataCard label="Monthly Costs" value={requirements.monthly_operating_costs} />
            <DataCard label="Timeline" value={requirements.timeline_to_launch} />
          </div>
          <StepSection steps={requirements.step_by_step} />
          <ListSection title="Required Team" items={requirements.required_team} />
          <ListSection title="Tech Stack" items={requirements.technology_stack} />
          <ListSection title="Challenges" items={requirements.challenges} />
        </div>
      )}

      {isValidData(tam_data) && (
        <div className="result-section">
          <h2>TAM / SAM / SOM</h2>
          <div className="tam-grid">
            <div className="tam-card tam">
              <span className="tam-label">TAM</span>
              <span className="tam-value">{formatValue(tam_data.tam_value)}</span>
            </div>
            <div className="tam-card sam">
              <span className="tam-label">SAM</span>
              <span className="tam-value">{formatValue(tam_data.sam_value)}</span>
            </div>
            <div className="tam-card som">
              <span className="tam-label">SOM</span>
              <span className="tam-value">{formatValue(tam_data.som_value)}</span>
            </div>
          </div>
          <div className="data-grid two-col">
            <DataCard label="Market Share" value={tam_data.market_share_potential} />
            <DataCard label="Revenue Potential" value={tam_data.revenue_potential} />
          </div>
        </div>
      )}

      <div className="result-section chat-section">
        <h2>Ask Questions</h2>
        <div className="chat-form">
          <div className="voice-input-group">
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about marketing, costs, competitors..."
              disabled={chatLoading}
            />
            <button type="button" className={`voice-btn ${isRecording ? 'recording' : ''}`} onClick={handleVoiceClick} disabled={chatLoading}>
              {isRecording ? '⬛' : '🎤'}
            </button>
          </div>
          
          {isRecording && (
            <div className="audio-visualizer">
              <div className="audio-bars">
                {barHeights.map((height, i) => (
                  <div 
                    key={i} 
                    className="audio-bar"
                    style={{ height: `${height}%` }}
                  />
                ))}
              </div>
              <span className="recording-label">Listening...</span>
            </div>
          )}
          
          <button className="btn btn-primary" onClick={handleChat} disabled={chatLoading || !question.trim()}>
            {chatLoading ? 'Thinking...' : 'Ask'}
          </button>
        </div>
        {chatAnswer && <div className="chat-answer"><p>{chatAnswer}</p></div>}
      </div>

      <div className="disclaimer">
        Note: This research is AI-generated. Verify information before making business decisions.
      </div>
    </div>
  )
}