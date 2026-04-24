import { AgentStates } from '../App'

interface AgentStatusCardProps {
  agentStates: AgentStates
}

export default function AgentStatus({ agentStates }: AgentStatusCardProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'running': return '○'
      case 'completed': return '✓'
      case 'error': return '✗'
      default: return '○'
    }
  }

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'running': return 'running'
      case 'completed': return 'completed'
      case 'error': return 'error'
      default: return 'idle'
    }
  }

  const agents = [
    { key: 'market_size', label: 'Market Analysis', icon: '📊' },
    { key: 'requirements', label: 'Requirements', icon: '💰' },
    { key: 'tam_data', label: 'TAM / SAM / SOM', icon: '📈' }
  ]

  return (
    <div className="agent-status-container">
      <div className="agent-status-header">
        <span>Research Agents</span>
      </div>
      <div className="agent-cards">
        {agents.map(agent => (
          <div key={agent.key} className={`agent-card ${getStatusClass(agentStates[agent.key as keyof AgentStates])}`}>
            <span className="agent-icon">{agent.icon}</span>
            <span className="agent-label">{agent.label}</span>
            <span className="agent-status">{getStatusIcon(agentStates[agent.key as keyof AgentStates])}</span>
          </div>
        ))}
      </div>
    </div>
  )
}