// Seeds the CMS with the content and structure of the ORIGINAL Infotute website (typos corrected).
// Safe to re-run: existing pages/settings/menus are left alone so CMS edits are not lost.
// To force-reset the seeded pages/settings/menus to the originals: SEED_RESET=1 node src/seed.js
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import crypto from 'crypto';
import { User, Page, Menu, WebsiteSettings, ErpModule, InstitutionCategory } from './models.js';
import { connectDb } from './db.js';

await connectDb();
const RESET = process.env.SEED_RESET === '1';

const email = (process.env.ADMIN_EMAIL || '').toLowerCase();
const pw = process.env.ADMIN_PASSWORD || '';
if (!email || pw.length < 12) { console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (>=12 chars)'); process.exit(1); }
if (!(await User.findOne({ email }))) {
  await User.create({ name: 'Super Admin', email, role: 'super_admin', passwordHash: await bcrypt.hash(pw, 12) });
}

async function ensure(Model, filter, doc) {
  const exists = await Model.findOne(filter);
  if (exists && !RESET) return console.log('kept existing', JSON.stringify(filter));
  await Model.findOneAndUpdate(filter, doc, { upsert: true });
  console.log(exists ? 'reset' : 'created', JSON.stringify(filter));
}

// ---------- Global settings (from the original site) ----------
await ensure(WebsiteSettings, { key: 'global' }, {
  key: 'global',
  data: {
    siteName: 'Infotute',
    logo: '/theme/images/logo.png',
    brand: { primary: '#43b97d', accent: '#ffe00c' },
    fonts: { heading: 'Glory', body: 'Lato' },
    headerBadge: 'Request a Demo',
    announcement: { enabled: false, text: '' },
    contact: {
      address: '502, Protech Center, Ganeshguri, Guwahati, Assam, 781006',
      phone: '+91 361 3564253', mobile: '+91 88223 43762',
      emails: ['infotute365@gmail.com', 'info@apexaspire.in'],
      hours: 'Monday to Saturday: 9.00am to 6.00pm', whatsapp: '918822343762', mapEmbed: '',
    },
    social: {},
    externalApps: { erpLogin: '', studentPortal: '', parentPortal: '', teacherPortal: '', adminPortal: '', support: '', docs: '', onboarding: '' },
    analytics: { gaId: '' },
  },
});

await ensure(Menu, { key: 'header' }, { key: 'header', items: [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/about' },
  { label: 'Trademark', href: '/academic', children: [
    { label: 'Academics', href: '/academic' }, { label: 'Administration', href: '/administrative' }, { label: 'Communication', href: '/communication' } ] },
  { label: 'Contact', href: '/contact', children: [
    { label: 'Contact Us', href: '/contact' }, { label: 'Partner with Us', href: '/partner' }, { label: 'FAQ', href: '/faq' } ] },
] });
await ensure(Menu, { key: 'footer' }, { key: 'footer', items: [
  { label: 'Support & Service', href: '/support' }, { label: 'Data Security', href: '/data-security' }, { label: 'Request a Demo', href: '/demo' },
] });

// ---------- Block helpers ----------
const B = (type, props, style = {}) => ({ id: crypto.randomBytes(4).toString('hex'), type, props, style, children: [] });
const title = (t, subtitle = '') => B('it_page_title', { title: t, subtitle });
const text = (props) => B('it_text', { pill: '', heading: '', paragraphs: [], itemsHeading: '', items: [], ...props });

async function page(slug, ttl, blocks, { status = 'published', seo = {} } = {}) {
  await ensure(Page, { slug }, { title: ttl, slug, status, draftBlocks: blocks, publishedBlocks: status === 'published' ? blocks : [], seo });
}

// ---------- Home ----------
const I2 = '/theme/images2';
await page('home', 'Home', [
  B('it_hero', {
    logo: '/theme/images/logo.png', eyebrow: 'aids in', heading: 'Empowering Education to Shape the future of Tomorrow.',
    primaryCta: { label: 'Partner Us', href: '/partner' }, secondaryCta: { label: 'Request a Demo', href: '/demo' },
    image: { url: `${I2}/main-slider/content-image-1.png`, alt: 'Students' },
  }),
  B('it_about', {
    pill: 'About us', heading: 'ENRICHING THE EDUCATION MANAGEMENT',
    lead: 'Infotute is a comprehensive platform comprising of Administrative and Academic functions and enhances communication among the stakeholders of an institute.',
    text: 'Infotute is designed for today’s emerging world in managing educational activities and meet up for the needs of future.',
    features: [{ icon: `${I2}/icons/feature-11.png`, title: 'Online Admission' }, { icon: `${I2}/icons/feature-22.png`, title: 'Online Payment' }],
    cta: { label: 'Robust Technology', href: '/data-security' },
    images: [`${I2}/resource/about-55.png`, `${I2}/resource/about-44.jpg`, `${I2}/resource/about-66.jpg`],
  }),
  B('it_modules', {
    pill: 'Our Modules', heading: 'The core functions of Infotute have been classified into\nthree categories',
    cards: [
      { icon: `${I2}/icons/program-11.png`, title: 'Academic Management System', text: 'Infotute allows an institute to manage its day-to-day academic functions and operations in an easy and efficient way', image: `${I2}/resource/academic.jpg`, href: '/academic' },
      { icon: `${I2}/icons/program-22.png`, title: 'Administrative Management System', text: 'Infotute empowers an Administrator with accurate data and analytics for organising the processes productively', image: `${I2}/resource/admin.jpg`, href: '/administrative' },
      { icon: `${I2}/icons/program-33.png`, title: 'Communication Management System', text: 'Infotute communication management helps all stakeholders to share data & information with one another', image: `${I2}/resource/comm.jpg`, href: '/communication' },
    ],
  }),
  B('it_mission', {
    heading: 'INTEGRATED EDUCATION MANAGEMENT SYSTEM',
    bold: 'Our ERP is designed to deliver complete automation to institutes, thus allowing administrators to manage resources and augmenting them for higher productive results.',
    text: 'The end result of all true learning is change. Learning is the avenue to future for destiny belongs to those who prepare in the present.',
    cta: { label: 'Support & Service', href: '/support' }, image: `${I2}/resource/mission.png`,
  }),
  B('it_product', {
    pill: 'Product Line', heading: 'Our Forte to Excellence',
    cards: [
      { title: 'Education Management', text: 'Automation applied to an organisation magnifies its efficiency. All the process are integrated and brought to a common platform for real time data analysis and assessment.', image: `${I2}/resource/educationmgt.jpg`, href: '/administrative' },
      { title: 'Online Class', text: 'Technology aided Online Class embraces graphical representations, pictures, online videos, notes, assignments and worksheets, which can be accessed round the clock.', image: `${I2}/resource/onlineclass.jpg`, href: '/academic' },
      { title: 'Mobile Apps', text: 'We develop your business ideas into amazing and profitable mobile products and help transform your business into a prosperous mobile enterprise, using mobile apps built by us.', image: `${I2}/resource/mobileapp.jpg`, href: '/communication' },
    ],
  }),
  B('it_security', {
    heading: 'Data Security', text: 'We employ some of the most advanced technology for Internet security available today.',
    cta: { label: 'Explore More', href: '/data-security' },
    items: [
      { icon: 'flaticon-teaching', title: 'SSL (Secure Sockets Layer)' }, { icon: 'flaticon-graduation-cap', title: 'RDS Encryption' },
      { icon: 'flaticon-bullhorn', title: '128–256-bit encryption' }, { icon: 'flaticon-padlock-1', title: 'Firewall' },
    ],
  }),
  B('it_clients', {
    heading: 'Our Esteemed Clients', text: '',
    logos: [{ url: '/theme/clients/loyola.png', alt: 'Loyola School' }, { url: '/theme/clients/sas.png', alt: 'St. Anthony’s E.M. High School' }, { url: '/theme/clients/sunrise.png', alt: 'Sunrise English High School' }],
  }),
], {
  seo: { title: 'Infotute | Education Management System', description: 'Infotute is a comprehensive platform comprising Administrative and Academic functions that enhances communication among the stakeholders of an institute.' },
});

// ---------- Inner pages ----------
await page('about', 'About Us', [
  title('About Us'),
  text({ pill: 'Continuous Research and Development', heading: '', paragraphs: ['Infotute was developed with a continuous research, data analysis, technological insights, innovations and market feedback to integrate and enrich the education process.'] }),
  text({ pill: 'The Journey', heading: 'Well Begun Is Half Done', paragraphs: ['Infotute ERP solution is the result of our long-term industry experience, technological competence and innovations with feedback from various institutions.'] }),
  B('it_stats', { items: [{ value: '360°', label: 'Degree Evaluation' }, { value: 'Dedicated', label: 'Cloud Storage' }, { value: 'Multi', label: 'Device Accessibility' }, { value: 'ETR', label: 'Based Support' }] }, { bg: '#f6fbf8' }),
  B('it_progress', { pill: 'Competitive Advantage', heading: 'Experience the difference that makes us Special', text: 'Infotute ERP solution is designed and developed keeping in mind the huge challenging activities faced by an institute in managing its tedious tasks.', bars: [{ label: 'Simple', value: 90 }, { label: 'Dependable', value: 95 }, { label: 'Adaptable', value: 92 }] }),
]);

const idea = (name, ttl, intro, items) => page(name, ttl, [
  title(ttl),
  text({ pill: ttl.replace('Management', 'Task and Functions'), heading: '', paragraphs: intro, itemsHeading: 'Awesome Idea', items }),
]);

await idea('academic', 'Academic Management', [
  'Infotute allows an institute to manage its day-to-day academic functions and operations in an easy and efficient way. It facilitates complete learning process, perfect curriculum planning and students learning journey.',
  'Infotute helps to develop a students learning outcome and regulates the academic workflow.',
  'The main functions of the academic head is the development and management of different courses. He is responsible for scheduling of lesson plan, assessment and grading.',
], [
  { title: 'Course Management', text: 'Infotute is designed to focus on today’s changes in academic system and can create and manage any format of course structure. It has a complete dynamic course management module which helps an institute to create course as per their needs.' },
  { title: 'Assessment and Grading', text: 'Infotute’s Assessment and Grading module significantly reduces the workload and time spent by faculty on manual process. The facilitator can now create and manage different types of assessment like homework, assignment, workshop, class quiz and grade the same.' },
  { title: 'Attendance and Progress', text: 'Infotute provides automated control of attendance compatible with cloud based Biometric and RFID software for institutes. It ensures real time and accurate attendance data for the institute.' },
]);

await idea('administrative', 'Administrative Management', [
  'Infotute empowers an Administrator with accurate data and analytics for organising the processes productively. Automation, simplification and easy accessibility of data compounds to time bound and precise management decisions, thereby ensuring efficiency and scalability.',
  'The core function of the administration is to coordinate all administrative processes. It manages budgets, policies, events and resolving conflicts and other issues, as and when they arise.',
], [
  { title: 'Campus View', text: 'Graphical representation of physical infrastructure of the institute will enable the administrator to keep a track regarding the progression of a class. It can also be integrated with other modules like timetable and examination management aiding him to manage the resources methodically from his desk.' },
  { title: 'Paperless Pre-Admission', text: 'Infotute pre-admission is designed to handle admission process from advertisement to enrolment, seamlessly in an online and paperless manner. Institute can create their own admission process and have complete control over them.' },
  { title: 'Asset Allocation', text: 'The stock, inventory, issue and purchase of different assets can be monitored by the institute and budgeted accordingly.' },
]);

await idea('communication', 'Communication Management', [
  'Effective communication is one of the most important epitome for the success of any organisation. Infotute’s communication management enables each and every stakeholders of an institution to share information and stay connective with each other.',
  'The communication management acts as a seamless and real time communication among various stakeholders through different communication channels like email, messages and notification alerts.',
], [
  { title: 'Active Participation', text: 'Infotute’s communication management module dispenses effective knowledge and information among different stakeholders. The end user are better informed about any decisions of the management, and can suggest their opinions through internal mail and discussions for the smooth functioning of the institution.' },
  { title: 'Data Accessibility', text: 'Infotute’s communication management module enables instant data accessibility and communication across web and mobile app to each and every stakeholders.' },
  { title: 'Event Participation', text: 'Infotute enables an institute to arrange and organise both digital and manual events like webinars, virtual career counselling, seminars, conference, quiz, exhibitions through the portal. Suitable feedback forms can be formatted and designed for the same.' },
]);

await page('faq', 'FAQ', [
  title('FAQ', 'Get Answers to Your Questions.'),
  B('it_faq', { pill: 'Primary FAQ', heading: 'Curiosity is the beginning of Innovation and Wisdom', items: [
    { q: 'What is Infotute?', a: 'Infotute is an educational management application, which creates an ecosystem with all the stakeholders related to an institution and provides easy access to everything that is required in a student’s career.' },
    { q: 'How to login into the system?', a: 'A parent / student / teacher can easily log in into the application by using their registered mobile number.' },
    { q: 'Do I have to use two applications if I have two children studying in the same school?', a: 'No, you can manage that using one application.' },
    { q: 'How can I log in into the system if my mobile number is not registered?', a: 'You should immediately contact your school authority.' },
    { q: 'How can I install the application?', a: 'You can install the mobile application from the Play Store of Android version by searching the application in your required school name, or install through the link provided to you.' },
    { q: 'Can I login through the web application?', a: 'Yes, definitely. You can login into the web application by typing the given URL and using your credentials.' },
    { q: 'Can I access the application offline?', a: 'No, you need to have internet access.' },
    { q: 'What do I do if I am unable to access the application?', a: 'Check your internet connectivity. If it is fine and the problem persists, kindly contact your school admin, or contact us after verifying your credentials.' },
  ] }),
]);

await page('support', 'Supports and Services', [
  title('Supports and Services', 'The goal as a company is to have customer service that is not just the best but legendary.'),
  B('it_progress', { pill: 'Our Status Value', heading: 'Experience the service that makes us special', text: 'Our dedicated support team provides both Online and Onsite Support to all the Stakeholders.', bars: [{ label: 'Technical Support', value: 90 }, { label: 'Training Support', value: 95 }, { label: 'Email Support', value: 90 }] }),
  text({ pill: 'Our Support Deliverables', paragraphs: ['Our dedicated team provides support right from implementation, product queries, training and assistance.'], items: [
    { title: 'Helpdesk', text: 'We provide support through our help desk number 0361-3564253 from 09:00 hrs – 18:00 hrs from Monday to Saturday.' },
    { title: 'Training', text: 'Our expert manpower can guide you through online and offline resolution whenever required.' },
    { title: 'Email Support', text: 'Additionally, you can write to us at support@infotute.com regarding any queries or assistance.' },
  ] }),
  text({ heading: 'Infotute Ticketing Service Resolution', paragraphs: ['We are coming up with a ticketing service resolution from the app for real-time tracking and response.'], items: [
    { title: 'Unique ID', text: 'Every ticket generates a unique id which is shared with the end user. It helps in maintaining transparency and tracking the resolution status.' },
    { title: 'General Queries', text: 'Solves queries regarding usage of various modules, training and product information.' },
    { title: 'Feedback', text: 'As a satisfied customer is the best critic for an organisation, we value your feedback and suggestions for the refinement in our process and delivery.' },
  ] }),
]);

await page('data-security', 'Data Security', [
  title('Data Security'),
  text({ heading: 'Infotute Cloud Security and Back up', paragraphs: [
    'From students’ admission to graduation and alumni, Infotute provides an integrated solution to its stakeholders in order to manage and provide solutions to your biggest challenges. Our education modules are built for any educational institution under any board or university to enjoy the benefits of cloud power.' ] }),
  text({ heading: 'Protecting your data with AWS cloud power security.', paragraphs: [
    'Infotute secure cloud environment is hosted on Amazon Web Services (AWS) cloud. Together with AWS we ensure that our client security is our top most priority. As an Infotute client, one will benefit from a data centre and robust network architecture built to meet the requirements of an organisation.' ] }),
  text({ heading: 'Infrastructure Security.', paragraphs: [
    'Together with AWS, Infotute provides several security capabilities and services to increase privacy and control network access. These include:',
    '• Network firewalls built into Amazon VPC', '• Encryption in transit with TLS across all services.' ] }),
  text({ heading: 'Backups and Disaster Recovery', paragraphs: [
    'Infotute has a robust Disaster Recovery Plan that fully complements with the rich services offered by AWS. Through the use of advanced secure backup technologies, data replication and failover facilities, Infotute helps perform daily backups and retain each day’s backup. This provides quick recovery, data integrity and availability in the event of a recovery incident on any day.' ] }),
  text({ heading: 'Data Security Measurements', paragraphs: ['The traits and hallmarks of our Infotute data security components'], items: [
    { title: 'SSL', text: 'We secure all your information for any type of payment gateway integration with SSL technology. SSL (Secure Sockets Layer) and its successor, TLS (Transport Layer Security), are protocols for establishing authenticated and encrypted links between networked computers.' },
    { title: 'RDS Encryption', text: 'With RDS-encrypted resources, data is encrypted at rest, including the underlying storage for a database (DB) instance, its automated backups, read replicas, and snapshots. This capability uses the open standard AES-256 encryption algorithm to encrypt your data, which is transparent to our database engine.' },
    { title: '128–256-bit Encryption', text: 'Data security is our prime concern and we deliver the best option to our application with 128-256-bit encryption. The main difference between 128 and 256-bit encryption algorithms is the length of the secret key that they use. As a result, a brute force attack against an AES-256 key is much harder than against an AES-128 key.' },
    { title: 'Firewall', text: 'We provide a firewall to our application, which helps protect your network by filtering traffic and blocking outsiders from getting unauthorized access to the private data on your computer.' },
  ] }),
]);

const CONTACT_INTRO = 'Contact us to experience the power of digital spectrum. We are responsive to your queries and requirements and would always love to hear from you. Infotute is designed for today’s emerging world in managing educational activities and meet up for the needs of future.';
await page('contact', 'Contact Us', [
  title('Contact Us'),
  text({ paragraphs: [CONTACT_INTRO] }),
  B('it_contact', { showDetails: true, submitLabel: 'Send Message' }),
]);
await page('demo', 'Request a Demo', [
  title('Request a Demo', 'Tell us about your institution and we will arrange a walkthrough.'),
  B('it_demo', { submitLabel: 'Submit Request' }),
]);

await page('partner', 'Partner Us', [
  title('Partner Us'),
  text({ pill: 'Collaborate with us', heading: 'Join Us to create future', paragraphs: [
    'We believe that continuous collaboration with relevant partners is an integral part of our continuous growth and evolution.',
    'An investment in knowledge pays best interest.',
    '“Coming together is a beginning, staying together is progress and working together is success.” — Henry Ford' ] }),
  text({ heading: 'Empanelment', paragraphs: ['We invite serious and committed organisations, consultants and individuals to ally with us in this journey.'] }),
]);

// Original App Terms & Conditions: it names one specific school and reads as that school's admission agreement,
// so it is seeded as a DRAFT for review rather than published.
const terms = JSON.parse(fs.readFileSync(new URL('./seed-data/terms.json', import.meta.url), 'utf8'));
await page('terms', 'App Terms & Conditions', [title('App Terms & Conditions'), text({ paragraphs: terms })], { status: 'draft' });

// ---------- Modules & categories (names taken from the original site's module groups) ----------
const modules = [
  ['Academic Management', 'academic', 'Manage day-to-day academic functions and operations in an easy and efficient way.'],
  ['Administrative Management', 'administrative', 'Accurate data and analytics for organising institutional processes productively.'],
  ['Communication Management', 'communication', 'Helps all stakeholders share data and information with one another.'],
  ['Online Admission', 'administrative', 'Paperless pre-admission from advertisement to enrolment, with institute-defined admission process.'],
  ['Online Payment', 'administrative', 'Online payment of fees.'],
  ['Campus View', 'administrative', 'Graphical representation of the institute infrastructure to track class progression.'],
  ['Asset Allocation', 'administrative', 'Monitor stock, inventory, issue and purchase of assets.'],
  ['Online Class', 'academic', 'Online classes with graphics, videos, notes, assignments and worksheets accessible round the clock.'],
];
let i = 0;
for (const [name, group, summary] of modules) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  if (!(await ErpModule.findOne({ slug }))) await ErpModule.create({ name, slug, group, summary, order: i, published: true });
  i++;
}
for (const [name, slug] of [['School Management ERP', 'school'], ['College Management ERP', 'college'], ['Coaching Institute Management', 'coaching'], ['Training Centre Management', 'training'], ['Multi-Branch Institution Management', 'multi-branch']]) {
  if (!(await InstitutionCategory.findOne({ slug }))) await InstitutionCategory.create({ name, slug, summary: '', published: false, order: 0 });
}

console.log('Seed complete');
await mongoose.disconnect();
