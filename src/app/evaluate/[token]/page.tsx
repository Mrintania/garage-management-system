import { CustomerEvalForm } from "@/components/evaluation/CustomerEvalForm"

interface PageProps {
  params: Promise<{ token: string }>
}

export default async function CustomerEvalPage({ params }: PageProps) {
  const { token } = await params
  return (
    <div className="min-h-screen bg-muted/20 flex items-start justify-center p-4 pt-8">
      <div className="w-full max-w-lg">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold">แบบประเมินความพึงพอใจ</h1>
          <p className="text-muted-foreground text-sm mt-1">กรุณาให้คะแนนบริการของเรา</p>
        </div>
        <CustomerEvalForm token={token} />
      </div>
    </div>
  )
}
