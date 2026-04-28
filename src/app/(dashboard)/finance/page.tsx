import { InvoiceList } from "@/components/finance/InvoiceList"
import { ReceivablesList } from "@/components/finance/ReceivablesList"
import { LedgerView } from "@/components/finance/LedgerView"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function FinancePage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">การเงิน</h1>
      <Tabs defaultValue="ledger">
        <TabsList>
          <TabsTrigger value="ledger">รายรับ-รายจ่าย</TabsTrigger>
          <TabsTrigger value="invoices">ใบแจ้งหนี้</TabsTrigger>
          <TabsTrigger value="receivables">ลูกหนี้ค้างชำระ</TabsTrigger>
        </TabsList>
        <TabsContent value="ledger" className="mt-4">
          <LedgerView />
        </TabsContent>
        <TabsContent value="invoices" className="mt-4">
          <InvoiceList />
        </TabsContent>
        <TabsContent value="receivables" className="mt-4">
          <ReceivablesList />
        </TabsContent>
      </Tabs>
    </div>
  )
}
