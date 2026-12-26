import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { Component, lazy, Suspense, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { contact, content } from './content'
import { buildTimeline, HEIGHTS, type SectionId } from './timeline'

const { education, jobs, klil, languages, person, project, skills, summary, ui, wacue } = content
gsap.registerPlugin(ScrollTrigger)
const Scene = lazy(() => import('./Scene'))

/** The static page is used for reduced motion, missing WebGL and very short windows (phones held sideways). */
const STATIC_QUERY = '(prefers-reduced-motion: reduce), (max-height: 479px)'
function hasWebGL() {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

class Boundary extends Component<{ onError: () => void; children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  componentDidCatch() { this.props.onError() }
  render() { return this.state.failed ? null : this.props.children }
}

function Section({ id, label, children }: { id: SectionId; label: string; children: ReactNode }) {
  return (
    <section id={id} aria-label={label} style={{ '--h': HEIGHTS[id] } as CSSProperties}>
      {children}
    </section>
  )
}

/** Switching language opens the other page at the section being read. */
function keepPlace(e: MouseEvent<HTMLAnchorElement>) {
  const here = Array.from(document.querySelectorAll('main section')).findLast((s) => s.getBoundingClientRect().top <= innerHeight / 2)
  if (here && here.id !== 'top') e.currentTarget.hash = here.id
}

export default function App() {
  const root = useRef<HTMLDivElement>(null)
  const labels = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [webgl, setWebgl] = useState(hasWebGL)
  const [calm, setCalm] = useState(() => matchMedia(STATIC_QUERY).matches)
  const animated = webgl && !calm

  useLayoutEffect(() => {
    const mq = matchMedia(STATIC_QUERY)
    const onChange = () => setCalm(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // The browser looks for the address's #section before React has rendered it, so go there now.
  useLayoutEffect(() => {
    document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [])

  useLayoutEffect(() => {
    if (!animated) return
    const lenis = new Lenis({ autoRaf: false, anchors: true, lerp: 0.11 })
    const raf = (t: number) => lenis.raf(t * 1000)
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)

    const mm = gsap.matchMedia(root)
    const build = (mobile: boolean) => () => {
      ScrollTrigger.create({
        animation: buildTimeline(root.current!, mobile),
        trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: true,
      })
    }
    // Must match the breakpoint in style.css.
    mm.add('(max-width: 799px), (max-aspect-ratio: 1/1)', build(true))
    mm.add('(min-width: 800px) and (min-aspect-ratio: 1001/1000)', build(false))
    return () => {
      mm.revert()
      gsap.ticker.remove(raf)
      lenis.destroy()
    }
  }, [animated])

  let word = 0
  return (
    <div ref={root} className={animated ? 'animated' : 'static'}>
      <a className="skip" href="#about">{ui.skip}</a>
      <header>
        <a href="#top" className="brand">{person.first} {person.last}</a>
        <nav aria-label={ui.main}>
          <a href="#about" className="wide">{ui.about}</a>
          <a href="#skills">{ui.skills}</a>
          <a href="#experience"><span className="wide">{ui.experience}</span><span className="narrow">{ui.experienceShort}</span></a>
          <a href="#project" className="wide">{ui.projects}</a>
          <a href={ui.otherLangUrl} hrefLang={ui.otherLangCode} lang={ui.otherLangCode} aria-label={ui.otherLang} onClick={keepPlace}>
            <span className="wide">{ui.otherLang}</span><span className="narrow">{ui.otherLangShort}</span>
          </a>
          <a href="#contact" className="cta">{ui.contact}</a>
        </nav>
      </header>

      {animated && (
        <div className="stage" data-ready={ready}>
          <Boundary onError={() => setWebgl(false)}>
            <Suspense fallback={null}>
              <Scene labels={labels} onReady={() => setReady(true)} />
            </Suspense>
          </Boundary>
        </div>
      )}
      <div className="labels" ref={labels} aria-hidden>
        {skills.map((s) => <span key={s.layer}><i /><b>{s.layer}</b></span>)}
      </div>

      <main>
        <Section id="top" label={ui.intro}>
          <div className="panel behind">
            <h1 data-hero-out>
              <span>{person.first}</span> <span>{person.last}</span>
            </h1>
          </div>
          <div className="panel hero">
            <p className="role" data-hero-out>{person.title}<br />{person.focus}</p>
            <p className="place" data-hero-out>{person.location}</p>
          </div>
          <img className="still" src="/still-hero.webp" alt={ui.portraitAlt} width="608" height="1200" />
        </Section>

        <Section id="about" label={ui.summary}>
          <div className="panel left">
            <h2 className="sr">{ui.summary}</h2>
            {summary.map((p, i) => (
              <p key={i} className={i ? 'body-l' : 'statement'}>
                {p.split(' ').map((w) => <span key={word++}><span data-word>{w}</span> </span>)}
              </p>
            ))}
          </div>
        </Section>

        <Section id="skills" label={ui.skills}>
          <div className="panel left">
            <div className="steps">
              <h2 className="sr">{ui.skills}</h2>
              {skills.map((s) => (
                <article key={s.title} data-skill>
                  <p className="layer">{s.layer}</p>
                  <h3>{s.title}</h3>
                  <ul className="skills">{s.items.map((x) => <li key={x}><bdi>{x}</bdi></li>)}</ul>
                </article>
              ))}
            </div>
          </div>
          <img className="still" src="/still-layers.webp" alt="" width="1200" height="1168" loading="lazy" />
        </Section>

        <Section id="experience" label={ui.experience}>
          <div className="panel right">
            <div className="steps">
              <h2 className="sr">{ui.experience}</h2>
              {jobs.map((j) => (
                <article key={j.company} data-job>
                  <h3>{j.company}</h3>
                  <p className="meta"><strong>{j.role}</strong><bdi>{j.years}</bdi></p>
                  <ul className="points">{j.points.map((p) => <li key={p}>{p}</li>)}</ul>
                </article>
              ))}
            </div>
          </div>
        </Section>

        <Section id="project" label={`${ui.project}: ${project.name}`}>
          <div className="panel left">
            <h2 data-rise="0">{project.name}</h2>
            <p className="meta" data-rise="1"><strong>{project.kind}</strong></p>
            <p className="body-l" data-rise="2">{project.text}</p>
            <p className="note" data-rise="3">{project.note}</p>
          </div>
        </Section>

        <Section id="wacue" label={`${ui.project}: ${wacue.name}`}>
          <div className="panel right">
            <h2 data-rise="0">{wacue.name}</h2>
            <p className="meta" data-rise="1"><strong>{wacue.kind}</strong></p>
            <p className="body-l" data-rise="2">{wacue.text}</p>
            <p data-rise="3"><a className="button" href={wacue.link} target="_blank" rel="noreferrer">{wacue.cta}</a></p>
            <p className="note" data-rise="4">{wacue.note}</p>
          </div>
        </Section>

        <Section id="klil" label={`${ui.project}: ${klil.name}`}>
          <div className="panel left">
            <h2 data-rise="0">{klil.name}</h2>
            <p className="meta" data-rise="1"><strong>{klil.kind}</strong></p>
            <p className="body-l" data-rise="2">{klil.text}</p>
            <p data-rise="3"><a className="button" href={klil.link} target="_blank" rel="noreferrer">{klil.cta}</a></p>
            <p className="note" data-rise="4">{klil.note}</p>
          </div>
        </Section>

        <Section id="education" label={`${ui.education}, ${ui.languages}`}>
          <div className="panel right">
            <h2 className="small" data-rise="0">{ui.education}</h2>
            <dl data-rise="1">
              {education.map((e) => <div key={e.name}><dt>{e.name}<small>{e.place}</small></dt><dd><bdi>{e.years}</bdi></dd></div>)}
            </dl>
            <h2 className="small" data-rise="2">{ui.languages}</h2>
            <dl data-rise="3">
              {languages.map((l) => <div key={l.name}><dt>{l.name}</dt><dd>{l.level}</dd></div>)}
            </dl>
          </div>
        </Section>

        <Section id="contact" label={ui.contact}>
          <div className="panel left">
            <h2 className="sr">{ui.contact}</h2>
            <ul className="links" data-rise="0">
              <li><a href={`mailto:${contact.email}`}>{ui.email}<small>{contact.email}</small></a></li>
              <li><a href={`https://wa.me/${contact.phone.slice(1)}`} target="_blank" rel="noreferrer">{ui.whatsapp}<small>{ui.whatsappNote}</small></a></li>
              <li><a href={`tel:${contact.phone}`}>{ui.phone}<small><bdi>{contact.phoneLabel}</bdi></small></a></li>
              <li><a href={contact.linkedin} target="_blank" rel="noreferrer">LinkedIn<small>in/Shay-Elbaz</small></a></li>
              <li><a href={contact.github} target="_blank" rel="noreferrer">GitHub<small>ShayElbaz1</small></a></li>
            </ul>
          </div>
        </Section>
      </main>
    </div>
  )
}
