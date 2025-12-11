import { CheckCircle, AlertTriangle, XCircle } from "lucide-react"
import { cn } from "../lib/utils"

interface ScoreCardProps {
  score: number
  status: 'match' | 'review' | 'reject'
  reasons?: string[]
}

export function ScoreCard({ score, status, reasons = [] }: ScoreCardProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex flex-col space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
        <div className={cn(
          "w-12 h-12 rounded-full flex items-center justify-center",
          status === 'match' ? "bg-green-100 text-green-600" :
          status === 'review' ? "bg-amber-100 text-amber-600" :
          "bg-red-100 text-red-600"
        )}>
          {status === 'match' ? <CheckCircle className="w-6 h-6" /> :
           status === 'review' ? <AlertTriangle className="w-6 h-6" /> :
           <XCircle className="w-6 h-6" />}
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500">Confidence Score</p>
          <div className="flex items-baseline space-x-2">
            <span className={cn(
              "text-2xl font-bold",
              status === 'match' ? "text-green-700" :
              status === 'review' ? "text-amber-700" :
              "text-red-700"
            )}>
              {score}%
            </span>
            <span className={cn(
              "text-xs font-medium px-2 py-0.5 rounded-full",
              status === 'match' ? "bg-green-100 text-green-700" :
              status === 'review' ? "bg-amber-100 text-amber-700" :
              "bg-red-100 text-red-700"
            )}>
              {status === 'match' ? "Auto-Match" : 
               status === 'review' ? "Needs Review" : 
               "Rejected"}
            </span>
          </div>
        </div>
      </div>
      </div>
      
      {reasons.length > 0 && (
        <div className="text-sm text-gray-500 border-t pt-3">
          {reasons.map((reason, idx) => (
            <p key={idx} className="flex items-center">
              <span className={cn(
                "w-1.5 h-1.5 rounded-full mr-2",
                reason.includes("OK") ? "bg-green-500" : "bg-amber-500"
              )} />
              {reason}
            </p>
          ))}
        </div>
      )}
    </div>
  )
}
