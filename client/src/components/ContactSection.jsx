import EnquiryForm from './EnquiryForm.jsx'

export default function ContactSection({
  id = 'contact',
  siteSettings = {},
  formType = 'General contact',
  heading = 'Every good thing starts somewhere.',
  lede = 'Have a property, a question or an idea worth exploring? Tell us a little about it. We’d be glad to hear from you.',
  extras = null,
  topicValue = ''
}) {
  const email = siteSettings.contactEmail || 'hello@46spaces.com'
  const phone = siteSettings.contactPhone || '+91 76 76 40 78 15'
  const address = siteSettings.address || '#613, 2nd Floor, 15th Main, 15th Cross Road, 4th Sector, HSR Layout, Bengaluru, Karnataka 560125'

  return (
    <section
      className="section contact-section"
      id={id}
      data-section={id === 'contact' ? 'contact' : undefined}
    >
      <div className="container contact-grid">
        <div className="reveal">
          <p className="eyebrow">Get in touch</p>
          <h2 className="section-heading">{heading}</h2>
          <p className="body-copy" style={{ maxWidth: 400, marginTop: 22 }}>
            {lede}
          </p>
          <div className="contact-info">
            <div>
              <span className="contact-label">Email</span>
              <a className="contact-value" href={`mailto:${email}`}>
                {email}
              </a>
            </div>
            <div>
              <span className="contact-label">Phone</span>
              <a className="contact-value" href={`tel:${phone}`}>
                {phone}
              </a>
            </div>
            <div>
              <span className="contact-label">Office</span>
              <span className="text-muted">{address}</span>
            </div>
          </div>
        </div>

        <EnquiryForm
          type={formType}
          className="contact-form reveal"
          submitLabel="Send enquiry"
          extras={extras}
          extraNote={
            <p className="privacy-note">
              Your information will only be used to respond to your enquiry.
            </p>
          }
          fields={(
            <>
              <input
                className="field"
                name="name"
                placeholder="Your name"
                autoComplete="name"
                required
              />
              <input
                className="field"
                name="email"
                type="email"
                placeholder="Email address"
                autoComplete="email"
                required
              />
              <input
                className="field"
                name="phone"
                type="tel"
                placeholder="Phone number (optional)"
                autoComplete="tel"
              />
              <select
                className="field"
                name="topic"
                aria-label="Enquiry type"
                defaultValue={topicValue}
              >
                <option value="">What would you like to discuss?</option>
                <option>Land opportunity</option>
                <option>Project enquiry</option>
                <option>Channel partnership</option>
                <option>Careers</option>
                <option>General enquiry</option>
              </select>
              <textarea
                className="field"
                name="message"
                placeholder="Your message"
                required
              />
            </>
          )}
        />
      </div>
    </section>
  )
}
