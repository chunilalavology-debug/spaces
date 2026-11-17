import PageHero from '../components/PageHero.jsx'

export default function Privacy() {
  return (
    <main>
      <PageHero
        eyebrow="Privacy"
        title="How we handle what you share."
        lede="Details you send through our forms are used to reply to your enquiry and to stay in touch about 46Spaces."
      />
      <section className="section">
        <div className="container intro-copy" style={{ maxWidth: 640 }}>
          <p className="body-copy">
            We do not sell personal information. Enquiry records stay with the 46Spaces team and the email service used to deliver them.
          </p>
          <p className="body-copy" style={{ marginTop: 18 }}>
            To ask about your details, write to contact@46spaces.com.
          </p>
        </div>
      </section>
    </main>
  )
}
