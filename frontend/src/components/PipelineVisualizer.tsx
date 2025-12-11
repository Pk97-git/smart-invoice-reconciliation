import { useState } from "react"
import { CheckCircle, Circle, AlertTriangle, FileText, Eye, Brain, ShieldCheck, ChevronRight, X, Image as ImageIcon } from "lucide-react"

interface PipelineVisualizerProps {
  metadata: {
    ocr_text_preview?: string
    preprocessed_path?: string
    validation_summary?: {
      po_match: boolean
      arithmetic_check: boolean
      vendor_match: boolean
      confidence_score: number
      flags: string[]
    }
  }
  validationFlags: string[]
  status: string
  extractionData?: any
}

export function PipelineVisualizer({ metadata, validationFlags, status, extractionData }: PipelineVisualizerProps) {
  const [selectedStep, setSelectedStep] = useState<string | null>(null)

  // Helper to get image URL from path
  const getImageUrl = (path?: string) => {
    if (!path) return null
    // Assuming backend serves uploads at /uploads
    // Path might be absolute or relative, extract filename
    const filename = path.split(/[\\/]/).pop()
    return `http://localhost:8001/uploads/${filename}`
  }

  const steps = [
    {
      id: 'ingestion',
      label: 'Ingestion & Preprocessing',
      icon: FileText,
      status: metadata?.preprocessed_path ? 'completed' : 'pending',
      details: metadata?.preprocessed_path ? 'Image deskewed & denoised' : 'Waiting...',
      content: (
        <div className="space-y-4">
          <div className="flex items-center text-sm text-green-700 bg-green-50 p-3 rounded-lg">
            <CheckCircle className="w-4 h-4 mr-2" />
            Image successfully preprocessed
          </div>
          
          {metadata?.preprocessed_path && (
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="bg-gray-50 px-3 py-2 border-b border-gray-200 text-xs font-medium text-gray-500 flex items-center">
                <ImageIcon className="w-3 h-3 mr-2" />
                Processed Image Preview
              </div>
              <div className="aspect-[3/4] relative bg-gray-100">
                 {/* Use standard img tag for simplicity with external URL */}
                 <img 
                   src={getImageUrl(metadata.preprocessed_path) || ''} 
                   alt="Preprocessed Invoice" 
                   className="w-full h-full object-contain"
                 />
              </div>
            </div>
          )}

          <div className="text-xs text-gray-500 font-mono bg-gray-50 p-2 rounded border border-gray-200">
            Path: {metadata?.preprocessed_path || 'N/A'}
          </div>
        </div>
      )
    },
    {
      id: 'ocr',
      label: 'Hybrid OCR',
      icon: Eye,
      status: metadata?.ocr_text_preview ? 'completed' : 'pending',
      details: metadata?.ocr_text_preview ? 'Text layer extracted' : 'Waiting...',
      content: (
        <div>
          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Raw Text Layer (Tesseract)</h4>
          <div className="bg-gray-900 text-gray-100 rounded-lg p-4 text-xs font-mono h-64 overflow-y-auto whitespace-pre-wrap">
            {metadata?.ocr_text_preview || "No OCR text available"}
          </div>
        </div>
      )
    },
    {
      id: 'ai',
      label: 'Gemini Extraction',
      icon: Brain,
      status: status === 'COMPLETED' || status === 'REVIEW_REQUIRED' ? 'completed' : 'pending',
      details: 'Structured data extracted',
      content: (
        <div className="space-y-3">
          <div className="flex items-center text-sm text-blue-700 bg-blue-50 p-3 rounded-lg">
            <Brain className="w-4 h-4 mr-2" />
            AI Extraction Complete
          </div>
          
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Extracted Data</h4>
            
            {extractionData ? (
              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden text-sm">
                {/* Header Details */}
                <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 border-b border-gray-200">
                  <div>
                    <span className="text-gray-500 text-xs block">Vendor</span>
                    <span className="font-medium text-gray-900">{extractionData.vendor_name || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 text-xs block">Invoice #</span>
                    <span className="font-medium text-gray-900">{extractionData.invoice_number || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 text-xs block">Date</span>
                    <span className="font-medium text-gray-900">{extractionData.date || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 text-xs block">Total Amount</span>
                    <span className="font-medium text-gray-900">
                      {extractionData.currency} {extractionData.total_amount?.toFixed(2)}
                    </span>
                  </div>
                  {extractionData.po_number && (
                    <div className="col-span-2">
                      <span className="text-gray-500 text-xs block">PO Number</span>
                      <span className="font-medium text-blue-600">{extractionData.po_number}</span>
                    </div>
                  )}
                </div>

                {/* Line Items Table */}
                {extractionData.line_items && extractionData.line_items.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gray-100 text-xs text-gray-500 uppercase">
                          <th className="p-2 border-b border-gray-200">Description</th>
                          <th className="p-2 border-b border-gray-200 text-right">Qty</th>
                          <th className="p-2 border-b border-gray-200 text-right">Price</th>
                          <th className="p-2 border-b border-gray-200 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs">
                        {extractionData.line_items.map((item: any, idx: number) => (
                          <tr key={idx} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                            <td className="p-2 text-gray-900 max-w-[200px] truncate" title={item.description}>
                              {item.description}
                            </td>
                            <td className="p-2 text-gray-600 text-right">{item.quantity}</td>
                            <td className="p-2 text-gray-600 text-right">{item.unit_price?.toFixed(2)}</td>
                            <td className="p-2 text-gray-900 font-medium text-right">{item.total?.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-gray-400 text-xs italic p-4 text-center border border-gray-200 rounded-lg border-dashed">
                No structured data available
              </div>
            )}
          </div>
        </div>
      )
    },
    {
      id: 'validation',
      label: 'Enterprise Validation',
      icon: ShieldCheck,
      status: metadata?.validation_summary ? 'completed' : 'pending',
      details: metadata?.validation_summary ? `${metadata.validation_summary.flags.length} flags found` : 'Waiting...',
      content: (
        <div className="space-y-4">
           {metadata?.validation_summary && (
            <>
              <div className="grid grid-cols-1 gap-2">
                <ValidationItem 
                  label="PO Matching (3-Way Match)" 
                  passed={metadata.validation_summary.po_match} 
                />
                <ValidationItem 
                  label="Arithmetic Check (Sum of Lines)" 
                  passed={metadata.validation_summary.arithmetic_check} 
                />
                <ValidationItem 
                  label="Vendor Fuzzy Match" 
                  passed={metadata.validation_summary.vendor_match} 
                />
              </div>
              
              {validationFlags.length > 0 ? (
                <div className="mt-3 p-3 bg-red-50 border border-red-100 rounded-lg">
                  <h5 className="text-xs font-bold text-red-800 uppercase mb-2 flex items-center">
                    <AlertTriangle className="w-3 h-3 mr-1" /> Validation Flags
                  </h5>
                  <ul className="space-y-1">
                    {validationFlags.map((flag, i) => (
                      <li key={i} className="text-xs text-red-700 flex items-start">
                        <span className="mr-2">•</span> {flag}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="mt-3 p-3 bg-green-50 border border-green-100 rounded-lg text-xs text-green-700 flex items-center">
                  <CheckCircle className="w-3 h-3 mr-2" /> No validation flags found. 100% Clean.
                </div>
              )}
            </>
           )}
        </div>
      )
    }
  ]

  const activeStep = steps.find(s => s.id === selectedStep)

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6 shadow-sm">
      <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center justify-between">
        Processing Pipeline
        <span className="text-xs font-normal text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
          Enterprise Mode
        </span>
      </h3>
      
      <div className="relative mb-8">
        {/* Connector Line */}
        <div className="absolute top-8 left-10 right-10 h-0.5 bg-gray-100 -z-10" />
        
        <div className="grid grid-cols-4 gap-4">
          {steps.map((step, index) => {
            const Icon = step.icon
            const isCompleted = step.status === 'completed'
            const isSelected = selectedStep === step.id
            
            return (
              <button 
                key={step.id} 
                onClick={() => setSelectedStep(step.id)}
                className={`flex flex-col items-center text-center group focus:outline-none transition-all duration-200 ${isSelected ? 'scale-105' : ''}`}
              >
                <div className={`
                  w-16 h-16 rounded-full flex items-center justify-center mb-3 border-4 transition-colors duration-200
                  ${isCompleted 
                    ? 'bg-green-50 border-green-100 text-green-600 group-hover:border-green-200' 
                    : 'bg-gray-50 border-gray-100 text-gray-400 group-hover:border-gray-200'}
                  ${isSelected ? 'ring-2 ring-offset-2 ring-blue-500 border-transparent' : ''}
                `}>
                  <Icon className="w-6 h-6" />
                </div>
                <div className={`text-sm font-medium ${isSelected ? 'text-blue-600' : 'text-gray-900'}`}>
                  {step.label}
                </div>
                <div className="text-xs text-gray-500 mt-1 max-w-[120px] truncate">{step.details}</div>
                
                {isSelected && (
                  <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[8px] border-b-gray-50 mt-2 absolute bottom-[-32px]" />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Detailed View Panel */}
      {selectedStep && activeStep && (
        <div className="bg-gray-50 rounded-xl border border-gray-200 p-6 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between mb-4 border-b border-gray-200 pb-4">
            <h4 className="font-semibold text-gray-900 flex items-center">
              <activeStep.icon className="w-5 h-5 mr-2 text-gray-500" />
              {activeStep.label} Details
            </h4>
            <button 
              onClick={() => setSelectedStep(null)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          {activeStep.content}
        </div>
      )}
      
      {!selectedStep && (
        <div className="text-center text-sm text-gray-400 italic py-4 bg-gray-50 rounded-lg border border-dashed border-gray-200">
          Click on any step above to view detailed results
        </div>
      )}
    </div>
  )
}

function ValidationItem({ label, passed }: { label: string, passed: boolean }) {
  return (
    <div className="flex items-center justify-between text-sm p-3 bg-white rounded-lg border border-gray-100 shadow-sm">
      <span className="text-gray-700 font-medium">{label}</span>
      {passed ? (
        <span className="flex items-center text-green-600 text-xs font-bold bg-green-50 px-2 py-1 rounded-full">
          <CheckCircle className="w-3 h-3 mr-1" /> PASSED
        </span>
      ) : (
        <span className="flex items-center text-amber-600 text-xs font-bold bg-amber-50 px-2 py-1 rounded-full">
          <AlertTriangle className="w-3 h-3 mr-1" /> CHECK
        </span>
      )}
    </div>
  )
}
