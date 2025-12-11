"use client"

import { useState } from "react"
import { UploadZone } from "../components/UploadZone"
import { ProcessingStatus, ProcessStep } from "../components/ProcessingStatus"
import { useRouter } from "next/navigation"
import { uploadInvoice } from "../lib/api"

export default function Home() {
  const router = useRouter()
  const [isProcessing, setIsProcessing] = useState(false)
  const [processStep, setProcessStep] = useState<ProcessStep>('uploading')

  const handleFileSelect = async (file: File) => {
    setIsProcessing(true)
    setProcessStep('uploading')

    try {
      // 1. Upload & Process
      setProcessStep('extracting')
      const data = await uploadInvoice(file)
      
      setProcessStep('reconciling')
      
      // Convert file to base64 for display
      const reader = new FileReader()
      reader.onload = () => {
        const base64Image = reader.result as string
        // Store data for dashboard to read
        localStorage.setItem('invoice_data', JSON.stringify({
          ...data,
          imageUrl: base64Image
        }))
      }
      reader.readAsDataURL(file)
      
      setProcessStep('completed')
      
      // Navigate to dashboard
      setTimeout(() => {
        if (data.invoice_id) {
          router.push(`/dashboard/${data.invoice_id}`)
        } else {
          // Fallback if ID is missing (shouldn't happen with new backend)
          console.error("No invoice ID returned")
          router.push('/history')
        }
      }, 500)
      
    } catch (error) {
      console.error("Upload failed", error)
      alert("Upload failed. Please try again.")
      setIsProcessing(false)
      setProcessStep('uploading')
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] space-y-12">
      <div className="text-center space-y-4 max-w-2xl">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
          Smart Invoice Reconciliation
        </h1>
        <p className="text-lg text-gray-600">
          Upload your invoices and let our AI agent handle the 3-way matching against POs and GRNs instantly.
        </p>
      </div>

      <div className="w-full max-w-xl">
        {!isProcessing ? (
          <UploadZone 
            onFileSelect={handleFileSelect} 
            isProcessing={isProcessing} 
          />
        ) : (
          <ProcessingStatus currentStep={processStep} />
        )}
      </div>

      {!isProcessing && (
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-3 text-center w-full max-w-4xl mt-12">
          <div className="p-6 bg-white rounded-xl border border-gray-100 shadow-sm">
            <div className="text-3xl font-bold text-indigo-600 mb-2">98%</div>
            <div className="text-sm text-gray-600">Extraction Accuracy</div>
          </div>
          <div className="p-6 bg-white rounded-xl border border-gray-100 shadow-sm">
            <div className="text-3xl font-bold text-indigo-600 mb-2">&lt; 2m</div>
            <div className="text-sm text-gray-600">Processing Time</div>
          </div>
          <div className="p-6 bg-white rounded-xl border border-gray-100 shadow-sm">
            <div className="text-3xl font-bold text-indigo-600 mb-2">50%</div>
            <div className="text-sm text-gray-600">STP Target</div>
          </div>
        </div>
      )}
    </div>
  )
}
