"use client"

import { Loader2, CheckCircle2, Circle } from "lucide-react"
import { cn } from "../lib/utils"

export type ProcessStep = 'uploading' | 'extracting' | 'reconciling' | 'completed'

interface ProcessingStatusProps {
  currentStep: ProcessStep
}

export function ProcessingStatus({ currentStep }: ProcessingStatusProps) {
  const steps = [
    { id: 'uploading', label: 'Uploading File' },
    { id: 'extracting', label: 'AI Extraction' },
    { id: 'reconciling', label: '3-Way Match' },
  ]

  const getStepStatus = (stepId: string) => {
    if (currentStep === 'completed') return 'completed'
    if (currentStep === stepId) return 'active'
    
    const stepOrder = ['uploading', 'extracting', 'reconciling']
    const currentIndex = stepOrder.indexOf(currentStep)
    const stepIndex = stepOrder.indexOf(stepId)
    
    return stepIndex < currentIndex ? 'completed' : 'pending'
  }

  return (
    <div className="w-full max-w-xl mx-auto mt-8 p-6 bg-white rounded-xl border border-gray-200 shadow-sm">
      <h3 className="text-lg font-semibold text-gray-900 mb-6 text-center">
        Processing Invoice...
      </h3>
      
      <div className="space-y-6">
        {steps.map((step, index) => {
          const status = getStepStatus(step.id)
          
          return (
            <div key={step.id} className="flex items-center relative">
              {/* Connector Line */}
              {index < steps.length - 1 && (
                <div className={cn(
                  "absolute left-3 top-8 w-0.5 h-full -ml-px",
                  status === 'completed' ? "bg-indigo-600" : "bg-gray-200"
                )} />
              )}

              <div className="flex items-center w-full">
                <div className={cn(
                  "flex items-center justify-center w-6 h-6 rounded-full border-2 z-10 bg-white",
                  status === 'completed' ? "border-indigo-600 text-indigo-600" :
                  status === 'active' ? "border-indigo-600 text-indigo-600" :
                  "border-gray-300 text-gray-300"
                )}>
                  {status === 'completed' ? (
                    <CheckCircle2 className="w-4 h-4 fill-indigo-50" />
                  ) : status === 'active' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Circle className="w-4 h-4" />
                  )}
                </div>
                
                <span className={cn(
                  "ml-4 text-sm font-medium",
                  status === 'active' ? "text-indigo-600" :
                  status === 'completed' ? "text-gray-900" :
                  "text-gray-500"
                )}>
                  {step.label}
                </span>
                
                {status === 'active' && (
                  <span className="ml-auto text-xs text-indigo-600 font-medium animate-pulse">
                    Processing...
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
