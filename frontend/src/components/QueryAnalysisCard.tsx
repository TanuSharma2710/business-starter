import { QueryAnalysis } from '../App'

interface QueryAnalysisCardProps {
  analysis: QueryAnalysis | null
  isLoading: boolean
}

export default function QueryAnalysisCard({ analysis, isLoading }: QueryAnalysisCardProps) {
  if (isLoading) {
    return (
      <div className="query-analysis-card loading">
        <div className="analysis-spinner"></div>
        <p>Analyzing your idea...</p>
      </div>
    )
  }

  if (!analysis) return null

  return (
    <div className="query-analysis-card">
      <div className="analysis-header">
        <span className="check-icon">✓</span>
        <h2>We understand your business</h2>
      </div>
      
      <p className="understood-business">{analysis.understood_business}</p>
      
      <div className="analysis-details">
        <div className="detail-item">
          <span className="label">Industry</span>
          <span className="value">{analysis.industry}</span>
        </div>
        <div className="detail-item">
          <span className="label">Target Market</span>
          <span className="value">{analysis.target_market}</span>
        </div>
        <div className="detail-item">
          <span className="label">Type</span>
          <span className="value">{analysis.business_type}</span>
        </div>
      </div>

      {analysis.key_aspects && analysis.key_aspects.length > 0 && (
        <div className="key-aspects">
          <span className="label">Key Aspects</span>
          <div className="aspects-list">
            {analysis.key_aspects.map((aspect, index) => (
              <span key={index} className="aspect-tag">{aspect}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}