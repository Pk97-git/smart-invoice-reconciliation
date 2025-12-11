"use client"

import { useEffect, useState } from "react"
import { fetchInvoices } from "../../lib/api"
import { Button } from "../../components/ui/button"
import Link from "next/link"
import { FileText, ArrowRight, CheckCircle, Clock, AlertTriangle } from "lucide-react"

interface Invoice {
  id: number
  filename: string
  status: string
  created_at: string
  extracted_data?: {
    total_amount?: number
    currency?: string
    vendor_name?: string
  }
}

export default function HistoryPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await fetchInvoices()
        setInvoices(data)
      } catch (e) {
        console.error("Failed to fetch history", e)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Invoice History</h1>
          <p className="text-gray-500 mt-2">View and manage your processed documents.</p>
        </div>
        <Link href="/">
          <Button>Upload New</Button>
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-200">
            <tr>
              <th className="px-6 py-4">Document</th>
              <th className="px-6 py-4">Vendor</th>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Amount</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-gray-500">Loading history...</td>
              </tr>
            ) : invoices.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-gray-500">No invoices found.</td>
              </tr>
            ) : (
              invoices.map((invoice) => (
                <tr key={invoice.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-gray-900 flex items-center">
                    <FileText className="w-4 h-4 mr-3 text-gray-400" />
                    {invoice.filename}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {invoice.extracted_data?.vendor_name || "-"}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {new Date(invoice.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                      ${invoice.status === 'APPROVED' ? 'bg-green-100 text-green-800' : 
                        invoice.status === 'REVIEW_REQUIRED' ? 'bg-amber-100 text-amber-800' : 
                        invoice.status === 'PROCESSING' ? 'bg-blue-100 text-blue-800' :
                        'bg-gray-100 text-gray-800'}`}>
                      {invoice.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-medium text-gray-900">
                    {invoice.extracted_data?.total_amount 
                      ? `${invoice.extracted_data.currency || '$'} ${invoice.extracted_data.total_amount.toFixed(2)}` 
                      : "-"}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link href={`/dashboard/${invoice.id}`}>
                      <Button variant="ghost" size="sm">
                        View
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
