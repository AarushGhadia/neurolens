import { PageHeader } from '../components/Shell'

export default function ExplorePage() {
  return (
    <>
      <PageHeader title="Explore Brain" />
      <p className="finding" data-slot="finding" />
    </>
  )
}
