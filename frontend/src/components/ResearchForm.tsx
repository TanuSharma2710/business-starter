import { useState, useRef, useEffect } from 'react'
import { AgentStates } from '../App'
import AgentStatus from './AgentStatus'

interface ResearchFormProps {
  onResearch: (businessIdea: string) => void
  agentStates: AgentStates
  startRecording: () => Promise<void>
  stopRecording: () => Promise<string>
}

export default function ResearchForm({ onResearch, agentStates, startRecording, stopRecording }: ResearchFormProps) {
  const [businessIdea, setBusinessIdea] = useState('')
  const [isRecording, setIsRecording] = useState(false)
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
      if (text) setBusinessIdea(text)
      setIsRecording(false)
    } else {
      await startRecording()
      setIsRecording(true)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (businessIdea.trim().length >= 3) {
      onResearch(businessIdea.trim())
    }
  }

  const showAgents = Object.values(agentStates).some(s => s === 'running')

  return (
    <div className="research-form">
      <h2>Start Research</h2>
      <p>Enter your business idea</p>

      <form onSubmit={handleSubmit}>
        <div className="form-group voice-input-group">
          <textarea
            id="business-idea"
            value={businessIdea}
            onChange={(e) => setBusinessIdea(e.target.value)}
            placeholder="e.g., AI-powered meal delivery service"
            required
            minLength={3}
            disabled={showAgents}
          />
          <button
            type="button"
            className={`voice-btn ${isRecording ? 'recording' : ''}`}
            onClick={handleVoiceClick}
            disabled={showAgents}
          >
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

        <button
          type="submit"
          className="btn btn-primary"
          disabled={showAgents || businessIdea.trim().length < 3}
        >
          {showAgents ? 'Researching...' : 'Start Research'}
        </button>
      </form>

      {showAgents && <AgentStatus agentStates={agentStates} />}
    </div>
  )
}