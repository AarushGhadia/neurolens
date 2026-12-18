import { PageHeader } from '../components/Shell'

export default function ReportPage() {
  return (
    <>
      <PageHeader title="NeuroLens report" />
      <p className="finding" data-slot="finding" />
    </>
  )
}
