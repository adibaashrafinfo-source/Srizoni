import StaticPage from "@/components/static/StaticPage";
import ContactForm from "@/components/static/ContactForm";
import { loadSiteContent } from "@/lib/site";
import { contactInfo, paragraphs } from "@/lib/contact";

// Contact details are entered by the admin: Admin > Storefront content > Contact page.
// Nothing is made up here; empty fields are simply not shown.
export const dynamic = "force-dynamic";
export const metadata = { title: "Contact us" };

export default async function ContactPage() {
  const { settings } = await loadSiteContent();
  const c = contactInfo(settings);
  return (
    <StaticPage title="Contact us">
      {c.isEmpty ? (
        <p>Send us a message below and we will reply by email.</p>
      ) : (
        <>
          {paragraphs(c.intro).map((p, i) => (
            <p key={i} className="static-page__text">{p}</p>
          ))}
          <dl className="contact-list">
            {c.email && (
              <div className="contact-list__row">
                <dt>Email</dt>
                <dd>{c.emailHref ? <a href={c.emailHref}>{c.email}</a> : c.email}</dd>
              </div>
            )}
            {c.phone && (
              <div className="contact-list__row">
                <dt>Phone</dt>
                <dd>{c.phoneHref ? <a href={c.phoneHref}>{c.phone}</a> : c.phone}</dd>
              </div>
            )}
            {c.whatsapp && (
              <div className="contact-list__row">
                <dt>WhatsApp</dt>
                <dd>
                  {c.whatsappHref ? (
                    <a href={c.whatsappHref} target="_blank" rel="noopener noreferrer">
                      {c.whatsapp}
                    </a>
                  ) : (
                    c.whatsapp
                  )}
                </dd>
              </div>
            )}
            {c.hours && (
              <div className="contact-list__row">
                <dt>Support hours</dt>
                <dd>{c.hours}</dd>
              </div>
            )}
            {c.address && (
              <div className="contact-list__row">
                <dt>Address</dt>
                <dd className="static-page__text">{c.address}</dd>
              </div>
            )}
          </dl>
        </>
      )}
      <ContactForm />
    </StaticPage>
  );
}
