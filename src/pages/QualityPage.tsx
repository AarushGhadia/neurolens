import { PageHeader } from '../components/Shell'

export default function QualityPage() {
  return (
    <>
      <PageHeader title="Quality Lab" />
      <p className="finding" data-slot="finding" />
    </>
  )
}
