import Image from "next/image";
import { preload } from "react-dom";
import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon";
import { GalleryStrip } from "@/components/GalleryStrip";
import { PersonCard } from "@/components/blocks";
import { NewsCard } from "@/components/NewsCard";
import { PreviewButton } from "@/features/PreviewButton";
import { HeroVideo } from "@/components/HeroVideo";
import { heroVideo } from "@/content/hero-video";
import { getDocuments, getNews } from "@/lib/server/content";
import { getLeadership } from "@/lib/server/leadership";
import { getPages } from "@/lib/server/pages";
import { getSettings } from "@/lib/server/settings";
import { officeKeys } from "@/lib/settings";

/* The links and looks of the service tiles; their wording is edited under Page text. */
const tiles: { href: string; icon: IconName; tone?: "dark" | "accent"; wide?: boolean }[] = [
  { href: "/membership/apply", icon: "form", tone: "dark", wide: true },
  { href: "/downloads", icon: "download" },
  { href: "/meetings", icon: "calendar" },
  { href: "/membership/directory", icon: "users" },
  { href: "/membership/renew", icon: "renew" },
  { href: "/complaints", icon: "chat", tone: "accent", wide: true },
];

export default async function Home() {
  preload(heroVideo.poster, { as: "image", fetchPriority: "high" }); // the poster is the first thing painted, so it is fetched first
  const [documents, news, { cabinet }, settings, words] = await Promise.all([getDocuments(), getNews(), getLeadership(), getSettings(), getPages()]);
  const services = tiles.map((t, i) => ({ ...t, ...words.homeTiles[i] }));
  // Office administration: the Secretariat contacts that have a photo. A plain placeholder stands in until a Legal Advisor is added in Settings.
  const officeAdmin: { title: string; name?: string; image?: string }[] = officeKeys.flatMap((k) => settings.offices[k].contacts.filter((c) => c.photo).map((c) => ({ title: c.role, name: c.name, image: c.photo })));
  if (!officeAdmin.some((p) => p.title === "Legal Advisor")) officeAdmin.push({ title: "Legal Advisor", name: "Zulqarnain Pervaiz", image: "/images/members/zulqarnain-pervaiz.jpg" });
  // the Executive Director sits in the middle
  const ed = officeAdmin.findIndex((p) => p.title === "Executive Director");
  if (ed >= 0 && officeAdmin.length > 2) officeAdmin.splice(Math.floor(officeAdmin.length / 2), 0, ...officeAdmin.splice(ed, 1));
  const latest = documents.filter((d) => d.status === "Latest").slice(0, 3);
  return (
    <>
      {/* 1 · Hero */}
      <section className="pc-hero pc-hero-full" aria-label="Welcome">
        <HeroVideo {...heroVideo} label="A tour of the PCPA Secretariat office in Multan" />
        <div className="pc-hero-shade" aria-hidden />
        <div className="pc-wrap pc-hero-content">
          <h1 className="pc-sr">Protecting Pakistan&apos;s Crops</h1>
          <div className="pc-hero-cta">
            <Link href="/leadership/cabinet" className="pc-btn pc-btn-primary pc-btn-hero">
              See the leadership <Icon name="arrow" size={18} />
            </Link>
            <Link href="/downloads" className="pc-btn pc-btn-glass pc-btn-hero">
              Download centre <Icon name="download" size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* 2 · Services */}
      <section className="pc-section">
        <div className="pc-wrap">
          <header className="pc-sec-head">
            <p className="pc-eyebrow">Services</p>
            <h2 className="pc-h2">{words.homeServicesTitle}</h2>
          </header>
          <div className="pc-bento">
            {services.map((s) => (
              <Link key={s.href} href={s.href} className={`pc-bento-tile${s.tone ? ` pc-tile-${s.tone}` : ""}${s.wide ? " pc-span-2" : ""}`}>
                <span className="pc-bento-icon">
                  <Icon name={s.icon} size={22} />
                </span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <span className="pc-textlink">
                  {s.cta} <Icon name="chevronRight" size={16} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4 · Leadership */}
      <section className="pc-section">
        <div className="pc-wrap">
          <header className="pc-sec-head pc-sec-head-row">
            <div>
              <p className="pc-eyebrow">Leadership</p>
              <h2 className="pc-h2">{words.homeCabinetTitle}</h2>
            </div>
            <Link href="/leadership/cabinet" className="pc-textlink">
              All leadership <Icon name="chevronRight" size={16} />
            </Link>
          </header>
          <div className="pc-grid pc-grid-6 pc-people pc-home-cabinet">
            {cabinet.map((p) => (
              <PersonCard key={p.name} p={p} href="/leadership/cabinet" />
            ))}
          </div>
        </div>
      </section>

      {/* Office administration */}
      <section className="pc-section" aria-labelledby="office-admin">
        <div className="pc-wrap">
          <header className="pc-sec-head pc-sec-head-row">
            <div>
              <p className="pc-eyebrow">Secretariat</p>
              <h2 id="office-admin" className="pc-h2">
                {words.homeOfficeTitle}
              </h2>
            </div>
            <Link href="/leadership/secretariat" className="pc-textlink">
              Secretariat <Icon name="chevronRight" size={16} />
            </Link>
          </header>
          <div className="pc-grid pc-people pc-home-admin">
            {officeAdmin.map((p) =>
              p.name && p.image ? (
                <PersonCard key={p.name} p={{ name: p.name, title: p.title, image: p.image }} href={p.title === "Legal Advisor" ? undefined : "/leadership/secretariat"} />
              ) : (
                <article key={p.title} className="pc-card pc-person">
                  {p.image ? (
                    <div className="pc-person-photo">
                      <Image src={p.image} alt={p.title} width={360} height={480} sizes="(max-width:700px) 50vw, 240px" />
                    </div>
                  ) : (
                    <div className="pc-person-photo pc-person-none" aria-hidden>
                      <Icon name="user" size={44} />
                    </div>
                  )}
                  <h3>{p.title}</h3>
                </article>
              ),
            )}
          </div>
        </div>
      </section>

      {/* 5 · Photo gallery */}
      <section className="pc-section">
        <div className="pc-wrap">
          <header className="pc-sec-head pc-sec-head-row">
            <div>
              <p className="pc-eyebrow">Gallery</p>
              <h2 className="pc-h2">{words.homeGalleryTitle}</h2>
            </div>
            <Link href="/gallery" className="pc-textlink">
              View all photos <Icon name="chevronRight" size={16} />
            </Link>
          </header>
          <GalleryStrip />
        </div>
      </section>

      {/* 6 · Latest documents */}
      <section className="pc-section pc-section-tight">
        <div className="pc-wrap">
          <div className="pc-panel">
            <header className="pc-sec-head-row">
              <h2 className="pc-h3">{words.homeDocsTitle}</h2>
            </header>
            <ul className="pc-doclist">
              {latest.map((d) => (
                <li key={d.id} className="pc-doclink">
                  <Icon name="pdf" size={20} />
                  <a href={d.file} target="_blank" rel="noopener noreferrer">
                    {d.title}
                  </a>
                  <PreviewButton title={d.title} file={d.file} category={d.category} date={d.date ?? d.year} iconOnly />
                </li>
              ))}
            </ul>
            <p className="pc-actions pc-seemore">
              <Link href="/downloads" className="pc-btn pc-btn-outline">
                See more <Icon name="arrow" size={16} />
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* 7 · News */}
      <section className="pc-section">
        <div className="pc-wrap">
          <header className="pc-sec-head pc-sec-head-row">
            <div>
              <p className="pc-eyebrow">News</p>
              <h2 className="pc-h2">{words.homeNewsTitle}</h2>
            </div>
            <Link href="/news" className="pc-textlink">
              All news <Icon name="chevronRight" size={16} />
            </Link>
          </header>
          <div className="pc-ncards pc-ncards-scroll">
            {news.slice(0, 4).map((n) => (
              <NewsCard key={n.slug} n={n} />
            ))}
          </div>
        </div>
      </section>

      {/* 8 · Contact */}
      <section className="pc-section pc-section-tight">
        <div className="pc-wrap">
          <div className="pc-cta-panel">
            <div>
              <h2>{words.homeContactTitle}</h2>
              <p>
                {settings.offices.multan.name} · {settings.phone} · {settings.email}
              </p>
            </div>
            <Link href="/contact" className="pc-btn pc-btn-light">
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
