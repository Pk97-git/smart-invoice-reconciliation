"use client"

import { useState, useEffect } from "react"
import { Button } from "../../components/ui/button"
import { Card } from "../../components/ui/card"
import { Play, RefreshCw, CheckCircle, XCircle, AlertCircle } from "lucide-react"

interface EvaluationMetrics {
  total_invoices: number
  exact_match_rate: number
  field_accuracy: {
    vendor_name: number
    invoice_date: number
    total_amount: number
    po_number: number
  }
  average_cer: {
    vendor_name: number
    invoice_date: number
    po_number: number
  }
}

interface EvaluationData {
  timestamp: string
  metrics: EvaluationMetrics
  results: any[]
}

export default function EvaluationPage() {
  const [data, setData] = useState<EvaluationData | null>(null)
  const [loading, setLoading] = useState(false)
  const [running, setRunning] = useState(false)
  const [sampleSize, setSampleSize] = useState(10)

  const loadResults = async () => {
    setLoading(true)
    try {
      const response = await fetch('http://localhost:8001/api/evaluation/results')
      if (response.ok) {
        const results = await response.json()
        setData(results)
      }
    } catch (error) {
      console.error("Failed to load evaluation results", error)
    } finally {
      setLoading(false)
    }
  }

  const runEvaluation = async () => {
    setRunning(true)
    try {
      const response = await fetch(`http://localhost:8001/api/evaluation/run?sample_size=${sampleSize}`, {
        method: 'POST'
      })
      
      if (response.ok) {
        // Poll for results every 5 seconds
        const pollInterval = setInterval(async () => {
          const statusResponse = await fetch('http://localhost:8001/api/evaluation/status')
          if (statusResponse.ok) {
            const status = await statusResponse.json()
            if (status.exists) {
              clearInterval(pollInterval)
              await loadResults()
              setRunning(false)
            }
          }
        }, 5000)
        
        // Stop polling after 5 minutes
        setTimeout(() => {
          clearInterval(pollInterval)
          setRunning(false)
        }, 300000)
      }
    } catch (error) {
      console.error("Failed to run evaluation", error)
      setRunning(false)
    }
  }

  useEffect(() => {
    loadResults()
  }, [])

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 80) return "text-green-600"
    if (accuracy >= 60) return "text-yellow-600"
    return "text-red-600"
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Evaluation Dashboard</h1>
          <p className="text-gray-500 mt-1">Measure extraction accuracy against ground truth</p>
        </div>
        <div className="flex items-center space-x-3">
          <input
            type="number"
            value={sampleSize}
            onChange={(e) => setSampleSize(parseInt(e.target.value))}
            className="w-20 px-3 py-2 border border-gray-300 rounded-lg"
            min="1"
            max="377"
          />
          <Button onClick={runEvaluation} disabled={running}>
            {running ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Run Evaluation
              </>
            )}
          </Button>
          <Button variant="outline" onClick={loadResults} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {data ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="p-6">
              <div className="text-sm text-gray-500 mb-1">Total Invoices</div>
              <div className="text-3xl font-bold text-gray-900">{data.metrics.total_invoices}</div>
            </Card>
            <Card className="p-6">
              <div className="text-sm text-gray-500 mb-1">Exact Match Rate</div>
              <div className={`text-3xl font-bold ${getAccuracyColor(data.metrics.exact_match_rate)}`}>
                {data.metrics.exact_match_rate.toFixed(1)}%
              </div>
            </Card>
            <Card className="p-6">
              <div className="text-sm text-gray-500 mb-1">Avg Vendor Accuracy</div>
              <div className={`text-3xl font-bold ${getAccuracyColor(data.metrics.field_accuracy.vendor_name)}`}>
                {data.metrics.field_accuracy.vendor_name.toFixed(1)}%
              </div>
            </Card>
            <Card className="p-6">
              <div className="text-sm text-gray-500 mb-1">Avg Amount Accuracy</div>
              <div className={`text-3xl font-bold ${getAccuracyColor(data.metrics.field_accuracy.total_amount)}`}>
                {data.metrics.field_accuracy.total_amount.toFixed(1)}%
              </div>
            </Card>
          </div>

          {/* Field Accuracy */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Field-Level Accuracy</h2>
            <div className="space-y-4">
              {Object.entries(data.metrics.field_accuracy).map(([field, accuracy]) => (
                <div key={field}>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm font-medium text-gray-700 capitalize">
                      {field.replace('_', ' ')}
                    </span>
                    <span className={`text-sm font-semibold ${getAccuracyColor(accuracy)}`}>
                      {accuracy.toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${
                        accuracy >= 80 ? 'bg-green-600' : accuracy >= 60 ? 'bg-yellow-600' : 'bg-red-600'
                      }`}
                      style={{ width: `${accuracy}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Character Error Rate */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Character Error Rate (Lower is Better)</h2>
            <div className="grid grid-cols-3 gap-4">
              {Object.entries(data.metrics.average_cer).map(([field, cer]) => (
                <div key={field} className="text-center">
                  <div className="text-2xl font-bold text-gray-900">{(cer * 100).toFixed(1)}%</div>
                  <div className="text-sm text-gray-500 capitalize">{field.replace('_', ' ')}</div>
                </div>
              ))}
            </div>
          </Card>

          {/* Recent Results */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Sample Results</h2>
            <div className="space-y-3">
              {data.results.slice(0, 5).map((result, idx) => {
                const comparison = result.comparison
                const matches = Object.values(comparison).filter((c: any) => c.match).length
                return (
                  <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      {matches === 4 ? (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      ) : matches >= 2 ? (
                        <AlertCircle className="w-5 h-5 text-yellow-600" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-600" />
                      )}
                      <span className="text-sm font-medium">{result.image_file.split('/').pop()}</span>
                    </div>
                    <div className="text-sm text-gray-600">{matches}/4 fields matched</div>
                  </div>
                )
              })}
            </div>
          </Card>

          {/* Timestamp */}
          <div className="text-sm text-gray-500 text-center">
            Last evaluation: {new Date(data.timestamp).toLocaleString()}
          </div>
        </>
      ) : (
        <Card className="p-12 text-center">
          <div className="text-gray-400 mb-4">
            <AlertCircle className="w-16 h-16 mx-auto mb-4" />
            <p className="text-lg">No evaluation results yet</p>
            <p className="text-sm mt-2">Click "Run Evaluation" to start</p>
          </div>
        </Card>
      )}
    </div>
  )
}
