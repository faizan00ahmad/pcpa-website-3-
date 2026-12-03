import type { Metadata } from "next";
import { PageFrame } from "@/components/PageFrame";
import { Icon } from "@/components/Icon";
import Image from "next/image";
import { ContactMap } from "@/features/ContactMap";
import { RequestForm } from "@/features/RequestForm";
import { contactForm } from "@/features/forms";
import { getSettings } from "@/lib/server/settings";
import { officeKeys, socialNames, tel } from "@/lib/settings";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage() {
  const settings = await getSettings();
  const { offices } = settings;
  const places = officeKeys.map((id) => ({ id, name: offices[id].name, address: offices[id].address, ...offices[id].geo }));
  const socials = socialNames.filter((n) => settings.socials[n]);
  return (
    <PageFrame banner="crops" title="Contact" subtitle="Reach the PCPA Secretariat">
      {/* 1 · Fastest ways to reach us */}
      <ul className="pc-quick" aria-label="Quick contact">
        <li>
          <a className="pc-quick-tile" href={tel(settings.phone)}>
            <span className="pc-icon">
              <Icon name="phone" size={22} />
            </span>
            <span className="pc-quick-label">Call the Secretariat</span>
            <strong>{settings.phone}</strong>
            <span className="pc-quick-hint">{offices.multan.name}</span>
          </a>
        </li>
        <li>
          <a className="pc-quick-tile" href={`mailto:${settings.email}`}>
            <span className="pc-icon">
              <Icon name="mail" size={22} />
            </span>
            <span className="pc-quick-label">Email us</span>
            <strong>{settings.email}</strong>
            <span className="pc-quick-hint">General enquiries</span>
          </a>
        </li>
        <li>
          <a className="pc-quick-tile" href="#map">
            <span className="pc-icon">
              <Icon name="pin" size={22} />
            </span>
            <span className="pc-quick-label">Visit us</span>
            <strong>{offices.multan.area}</strong>
            <span className="pc-quick-hint">Offices in Multan and Lahore · see map</span>
          </a>
        </li>
      </ul>

      {/* 2 · Send a message (main task) beside who to write to */}
      <div className="pc-contact-main">
        <div className="pc-contact-form">
          <RequestForm config={contactForm} />
        </div>
        <aside className="pc-card pc-contactcard" aria-labelledby="who-to-write">
          <h2 id="who-to-write" className="pc-h3">
            Who to write to
          </h2>
          <p className="pc-muted">Send your matter straight to the right office.</p>
          <ul className="pc-emails">
            {settings.mailboxes.map((e) => (
              <li key={e.email}>
                <span className="pc-emails-role">{e.role}</span>
                <a href={`mailto:${e.email}`}>
                  <Icon name="mail" size={16} /> {e.email}
                </a>
              </li>
            ))}
          </ul>
          <p className="pc-contactcard-line">
            <Icon name="phone" size={16} /> Mobile <a href={tel(settings.mobile)}>{settings.mobile}</a>
          </p>
          {socials.length > 0 && (
            <div className="pc-follow">
              <h3 className="pc-h4">Follow PCPA</h3>
              <p className="pc-actions">
                {socials.map((n) => (
                  <a key={n} className={`pc-btn pc-btn-social pc-btn-${n.toLowerCase()}`} href={settings.socials[n]} target="_blank" rel="noopener noreferrer">
                    <Icon name={n === "Facebook" ? "facebook" : "instagram"} size={18} /> {n}
                  </a>
                ))}
              </p>
            </div>
          )}
        </aside>
      </div>
      <p className="pc-muted pc-form-note">Your message is sent online to the Secretariat. If that is not possible, you can send it by email to {settings.email}.</p>

      {/* 3 · Offices */}
      <h2 className="pc-h2">Our offices</h2>
      <div className="pc-grid pc-grid-2">
        {officeKeys.map((k) => offices[k]).map((o) => (
          <section key={o.name} className="pc-card pc-office pc-office-card">
            <header className="pc-office-head">
              <span className="pc-icon">
                <Icon name="building" size={22} />
              </span>
              <div>
                <h3 className="pc-h3">{o.name}</h3>
                <p className="pc-muted">{o.address}</p>
              </div>
            </header>
            <ul className="pc-office-people">
              {o.contacts.map((c) => (
                <li key={c.name}>
                  {c.photo && <Image className="pc-office-photo" src={c.photo} alt={c.name} width={150} height={200} sizes="75px" />}
                  <div>
                    <strong>{c.name}</strong>
                    <span>{c.role}</span>
                  </div>
                  <a className="pc-btn pc-btn-outline pc-btn-sm" href={tel(c.phone)} aria-label={`Call ${c.name}`}>
                    <Icon name="phone" size={14} /> {c.phone}
                  </a>
                </li>
              ))}
            </ul>
            <p className="pc-office-main">
              <Icon name="phone" size={16} /> Office line <a href={tel(o.phone)}>{o.phone}</a>
            </p>
          </section>
        ))}
      </div>

      {/* 4 · Map */}
      <h2 id="map" className="pc-h2">
        Find us on the map
      </h2>
      <ContactMap places={places} />
    </PageFrame>
  );
}
