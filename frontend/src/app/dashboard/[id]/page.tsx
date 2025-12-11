"use client"

import { useEffect, useState } from "react"
import { Button } from "../../../components/ui/button"
import { ExtractionForm, InvoiceData } from "../../../components/ExtractionForm"
import { ScoreCard } from "../../../components/ScoreCard"
import { ArrowLeft, Download, Share2, CheckCircle, XCircle, AlertCircle } from "lucide-react"
import Link from "next/link"
import { getInvoice, updateInvoiceData } from "../../../lib/api"

import { PipelineVisualizer } from "../../../components/PipelineVisualizer"

interface DashboardData {
  id: number
  filename: string
  status: string
  extraction: InvoiceData
  confidence_score: number
  imageUrl?: string
  validation_flags?: string[]
  processing_metadata?: any
  reconciliation?: {
    status: 'MATCH' | 'REVIEW_REQUIRED'
    confidence_score: number
    reasons: string[]
  }
}

export default function DashboardPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [evaluationResult, setEvaluationResult] = useState<any>(null)
  const [evaluating, setEvaluating] = useState(false)

  useEffect(() => {
    const loadData = async () => {
      try {
        const invoice = await getInvoice(params.id)
        setData(invoice)
        setLoading(false)
      } catch (e) {
        console.error("Failed to fetch invoice data", e)
        setLoading(false)
      }
    }
    loadData()
  }, [params.id])

  // Poll for updates if still processing
  useEffect(() => {
    if (!data) return
    
    const isProcessing = data.status === 'PROCESSING' || data.status === 'UPLOADED'
    if (!isProcessing) return

    const pollInterval = setInterval(async () => {
      try {
        const updated = await getInvoice(params.id)
        setData(updated)
        
        // Stop polling if no longer processing
        if (updated.status !== 'PROCESSING' && updated.status !== 'UPLOADED') {
          clearInterval(pollInterval)
        }
      } catch (e) {
        console.error("Polling error", e)
      }
    }, 3000) // Poll every 3 seconds

    return () => clearInterval(pollInterval)
  }, [data, params.id])

  const handleEvaluate = async () => {
    setEvaluating(true)
    try {
      const response = await fetch(`http://localhost:8001/api/invoices/${params.id}/evaluate`)
      const result = await response.json()
      setEvaluationResult(result)
    } catch (e) {
      console.error('Evaluation failed:', e)
      // Show friendly error instead of crashing
      setEvaluationResult({
        error: "Ground Truth not found for this invoice. Evaluation skipped."
      })
    } finally {
      setEvaluating(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Loading invoice data...</p>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Invoice not found</p>
          <Link href="/">
            <Button variant="outline">Back to Upload</Button>
          </Link>
        </div>
      </div>
    )
  }

  const getStatus = (status: string) => {
    if (status === 'APPROVED' || status === 'MATCH') return 'match'
    if (status === 'REJECTED') return 'reject'
    return 'review'
  }

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col space-y-4">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <h1 className="text-xl font-semibold text-gray-900">
            {data.filename}
          </h1>
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium 
            ${data.status === 'APPROVED' ? 'bg-green-100 text-green-800' : 
              data.status === 'REVIEW_REQUIRED' ? 'bg-amber-100 text-amber-800' : 
              'bg-blue-100 text-blue-800'}`}>
            {data.status}
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={handleEvaluate}
            disabled={evaluating}
          >
            {evaluating ? 'Evaluating...' : 'Evaluate'}
          </Button>
          <Button variant="outline" size="sm">
            <Share2 className="w-4 h-4 mr-2" />
            Share
          </Button>
          <Button variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            Export JSON
          </Button>
          <Button>Approve Match</Button>
        </div>
      </div>

      {/* Main Split View */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-0">
        {/* Left Panel: Document Viewer */}
        <div className="bg-gray-900 rounded-xl overflow-hidden flex flex-col h-full">
          <div className="p-3 bg-gray-800 flex justify-between items-center">
            <span className="text-gray-400 text-xs">Original Document</span>
            <div className="flex space-x-2">
              <div className="w-20 h-1.5 bg-gray-700 rounded-full" />
            </div>
          </div>
          <div className="flex-1 flex items-center justify-center bg-gray-900 relative overflow-auto">
            {data.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img 
                src={`http://localhost:8001${data.imageUrl}`}
                alt="Uploaded Invoice" 
                className="max-w-full max-h-full object-contain"
              />
            ) : (
              <div className="text-center">
                <div className="w-16 h-20 border-2 border-gray-700 rounded mx-auto mb-4 flex items-center justify-center">
                  <span className="text-gray-700 font-bold">PDF</span>
                </div>
                <p className="text-gray-500 text-sm">No Image Available</p>
              </div>
            )}
          </div>
        </div>

        {/* Enterprise Pipeline Visualizer */}
        {data && (
          <PipelineVisualizer 
            metadata={data.processing_metadata || {}} 
            validationFlags={data.validation_flags || []}
            status={data.status}
            extractionData={data.extraction}
          />
        )}

        {/* Evaluation Results Card */}
        {evaluationResult && (
          <div className="bg-white rounded-xl border border-gray-200 p-6 mt-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Evaluation Results</h3>
            
            {evaluationResult.has_ground_truth ? (
              <div className="space-y-4">
                {/* Overall Score */}
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Overall Match</span>
                  <span className="text-2xl font-bold text-indigo-600">
                    {evaluationResult.matches}/4 fields
                  </span>
                </div>

                {/* Field-by-Field Results */}
                <div className="grid grid-cols-2 gap-3">
                  {Object.entries(evaluationResult.comparison).map(([field, result]: [string, any]) => (
                    <div key={field} className={`p-3 rounded-lg border ${result.match ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-gray-700 capitalize">
                          {field.replace('_', ' ')}
                        </span>
                        {result.match ? (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-600" />
                        )}
                      </div>
                      {result.cer !== undefined && (
                        <div className="text-xs text-gray-500">
                          Similarity: {((1 - result.cer) * 100).toFixed(1)}%
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Ground Truth vs Extracted */}
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">Comparison Details</h4>
                  <div className="space-y-2 text-sm">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="text-gray-500">Extracted:</div>
                      <div className="text-gray-500">Ground Truth:</div>
                    </div>
                    {Object.entries(evaluationResult.comparison).map(([field, result]: [string, any]) => (
                      <div key={field} className="grid grid-cols-2 gap-2 text-xs">
                        <div className="font-mono bg-gray-50 p-2 rounded">
                          {result.extracted || 'N/A'}
                        </div>
                        <div className="font-mono bg-gray-50 p-2 rounded">
                          {result.ground_truth || 'N/A'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <AlertCircle className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                <p>{evaluationResult.message || 'No ground truth available for this invoice'}</p>
              </div>
            )}
          </div>
        )}

        {/* Right Panel: Extraction & Validation */}
        <div className="flex flex-col space-y-4 min-h-0 overflow-hidden">
          {(data.status === 'PROCESSING' || data.status === 'UPLOADED') && !data.extraction ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Processing Invoice...</h3>
              <p className="text-gray-500">Our AI is extracting data from your document. This usually takes 10-30 seconds.</p>
              <p className="text-sm text-gray-400 mt-2">Status: {data.status}</p>
            </div>
          ) : (
            <>
              <ScoreCard 
                score={data.confidence_score || 0} 
                status={getStatus(data.status)}
                reasons={[]} 
              />
              <ExtractionForm 
              initialData={data.extraction} 
              isEditable={true}
              onSave={async (newData) => {
                try {
                  await updateInvoiceData(params.id, newData)
                  // Refresh data to show updated status/flags
                  const updated = await getInvoice(params.id)
                  setData(updated)
                } catch (e) {
                  console.error("Failed to save", e)
                  alert("Failed to save changes")
                }
              }}
            />
            </>
          )}
        </div>
      </div>
    </div>
  )
}
