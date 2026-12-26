import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { Component, lazy, Suspense, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { contact, education, jobs, klil, languages, person, project, skills, summary, wacue } from './content'
import { buildTimeline, HEIGHTS, type SectionId } from './timeline'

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
      <a className="skip" href="#about">Skip to content</a>
      <header>
        <a href="#top" className="brand">{person.first} {person.last}</a>
        <nav aria-label="Main">
          <a href="#about" className="wide">About</a>
          <a href="#skills">Skills</a>
          <a href="#experience"><span className="wide">Experience</span><span className="narrow">Work</span></a>
          <a href="#project" className="wide">Projects</a>
          <a href="#contact" className="cta">Contact</a>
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
        <Section id="top" label="Introduction">
          <div className="panel behind">
            <h1 data-hero-out>
              <span>{person.first}</span> <span>{person.last}</span>
            </h1>
          </div>
          <div className="panel hero">
            <p className="role" data-hero-out>{person.title}<br />{person.focus}</p>
            <p className="place" data-hero-out>{person.location}</p>
          </div>
          <img className="still" src="/still-hero.webp" alt="Portrait of Shay Elbaz on a phone screen" width="608" height="1200" />
        </Section>

        <Section id="about" label="Summary">
          <div className="panel left">
            <h2 className="sr">Summary</h2>
            {summary.map((p, i) => (
              <p key={i} className={i ? 'body-l' : 'statement'}>
                {p.split(' ').map((w) => <span key={word++}><span data-word>{w}</span> </span>)}
              </p>
            ))}
          </div>
        </Section>

        <Section id="skills" label="Skills">
          <div className="panel left">
            <div className="steps">
              <h2 className="sr">Skills</h2>
              {skills.map((s) => (
                <article key={s.title} data-skill>
                  <p className="layer">{s.layer}</p>
                  <h3>{s.title}</h3>
                  <ul className="skills">{s.items.map((x) => <li key={x}>{x}</li>)}</ul>
                </article>
              ))}
            </div>
          </div>
          <img className="still" src="/still-layers.webp" alt="" width="1200" height="1168" loading="lazy" />
        </Section>

        <Section id="experience" label="Experience">
          <div className="panel right">
            <div className="steps">
              <h2 className="sr">Experience</h2>
              {jobs.map((j) => (
                <article key={j.company} data-job>
                  <h3>{j.company}</h3>
                  <p className="meta"><strong>{j.role}</strong><span>{j.years}</span></p>
                  <ul className="points">{j.points.map((p) => <li key={p}>{p}</li>)}</ul>
                </article>
              ))}
            </div>
          </div>
        </Section>

        <Section id="project" label="Project: Shavve">
          <div className="panel left">
            <h2 data-rise="0">{project.name}</h2>
            <p className="meta" data-rise="1"><strong>{project.kind}</strong></p>
            <p className="body-l" data-rise="2">{project.text}</p>
            <p className="note" data-rise="3">{project.note}</p>
          </div>
        </Section>

        <Section id="wacue" label="Project: WaCue">
          <div className="panel right">
            <h2 data-rise="0">{wacue.name}</h2>
            <p className="meta" data-rise="1"><strong>{wacue.kind}</strong></p>
            <p className="body-l" data-rise="2">{wacue.text}</p>
            <p data-rise="3"><a className="button" href={wacue.link} target="_blank" rel="noreferrer">View on the Chrome Web Store</a></p>
            <p className="note" data-rise="4">{wacue.note}</p>
          </div>
        </Section>

        <Section id="klil" label="Project: Klil">
          <div className="panel left">
            <h2 data-rise="0">{klil.name}</h2>
            <p className="meta" data-rise="1"><strong>{klil.kind}</strong></p>
            <p className="body-l" data-rise="2">{klil.text}</p>
            <p data-rise="3"><a className="button" href={klil.link} target="_blank" rel="noreferrer">Visit the Klil site</a></p>
            <p className="note" data-rise="4">{klil.note}</p>
          </div>
        </Section>

        <Section id="education" label="Education and languages">
          <div className="panel right">
            <h2 className="small" data-rise="0">Education</h2>
            <dl data-rise="1">
              {education.map((e) => <div key={e.name}><dt>{e.name}<small>{e.place}</small></dt><dd>{e.years}</dd></div>)}
            </dl>
            <h2 className="small" data-rise="2">Languages</h2>
            <dl data-rise="3">
              {languages.map((l) => <div key={l.name}><dt>{l.name}</dt><dd>{l.level}</dd></div>)}
            </dl>
          </div>
        </Section>

        <Section id="contact" label="Contact">
          <div className="panel left">
            <h2 className="sr">Contact</h2>
            <ul className="links" data-rise="0">
              <li><a href={`mailto:${contact.email}`}>Email<small>{contact.email}</small></a></li>
              <li><a href={`https://wa.me/${contact.phone.slice(1)}`} target="_blank" rel="noreferrer">WhatsApp<small>Send a message</small></a></li>
              <li><a href={`tel:${contact.phone}`}>Phone<small>{contact.phoneLabel}</small></a></li>
              <li><a href={contact.linkedin} target="_blank" rel="noreferrer">LinkedIn<small>in/Shay-Elbaz</small></a></li>
              <li><a href={contact.github} target="_blank" rel="noreferrer">GitHub<small>ShayElbaz1</small></a></li>
            </ul>
          </div>
        </Section>
      </main>
    </div>
  )
}
