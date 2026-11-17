import PageHero from '../components/PageHero.jsx'

export default function Terms() {
  return (
    <main>
      <PageHero
        eyebrow="Terms"
        title="Using this site."
        lede="The pages here describe 46Spaces, our projects, and how to get in touch. They are for information, not an offer of property."
      />
      <section className="section">
        <div className="container intro-copy" style={{ maxWidth: 640 }}>
          <p className="body-copy">
            Project details can change. Please confirm anything important with us directly before you rely on it.
          </p>
          <p className="body-copy" style={{ marginTop: 18 }}>
            Questions about these terms can go to contact@46spaces.com.
          </p>
        </div>
      </section>
    </main>
  )
}
