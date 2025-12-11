import { FileText } from "lucide-react"
import Link from "next/link"

export function Navbar() {
  return (
    <nav className="border-b border-gray-200 bg-white/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2 group">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center group-hover:bg-indigo-700 transition-colors">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900 tracking-tight">
                S3RA <span className="text-indigo-600">Agent</span>
              </span>
            </Link>
          </div>
          
          <div className="flex items-center space-x-4">
            <Link 
              href="/history" 
              className="text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors"
            >
              History
            </Link>
            <Link 
              href="/evaluation" 
              className="text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors"
            >
              Evaluation
            </Link>
            <div className="h-4 w-px bg-gray-200" />
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                PK
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}
