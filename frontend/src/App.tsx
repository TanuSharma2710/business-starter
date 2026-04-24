import { useState, useRef } from 'react'
import { createClient, Session } from '@supabase/supabase-js'
import Auth from './components/Auth'
import QueryAnalysisCard from './components/QueryAnalysisCard'
import ResearchForm from './components/ResearchForm'
import ResearchResults from './components/ResearchResults'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || ''
const backendUrl = import.meta.env.VITE_BACKEND_URL || ''

const supabase = createClient(supabaseUrl, supabasePublishableKey)

const getApiUrl = (endpoint: string) => {
  if (backendUrl) {
    return `${backendUrl}${endpoint}`
  }
  return endpoint
}

export interface ResearchData {
  business_idea: string
  market_size: Record<string, unknown> | null
  requirements: Record<string, unknown> | null
  tam_data: Record<string, unknown> | null
}

export type AgentStatus = 'idle' | 'running' | 'completed' | 'error'

export interface AgentStates {
  market_size: AgentStatus
  requirements: AgentStatus
  tam_data: AgentStatus
}

export interface QueryAnalysis {
  understood_business: string
  industry: string
  target_market: string
  business_type: string
  key_aspects: string[]
  analysis: string
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [researchData, setResearchData] = useState<ResearchData | null>(null)
  const [queryAnalysis, setQueryAnalysis] = useState<QueryAnalysis | null>(null)
  const [isResearching, setIsResearching] = useState(false)
  const [agentStates, setAgentStates] = useState<AgentStates>({
    market_size: 'idle',
    requirements: 'idle',
    tam_data: 'idle'
  })
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])

  supabase.auth.onAuthStateChange((_event, session) => {
    setSession(session)
  })

  const analyzeAndResearch = async (businessIdea: string) => {
    setIsResearching(true)
    setQueryAnalysis(null)
    setResearchData(null)
    setAgentStates({
      market_size: 'running',
      requirements: 'running',
      tam_data: 'running'
    })

    let marketSizeData: Record<string, unknown> = {}
    let requirementsData: Record<string, unknown> = {}
    let tamDataData: Record<string, unknown> = {}

    try {
      const [analysisRes, marketRes, reqRes, tamRes] = await Promise.all([
        fetch(getApiUrl('/api/research/analyze'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ business_idea: businessIdea })
        }),
        fetch(getApiUrl('/api/research/market-size'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ business_idea: businessIdea })
        }),
        fetch(getApiUrl('/api/research/requirements'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ business_idea: businessIdea })
        }),
        fetch(getApiUrl('/api/research/tam-data'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ business_idea: businessIdea })
        })
      ])

      if (analysisRes.ok) {
        const analysis = await analysisRes.json()
        setQueryAnalysis(analysis)
      }

      if (marketRes.ok) {
        const data = await marketRes.json()
        marketSizeData = data.data || {}
        setAgentStates(prev => ({ ...prev, market_size: 'completed' }))
      } else {
        setAgentStates(prev => ({ ...prev, market_size: 'error' }))
      }

      if (reqRes.ok) {
        const data = await reqRes.json()
        requirementsData = data.data || {}
        setAgentStates(prev => ({ ...prev, requirements: 'completed' }))
      } else {
        setAgentStates(prev => ({ ...prev, requirements: 'error' }))
      }

      if (tamRes.ok) {
        const data = await tamRes.json()
        tamDataData = data.data || {}
        setAgentStates(prev => ({ ...prev, tam_data: 'completed' }))
      } else {
        setAgentStates(prev => ({ ...prev, tam_data: 'error' }))
      }

      setResearchData({
        business_idea: businessIdea,
        market_size: marketSizeData,
        requirements: requirementsData,
        tam_data: tamDataData
      })

    } catch (error) {
      console.error('Research error:', error)
      setAgentStates({
        market_size: 'error',
        requirements: 'error',
        tam_data: 'error'
      })
    } finally {
      setIsResearching(false)
    }
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorder.start()
    } catch (error) {
      console.error('Failed to start recording:', error)
    }
  }

  const stopRecording = async (): Promise<string> => {
    return new Promise((resolve) => {
      if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') {
        resolve('')
        return
      }

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        const reader = new FileReader()
        
        reader.onloadend = async () => {
          const base64 = (reader.result as string).split(',')[1]
          
          try {
            const response = await fetch(getApiUrl('/api/transcribe'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ audio_data: base64 })
            })
            
            if (response.ok) {
              const result = await response.json()
              resolve(result.text)
            } else {
              resolve('')
            }
          } catch (error) {
            resolve('')
          }
        }
        
        reader.readAsDataURL(audioBlob)
        
        mediaRecorderRef.current?.stream.getTracks().forEach(track => track.stop())
      }

      mediaRecorderRef.current.stop()
    })
  }

  const handleResearch = async (businessIdea: string) => {
    await analyzeAndResearch(businessIdea)
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    setResearchData(null)
    setQueryAnalysis(null)
    setAgentStates({
      market_size: 'idle',
      requirements: 'idle',
      tam_data: 'idle'
    })
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Business Starter</h1>
        <p>Research your business idea with AI-powered market analysis</p>
      </header>

      {!session ? (
        <Auth supabase={supabase} />
      ) : (
        <>
          <div className="user-info">
            <span>Signed in as: {session.user.email}</span>
            <button className="btn btn-secondary" onClick={handleSignOut}>
              Sign Out
            </button>
          </div>

          <ResearchForm 
            onResearch={handleResearch} 
            agentStates={agentStates}
            startRecording={startRecording}
            stopRecording={stopRecording}
          />

          {(isResearching || queryAnalysis) && (
            <QueryAnalysisCard 
              analysis={queryAnalysis} 
              isLoading={isResearching}
            />
          )}

          {researchData && !isResearching && (
            <ResearchResults 
              data={researchData}
              startRecording={startRecording}
              stopRecording={stopRecording}
            />
          )}
        </>
      )}
    </div>
  )
}

export default App