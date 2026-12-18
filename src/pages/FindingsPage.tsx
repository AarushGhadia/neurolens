import { PageHeader } from '../components/Shell'

export default function FindingsPage() {
  return (
    <>
      <PageHeader title="Findings" />
      <p className="finding" data-slot="finding" />
    </>
  )
}
