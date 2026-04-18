"use client"

import { useSearchParams } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { useData } from "@/lib/data-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Download, Printer } from "lucide-react"
import { useState, useEffect, useRef } from "react"
import JsBarcode from "jsbarcode"

export default function BarcodePage() {
  const searchParams = useSearchParams()
  const batchIdParam = searchParams.get("batch")
  const { user } = useAuth()
  const { batches } = useData()
  const [selectedBatchId, setSelectedBatchId] = useState(batchIdParam || "")
  const barcodeRef = useRef<SVGSVGElement>(null)

  const myBatches = user?.role === "manufacturer" ? batches.filter((b) => b.manufacturerId === user.id) : batches

  const selectedBatch = myBatches.find((b) => b.id === selectedBatchId)

  useEffect(() => {
    if (batchIdParam) {
      setSelectedBatchId(batchIdParam)
    }
  }, [batchIdParam])

  // Generate barcode when batch is selected
  useEffect(() => {
    if (selectedBatch && barcodeRef.current) {
      try {
        JsBarcode(barcodeRef.current, selectedBatch.barcode, {
          format: "CODE128",
          width: 2,
          height: 80,
          displayValue: true,
          fontSize: 14,
          margin: 10,
          background: "#ffffff",
          lineColor: "#000000",
        })
      } catch (error) {
        console.error("Error generating barcode:", error)
      }
    }
  }, [selectedBatch])

  // Download barcode as PNG
  const handleDownload = () => {
    if (!barcodeRef.current || !selectedBatch) return

    const svg = barcodeRef.current
    const svgData = new XMLSerializer().serializeToString(svg)
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")
    const img = new Image()

    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      ctx?.drawImage(img, 0, 0)
      const pngFile = canvas.toDataURL("image/png")
      const downloadLink = document.createElement("a")
      downloadLink.download = `barcode-${selectedBatch.batchNumber}.png`
      downloadLink.href = pngFile
      downloadLink.click()
    }

    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)))
  }

  // Print barcode
  const handlePrint = () => {
    if (!barcodeRef.current || !selectedBatch) return

    const svg = barcodeRef.current
    const svgData = new XMLSerializer().serializeToString(svg)
    const printWindow = window.open("", "_blank")

    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Barcode - ${selectedBatch.batchNumber}</title>
            <style>
              body {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                min-height: 100vh;
                margin: 0;
                padding: 20px;
                font-family: system-ui, sans-serif;
              }
              .info {
                margin-top: 20px;
                text-align: center;
              }
              .info p {
                margin: 5px 0;
              }
              @media print {
                body { padding: 0; }
              }
            </style>
          </head>
          <body>
            ${svgData}
            <div class="info">
              <p><strong>Batch:</strong> ${selectedBatch.batchNumber}</p>
              <p><strong>Drug:</strong> ${selectedBatch.drugName}</p>
              <p><strong>Expiry:</strong> ${new Date(selectedBatch.expiryDate).toLocaleDateString()}</p>
            </div>
            <script>
              window.onload = function() {
                window.print();
                window.onafterprint = function() { window.close(); }
              }
            </script>
          </body>
        </html>
      `)
      printWindow.document.close()
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Barcode Generator</h2>
        <p className="text-muted-foreground">Generate and print barcodes for your batches</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Select Batch</CardTitle>
          <CardDescription>Choose a batch to generate barcode</CardDescription>
        </CardHeader>
        <CardContent>
          <Select value={selectedBatchId} onValueChange={setSelectedBatchId}>
            <SelectTrigger className="max-w-md">
              <SelectValue placeholder="Select a batch" />
            </SelectTrigger>
            <SelectContent>
              {myBatches.map((batch) => (
                <SelectItem key={batch.id} value={batch.id}>
                  {batch.batchNumber} - {batch.drugName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selectedBatch && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Barcode Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Barcode
                <Badge variant="outline" className="font-mono">
                  CODE 128
                </Badge>
              </CardTitle>
              <CardDescription>Linear barcode for scanning</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-center p-6 bg-white rounded-lg border overflow-hidden">
                <svg ref={barcodeRef} />
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Barcode:</span>
                  <span className="font-mono">{selectedBatch.barcode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Batch:</span>
                  <span className="font-mono">{selectedBatch.batchNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Drug:</span>
                  <span>{selectedBatch.drugName}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1 bg-transparent" onClick={handleDownload}>
                  <Download className="h-4 w-4 mr-2" />
                  Download PNG
                </Button>
                <Button variant="outline" size="sm" className="flex-1 bg-transparent" onClick={handlePrint}>
                  <Printer className="h-4 w-4 mr-2" />
                  Print
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Batch Details Card */}
          <Card>
            <CardHeader>
              <CardTitle>Batch Details</CardTitle>
              <CardDescription>Information encoded in barcode</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Batch Number</p>
                  <p className="font-mono font-medium">{selectedBatch.batchNumber}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Drug Name</p>
                  <p className="font-medium">{selectedBatch.drugName}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Manufacturer</p>
                  <p className="font-medium">{selectedBatch.manufacturerName}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge className="capitalize">{selectedBatch.status.replace("_", " ")}</Badge>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Quantity</p>
                  <p className="font-medium">{selectedBatch.quantity.toLocaleString()} units</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Manufacture Date</p>
                  <p className="font-medium">{new Date(selectedBatch.manufactureDate).toLocaleDateString()}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Expiry Date</p>
                  <p className="font-medium">{new Date(selectedBatch.expiryDate).toLocaleDateString()}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {!selectedBatch && (
        <Card>
          <CardContent className="py-12">
            <p className="text-center text-muted-foreground">Select a batch above to generate its barcode</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
