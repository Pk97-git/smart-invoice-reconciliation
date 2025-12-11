import { useState, useEffect } from "react"
import { Input } from "./ui/input"
import { Label } from "./ui/label"
import { Button } from "./ui/button"
import { Pencil, Check, X, Save } from "lucide-react"

// Mock data type
export interface InvoiceData {
  invoice_number: string
  date: string
  vendor_name: string
  total_amount: number
  currency: string
  po_number?: string
  line_items: Array<{
    description: string
    quantity: number
    unit_price: number
    total: number
  }>
}

interface ExtractionFormProps {
  initialData?: InvoiceData
  isEditable?: boolean
  onSave?: (data: InvoiceData) => Promise<void>
}

export function ExtractionForm({ initialData, isEditable = false, onSave }: ExtractionFormProps) {
  const [data, setData] = useState<InvoiceData | undefined>(initialData)
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setData(initialData)
  }, [initialData])

  if (!data) return <div className="p-4 text-gray-500">No data available</div>

  const handleChange = (field: keyof InvoiceData, value: any) => {
    setData(prev => prev ? ({ ...prev, [field]: value }) : undefined)
  }

  const handleLineItemChange = (index: number, field: string, value: any) => {
    if (!data) return
    const newLineItems = [...data.line_items]
    newLineItems[index] = { ...newLineItems[index], [field]: value }
    setData({ ...data, line_items: newLineItems })
  }

  const handleSave = async () => {
    if (!onSave || !data) return
    setSaving(true)
    try {
      await onSave(data)
      setIsEditing(false)
    } catch (e) {
      console.error("Save failed", e)
      alert("Failed to save changes")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden h-full flex flex-col">
      <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
        <h3 className="font-semibold text-gray-900">Extracted Data</h3>
        {isEditable && (
          isEditing ? (
            <div className="flex space-x-2">
              <Button size="sm" variant="ghost" onClick={() => setIsEditing(false)} disabled={saving}>
                <X className="w-4 h-4 mr-1" /> Cancel
              </Button>
              <Button size="sm" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : <><Save className="w-4 h-4 mr-1" /> Save & Approve</>}
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setIsEditing(true)}>
              <Pencil className="w-4 h-4 mr-1" /> Edit
            </Button>
          )
        )}
      </div>

      <div className="p-6 space-y-6 overflow-y-auto flex-1">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="invoiceNo">Invoice Number</Label>
            <Input 
              id="invoiceNo" 
              value={data.invoice_number || ''} 
              readOnly={!isEditing}
              className={!isEditing ? "bg-gray-50 border-transparent" : ""}
              onChange={(e) => handleChange('invoice_number', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input 
              id="date" 
              value={data.date || ''} 
              readOnly={!isEditing}
              className={!isEditing ? "bg-gray-50 border-transparent" : ""}
              onChange={(e) => handleChange('date', e.target.value)}
            />
          </div>
          <div className="col-span-2 space-y-2">
            <Label htmlFor="vendor">Vendor Name</Label>
            <Input 
              id="vendor" 
              value={data.vendor_name || ''} 
              readOnly={!isEditing}
              className={!isEditing ? "bg-gray-50 border-transparent" : ""}
              onChange={(e) => handleChange('vendor_name', e.target.value)}
            />
          </div>
          <div className="col-span-2 space-y-2">
            <Label htmlFor="poNumber">PO Number</Label>
            <Input 
              id="poNumber" 
              value={data.po_number || ''} 
              readOnly={!isEditing}
              className={!isEditing ? "bg-gray-50 border-transparent" : ""}
              onChange={(e) => handleChange('po_number', e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-4">
          <Label>Line Items</Label>
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-500 font-medium">
                <tr>
                  <th className="px-4 py-2">Description</th>
                  <th className="px-4 py-2 w-20">Qty</th>
                  <th className="px-4 py-2 w-24">Price</th>
                  <th className="px-4 py-2 w-24">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.line_items?.map((item, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-2">
                      <Input 
                        value={item.description} 
                        readOnly={!isEditing}
                        onChange={(e) => handleLineItemChange(idx, 'description', e.target.value)}
                        className={!isEditing ? "bg-transparent border-0 p-0 h-auto" : "h-8"}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <Input 
                        type="number"
                        value={item.quantity} 
                        readOnly={!isEditing}
                        onChange={(e) => handleLineItemChange(idx, 'quantity', parseFloat(e.target.value))}
                        className={!isEditing ? "bg-transparent border-0 p-0 h-auto" : "h-8"}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <Input 
                        type="number"
                        value={item.unit_price} 
                        readOnly={!isEditing}
                        onChange={(e) => handleLineItemChange(idx, 'unit_price', parseFloat(e.target.value))}
                        className={!isEditing ? "bg-transparent border-0 p-0 h-auto" : "h-8"}
                      />
                    </td>
                    <td className="px-4 py-2 font-medium">
                      {data.currency} {(item.quantity * item.unit_price).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-gray-100">
          <div className="text-right">
            <p className="text-sm text-gray-500">Total Amount</p>
            <p className="text-2xl font-bold text-gray-900">{data.currency} {data.total_amount?.toFixed(2)}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
