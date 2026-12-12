import type { CSSProperties } from 'react';
import type { BlockDef } from './registry';
import { Editable as E } from '../editor/Editable';
import { SafeLink } from '../components/SafeLink';
import { ContactSection, DemoSection } from '../pages/FormPages';

const T = '/theme/images2';
const url = (u: string): CSSProperties => ({ backgroundImage: `url(${u})` });
const Layer = ({ src, className = '', style = {} }: { src: string; className?: string; style?: CSSProperties }) => (
  <div aria-hidden className={`pointer-events-none absolute bg-no-repeat ${className}`} style={{ ...url(src), ...style }} />
);
const Pill = ({ b, path = 'pill', value }: { b: { id: string }; path?: string; value?: string }) =>
  value ? <E blockId={b.id} path={path} value={value} tag="div" className="sec-pill" /> : null;
const CARD_COLORS = ['#3ec7b0', '#e9c325', '#f9875a'];
const SOFT_COLORS = ['#f9ece1', '#d8f1fb', '#fef6d3'];

export const INFOTUTE_BLOCKS: Record<string, BlockDef> = {
  it_demo: {
    label: 'Infotute · Demo request form',
    defaults: () => ({ type: 'it_demo', props: { submitLabel: 'Submit Request' }, style: {} }),
    render: (b) => <DemoSection submitLabel={b.props.submitLabel} />,
  },
  it_contact: {
    label: 'Infotute · Contact details & form',
    defaults: () => ({ type: 'it_contact', props: { showDetails: true, submitLabel: 'Send Message' }, style: {} }),
    render: (b) => <ContactSection showDetails={b.props.showDetails !== false} submitLabel={b.props.submitLabel} />,
  },
  it_hero: {
    label: 'Infotute · Hero',
    defaults: () => ({
      type: 'it_hero',
      props: {
        logo: '/theme/images/logo.png', eyebrow: 'aids in', heading: 'Empowering Education to Shape the future of Tomorrow.',
        primaryCta: { label: 'Partner Us', href: '/partner' }, secondaryCta: { label: 'Request a Demo', href: '/demo' },
        image: { url: `${T}/main-slider/content-image-1.png`, alt: 'Students' },
      },
      style: {},
    }),
    render: (b) => (
      <div className="relative overflow-hidden bg-mint pb-28 pt-12 lg:pt-16">
        <Layer src={`${T}/main-slider/pattern-2.png`} className="left-[180px] top-[60px] hidden h-[692px] w-[778px] lg:block" />
        <Layer src={`${T}/main-slider/pattern-3.png`} className="bottom-[180px] left-0 hidden h-[287px] w-[150px] lg:block" />
        <Layer src={`${T}/main-slider/pattern-4.png`} className="bottom-5 left-0 hidden h-[357px] w-[169px] lg:block" />
        <Layer src={`${T}/main-slider/pattern-5.png`} className="bottom-[120px] left-[170px] hidden h-[72px] w-[89px] lg:block" />
        <Layer src={`${T}/main-slider/pattern-6.png`} className="bottom-[170px] right-[100px] hidden h-[61px] w-[65px] lg:block" />
        <Layer src={`${T}/main-slider/pattern-8.png`} className="right-[100px] top-[100px] hidden h-[372px] w-[431px] lg:block" />
        <Layer src={`${T}/main-slider/pattern-9.png`} className="-bottom-5 right-0 h-[90px] w-full bg-repeat-x" />
        <div className="relative mx-auto grid max-w-[1200px] items-center gap-10 px-6 lg:grid-cols-[7fr_5fr]">
          <div>
            <div className="relative mb-8 inline-flex items-end gap-1 font-heading text-[22px]">
              <span className="absolute inset-x-0 bottom-0 -z-0 h-2.5 bg-[#f0eac0]" />
              {b.props.logo && <img src={b.props.logo} alt="Infotute" className="relative h-[52px]" />}
              <E blockId={b.id} path="eyebrow" value={b.props.eyebrow} className="relative uppercase" />
            </div>
            <E blockId={b.id} path="heading" value={b.props.heading} tag="h1" className="mb-9 font-heading text-5xl font-bold leading-[1.02] text-navy md:text-7xl lg:text-[85px]" />
            <div className="flex flex-wrap items-center gap-6">
              <SafeLink href={b.props.primaryCta?.href} className="btn-pill bg-brand"><E blockId={b.id} path="primaryCta.label" value={b.props.primaryCta?.label} /></SafeLink>
              <SafeLink href={b.props.secondaryCta?.href} className="border-b border-navy font-heading text-xl font-medium uppercase text-navy transition-colors hover:text-brand"><E blockId={b.id} path="secondaryCta.label" value={b.props.secondaryCta?.label} /></SafeLink>
            </div>
          </div>
          <div className="relative">
            <Layer src={`${T}/main-slider/pattern-7.png`} className="-right-10 -top-12 h-[359px] w-[485px]" />
            {b.props.image?.url && <img src={b.props.image.url} alt={b.props.image.alt || ''} className="relative mx-auto w-full max-w-[520px]" />}
          </div>
        </div>
      </div>
    ),
  },

  it_about: {
    label: 'Infotute · About collage',
    defaults: () => ({
      type: 'it_about',
      props: {
        pill: 'About us', heading: 'ENRICHING THE EDUCATION MANAGEMENT',
        lead: 'Infotute is a comprehensive platform comprising of Administrative and Academic functions and enhances communication among the stakeholders of an institute.',
        text: 'Infotute is designed for today’s emerging world in managing educational activities and meet up for the needs of future.',
        features: [{ icon: `${T}/icons/feature-11.png`, title: 'Online Admission' }, { icon: `${T}/icons/feature-22.png`, title: 'Online Payment' }],
        cta: { label: 'Robust Technology', href: '/data-security' },
        images: [`${T}/resource/about-55.png`, `${T}/resource/about-44.jpg`, `${T}/resource/about-66.jpg`],
      },
      style: {},
    }),
    render: (b) => (
      <div className="relative overflow-hidden py-20">
        <Layer src={`${T}/icons/pattern-15.png`} className="right-0 top-0 hidden h-full w-1/2 lg:block" />
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 lg:grid-cols-2">
          <div className="relative mx-auto h-[420px] w-full max-w-[560px] sm:h-[560px]">
            <Layer src={`${T}/background/pattern-15.png`} className="inset-0" />
            {b.props.images?.[0] && <img src={b.props.images[0]} alt="" className="absolute left-[20%] top-0 w-[62%] rounded-2xl" />}
            {b.props.images?.[1] && <img src={b.props.images[1]} alt="" className="absolute left-0 top-[18%] w-[40%] rounded-2xl shadow-lg" />}
            {b.props.images?.[2] && <img src={b.props.images[2]} alt="" className="absolute left-[46%] top-[52%] w-[40%] rounded-2xl shadow-lg" />}
          </div>
          <div className="relative">
            <Pill b={b} value={b.props.pill} />
            <E blockId={b.id} path="heading" value={b.props.heading} tag="h2" className="mb-6 font-heading text-4xl font-bold uppercase leading-[1.1] md:text-5xl" />
            <E blockId={b.id} path="lead" value={b.props.lead} tag="p" className="mb-4 text-lg leading-8" />
            <E blockId={b.id} path="text" value={b.props.text} tag="p" className="mb-8 leading-7 text-slate-600" />
            <div className="mb-10 grid gap-6 sm:grid-cols-2">
              {(b.props.features || []).map((f: any, i: number) => (
                <div key={i} className="flex items-center gap-4"><img src={f.icon} alt="" className="h-10 w-10 object-contain" /><E blockId={b.id} path={`features.${i}.title`} value={f.title} tag="strong" className="font-heading text-xl" /></div>
              ))}
            </div>
            <SafeLink href={b.props.cta?.href} className="btn-pill bg-navy"><E blockId={b.id} path="cta.label" value={b.props.cta?.label} /></SafeLink>
          </div>
        </div>
      </div>
    ),
  },

  it_modules: {
    label: 'Infotute · Three module cards',
    defaults: () => ({
      type: 'it_modules',
      props: {
        pill: 'Our Modules', heading: 'The core functions of Infotute have been classified into\nthree categories',
        cards: [
          { icon: `${T}/icons/program-11.png`, title: 'Academic Management System', text: 'Infotute allows an institute to manage its day –to-day academic functions and operations in an easy and efficient way', image: `${T}/resource/academic.jpg`, href: '/academic' },
          { icon: `${T}/icons/program-22.png`, title: 'Administrative Management System', text: 'Infotute empowers an Administrator with accurate data and analytics for organising the processes productively', image: `${T}/resource/admin.jpg`, href: '/administrative' },
          { icon: `${T}/icons/program-33.png`, title: 'Communication Management System', text: 'Infotute communication management helps all stakeholders to share data & information with one another', image: `${T}/resource/comm.jpg`, href: '/communication' },
        ],
      },
      style: {},
    }),
    render: (b) => (
      <div className="relative overflow-hidden bg-sky py-20">
        <div aria-hidden className="absolute -bottom-8 -right-24 h-[430px] w-[430px] rounded-full bg-cream" />
        <div className="relative mx-auto max-w-[1200px] px-6">
          <div className="mb-12 text-center">
            <Pill b={b} value={b.props.pill} />
            <E blockId={b.id} path="heading" value={b.props.heading} tag="h2" className="mx-auto max-w-4xl whitespace-pre-line font-heading text-4xl font-bold leading-[1.1] md:text-5xl" />
          </div>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {(b.props.cards || []).map((c: any, i: number) => (
              <div key={i} className="rounded-xl px-8 pb-11 pt-9 text-white" style={{ background: CARD_COLORS[i % 3] }}>
                <img src={c.icon} alt="" className="mb-8 h-[83px] w-[83px] rounded-full bg-white object-contain" />
                <h4 className="mb-3 font-heading text-[26px] font-semibold leading-tight"><SafeLink href={c.href}><E blockId={b.id} path={`cards.${i}.title`} value={c.title} /></SafeLink></h4>
                <E blockId={b.id} path={`cards.${i}.text`} value={c.text} tag="p" className="mb-6 leading-7 text-white/90" />
                {c.image && <SafeLink href={c.href}><img src={c.image} alt={c.title} loading="lazy" className="w-full rounded-xl" /></SafeLink>}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
  },

  it_mission: {
    label: 'Infotute · Image + message',
    defaults: () => ({
      type: 'it_mission',
      props: {
        heading: 'INTEGRATED EDUCATION MANAGEMENT SYSTEM',
        bold: 'Our ERP is designed to deliver complete automation to institutes, thus allowing administrators to manage resources and augmenting them for higher productive results.',
        text: 'The end result of all true learning is change. Learning is the avenue to future for destiny belongs to those who prepare in the present.',
        cta: { label: 'Support & Service', href: '/support' }, image: `${T}/resource/mission.png`,
      },
      style: {},
    }),
    render: (b) => (
      <div className="relative overflow-hidden py-20">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 lg:grid-cols-2">
          <div>
            <E blockId={b.id} path="heading" value={b.props.heading} tag="h2" className="mb-6 font-heading text-4xl font-bold uppercase leading-[1.1] md:text-5xl" />
            <E blockId={b.id} path="bold" value={b.props.bold} tag="p" className="mb-5 text-lg leading-8" />
            <E blockId={b.id} path="text" value={b.props.text} tag="p" className="mb-8 leading-7 text-slate-600" />
            <SafeLink href={b.props.cta?.href} className="btn-pill bg-brand"><E blockId={b.id} path="cta.label" value={b.props.cta?.label} /></SafeLink>
          </div>
          {b.props.image && <img src={b.props.image} alt="" loading="lazy" className="mx-auto w-full max-w-[560px]" />}
        </div>
      </div>
    ),
  },

  it_product: {
    label: 'Infotute · Product line cards',
    defaults: () => ({
      type: 'it_product',
      props: {
        pill: 'Product Line', heading: 'Our Forte to Excellence',
        cards: [
          { title: 'Education Management', text: 'Automation applied to an organisation magnifies its efficiency. All the process are integrated and brought to a common platform for real time data analysis and assessment.', image: `${T}/resource/educationmgt.jpg`, href: '/administrative' },
          { title: 'Online Class', text: 'Technology aided Online Class embraces graphical representations, pictures, online videos, notes, assignments and worksheets, which can be accessed round the clock.', image: `${T}/resource/onlineclass.jpg`, href: '/academic' },
          { title: 'Mobile Apps', text: 'We develop your business ideas into amazing and profitable mobile products and help transform your business into a prosperous mobile enterprise, using mobile apps built by us.', image: `${T}/resource/mobileapp.jpg`, href: '/communication' },
        ],
      },
      style: {},
    }),
    render: (b) => (
      <div className="relative overflow-hidden py-20" style={url(`${T}/background/pattern-18.png`)}>
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="mb-12 text-center"><Pill b={b} value={b.props.pill} /><E blockId={b.id} path="heading" value={b.props.heading} tag="h2" className="font-heading text-4xl font-bold md:text-5xl" /></div>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {(b.props.cards || []).map((c: any, i: number) => (
              <div key={i} className="rounded-[25px] px-8 pb-12 pt-14" style={{ background: SOFT_COLORS[i % 3] }}>
                <h4 className="mb-4 font-heading text-[26px] font-bold"><SafeLink href={c.href}><E blockId={b.id} path={`cards.${i}.title`} value={c.title} /></SafeLink></h4>
                <E blockId={b.id} path={`cards.${i}.text`} value={c.text} tag="p" className="mb-6 leading-7 text-slate-700" />
                {c.image && <img src={c.image} alt={c.title} loading="lazy" className="w-full rounded-xl" />}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
  },

  it_security: {
    label: 'Infotute · Security tiles',
    defaults: () => ({
      type: 'it_security',
      props: {
        heading: 'Data Security', text: 'We employ some of the most advanced technology for Internet security available today.',
        cta: { label: 'Explore More', href: '/data-security' },
        items: [
          { icon: 'flaticon-teaching', title: 'SSL (Secure Sockets Layer)' }, { icon: 'flaticon-graduation-cap', title: 'RDS Encryption' },
          { icon: 'flaticon-bullhorn', title: '128–256-bit encryption' }, { icon: 'flaticon-padlock-1', title: 'Firewall' },
        ],
      },
      style: {},
    }),
    render: (b) => {
      const tint = ['#f1f9f4', '#fdf3ec', '#fdf6e4', '#eef5fd'];
      const ink = ['#59c18c', '#f9875a', '#f5b81c', '#4a90e2'];
      return (
        <div className="relative overflow-hidden py-20">
          <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 lg:grid-cols-[5fr_7fr]">
            <div>
              <E blockId={b.id} path="heading" value={b.props.heading} tag="h2" className="mb-5 font-heading text-4xl font-bold md:text-5xl" />
              <E blockId={b.id} path="text" value={b.props.text} tag="p" className="mb-8 text-lg leading-8" />
              <SafeLink href={b.props.cta?.href} className="btn-pill bg-navy"><E blockId={b.id} path="cta.label" value={b.props.cta?.label} /></SafeLink>
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              {(b.props.items || []).map((it: any, i: number) => (
                <div key={i} className={`rounded-2xl bg-white px-4 py-9 text-center shadow-[0_0_15px_rgba(0,0,0,0.10)] ${i % 2 ? 'sm:mt-8' : ''}`}>
                  <span className={`${it.icon} mx-auto mb-4 flex h-[100px] w-[100px] items-center justify-center rounded-full text-[52px]`} style={{ background: tint[i % 4], color: ink[i % 4] }} />
                  <E blockId={b.id} path={`items.${i}.title`} value={it.title} tag="h4" className="font-heading text-[22px] font-semibold" />
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    },
  },

  it_clients: {
    label: 'Infotute · Client logos',
    defaults: () => ({
      type: 'it_clients',
      props: {
        heading: 'Our Esteemed Clients', text: '',
        logos: [{ url: '/theme/clients/loyola.png', alt: 'Loyola School' }, { url: '/theme/clients/sas.png', alt: "St. Anthony's E.M. High School" }, { url: '/theme/clients/sunrise.png', alt: 'Sunrise English High School' }],
      },
      style: {},
    }),
    render: (b) => (
      <div className="py-16">
        <div className="mx-auto max-w-[1200px] px-6 text-center">
          <E blockId={b.id} path="heading" value={b.props.heading} tag="h2" className="font-heading text-4xl font-bold" />
          {b.props.text && <E blockId={b.id} path="text" value={b.props.text} tag="p" className="mx-auto mt-4 max-w-2xl" />}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-10">
            {(b.props.logos || []).map((l: any, i: number) => <img key={i} src={l.url} alt={l.alt || ''} loading="lazy" className="h-40 w-40 object-contain" />)}
          </div>
        </div>
      </div>
    ),
  },

  // ---- inner-page blocks ----
  it_page_title: {
    label: 'Infotute · Page title',
    defaults: () => ({ type: 'it_page_title', props: { title: 'Page title', subtitle: '' }, style: {} }),
    render: (b) => (
      <div className="relative overflow-hidden bg-mint py-16 md:py-24">
        <Layer src={`${T}/main-slider/pattern-2.png`} className="left-[10%] top-0 hidden h-[692px] w-[778px] opacity-70 lg:block" />
        <Layer src={`${T}/main-slider/pattern-9.png`} className="-bottom-5 right-0 h-[90px] w-full bg-repeat-x" />
        <div className="relative mx-auto max-w-[1200px] px-6">
          <E blockId={b.id} path="title" value={b.props.title} tag="h1" className="font-heading text-5xl font-bold md:text-6xl" />
          {b.props.subtitle && <E blockId={b.id} path="subtitle" value={b.props.subtitle} tag="p" className="mt-4 max-w-2xl text-lg text-slate-600" />}
          <p className="mt-5 text-sm text-slate-500"><SafeLink href="/" className="hover:text-brand">Home</SafeLink> &nbsp;/&nbsp; {b.props.title}</p>
        </div>
      </div>
    ),
  },

  // Flexible text section: optional pill + heading, paragraphs, and coloured idea cards
  it_text: {
    label: 'Infotute · Text & idea cards',
    defaults: () => ({ type: 'it_text', props: { pill: '', heading: 'Heading', paragraphs: ['Write your content here.'], itemsHeading: '', items: [], dark: false }, style: {} }),
    render: (b) => (
      <div className="py-14 md:py-16">
        <div className="mx-auto max-w-[1000px] px-6">
          <Pill b={b} value={b.props.pill} />
          {b.props.heading && <E blockId={b.id} path="heading" value={b.props.heading} tag="h2" className="mb-6 font-heading text-3xl font-bold md:text-4xl" />}
          {(b.props.paragraphs || []).map((p: string, i: number) => <E key={i} blockId={b.id} path={`paragraphs.${i}`} value={p} tag="p" className="mb-4 whitespace-pre-line text-[17px] leading-8 text-slate-700" />)}
        </div>
        {!!b.props.items?.length && (
          <div className="mx-auto mt-8 max-w-[1200px] px-6">
            {b.props.itemsHeading && <E blockId={b.id} path="itemsHeading" value={b.props.itemsHeading} tag="h3" className="mb-6 text-center font-heading text-2xl font-bold uppercase tracking-wide text-brand" />}
            <div className="grid gap-6 md:grid-cols-3">
              {b.props.items.map((it: any, i: number) => (
                <div key={i} className="rounded-[22px] p-8" style={{ background: SOFT_COLORS[i % 3] }}>
                  <E blockId={b.id} path={`items.${i}.title`} value={it.title} tag="h4" className="mb-3 font-heading text-2xl font-bold" />
                  <E blockId={b.id} path={`items.${i}.text`} value={it.text} tag="p" className="leading-7 text-slate-700" />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    ),
  },

  it_stats: {
    label: 'Infotute · Highlights',
    defaults: () => ({ type: 'it_stats', props: { pill: '', heading: '', items: [{ value: '360', label: 'Degree Evaluation' }] }, style: { bg: '#f6fbf8' } }),
    render: (b) => (
      <div className="py-14">
        <div className="mx-auto max-w-[1200px] px-6">
          {(b.props.pill || b.props.heading) && <div className="mb-8 text-center"><Pill b={b} value={b.props.pill} />{b.props.heading && <E blockId={b.id} path="heading" value={b.props.heading} tag="h2" className="font-heading text-3xl font-bold md:text-4xl" />}</div>}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {(b.props.items || []).map((it: any, i: number) => (
              <div key={i} className="rounded-2xl bg-white p-8 text-center shadow-[0_0_15px_rgba(0,0,0,0.08)]">
                <E blockId={b.id} path={`items.${i}.value`} value={it.value} tag="p" className="font-heading text-5xl font-bold text-brand" />
                <E blockId={b.id} path={`items.${i}.label`} value={it.label} tag="p" className="mt-2 font-heading text-lg font-semibold" />
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
  },

  it_progress: {
    label: 'Infotute · Progress bars',
    defaults: () => ({ type: 'it_progress', props: { pill: '', heading: 'Heading', text: '', bars: [{ label: 'Label', value: 90 }] }, style: {} }),
    render: (b) => (
      <div className="py-14">
        <div className="mx-auto max-w-[800px] px-6">
          <Pill b={b} value={b.props.pill} />
          <E blockId={b.id} path="heading" value={b.props.heading} tag="h2" className="mb-4 font-heading text-3xl font-bold md:text-4xl" />
          {b.props.text && <E blockId={b.id} path="text" value={b.props.text} tag="p" className="mb-8 leading-8 text-slate-700" />}
          <div className="space-y-6">
            {(b.props.bars || []).map((bar: any, i: number) => (
              <div key={i}>
                <div className="mb-2 flex justify-between font-heading text-lg font-semibold"><E blockId={b.id} path={`bars.${i}.label`} value={bar.label} /><span>{bar.value}%</span></div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, Number(bar.value) || 0)}%` }} /></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
  },

  it_faq: {
    label: 'Infotute · FAQ accordion',
    defaults: () => ({ type: 'it_faq', props: { pill: 'Primary FAQ', heading: 'Frequently asked questions', items: [{ q: 'Question?', a: 'Answer.' }] }, style: {} }),
    render: (b) => (
      <div className="py-14">
        <div className="mx-auto max-w-[900px] px-6">
          <div className="mb-8 text-center"><Pill b={b} value={b.props.pill} /><E blockId={b.id} path="heading" value={b.props.heading} tag="h2" className="font-heading text-3xl font-bold md:text-4xl" /></div>
          <div className="space-y-4">
            {(b.props.items || []).map((it: any, i: number) => (
              <details key={i} className="group rounded-2xl border border-slate-200 bg-white p-5 open:bg-mint" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-heading text-xl font-semibold">
                  <E blockId={b.id} path={`items.${i}.q`} value={it.q} /><span aria-hidden className="text-brand transition-transform group-open:rotate-45">+</span>
                </summary>
                <E blockId={b.id} path={`items.${i}.a`} value={it.a} tag="p" className="mt-3 leading-7 text-slate-700" />
              </details>
            ))}
          </div>
        </div>
      </div>
    ),
  },
};
