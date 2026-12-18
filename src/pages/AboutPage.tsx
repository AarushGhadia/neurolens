import { PageHeader } from '../components/Shell'

export default function AboutPage() {
  return (
    <>
      <PageHeader title="About &amp; Methods" />
      <p className="finding" data-slot="finding" />
    </>
  )
}
