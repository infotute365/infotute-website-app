import { ResourceScreen } from './Resource';

// The generic screen edits SEO as a small JSON object to keep one form component for every resource.
const seoJson = { key: 'seo', label: 'SEO (JSON: {"title":"","description":""})', type: 'json' as const };

export const ModulesScreen = () => (
  <ResourceScreen title="ERP Modules" endpoint="modules" singular="module" slugFrom="name"
    columns={[{ key: 'name', label: 'Name' }, { key: 'group', label: 'Group' }, { key: 'order', label: 'Order' }, { key: 'published', label: 'Status', badge: true }]}
    defaults={{ name: '', slug: '', group: 'other', summary: '', intro: '', icon: '', keyFeatures: [], benefits: [], workflow: [], screenshots: [], order: 0, published: false, seo: {} }}
    fields={[
      { key: 'name', label: 'Name' }, { key: 'slug', label: 'URL slug', help: 'Page will be /solutions/<slug>' },
      { key: 'group', label: 'Group', type: 'select', options: ['academic', 'administrative', 'communication', 'other'] },
      { key: 'summary', label: 'Short summary (cards)', type: 'textarea' }, { key: 'intro', label: 'Module introduction', type: 'textarea' },
      { key: 'icon', label: 'Icon', type: 'media' },
      { key: 'keyFeatures', label: 'Key features (one per line)', type: 'lines' }, { key: 'benefits', label: 'Benefits (one per line)', type: 'lines' },
      { key: 'workflow', label: 'Workflow steps', type: 'json', help: '[{"title":"","description":""}]' },
      { key: 'screenshots', label: 'Screenshots', type: 'json', help: '[{"url":"","alt":"","isMockup":false}] — set isMockup true for illustrations so they are labelled' },
      { key: 'order', label: 'Display order', type: 'number' }, seoJson,
      { key: 'published', label: 'Published', type: 'checkbox' },
    ]} />
);

export const FeaturesScreen = () => (
  <ResourceScreen title="Features" endpoint="features" singular="feature"
    columns={[{ key: 'title', label: 'Title' }, { key: 'category', label: 'Category' }, { key: 'published', label: 'Status', badge: true }]}
    defaults={{ title: '', description: '', icon: '', category: 'Administration', order: 0, published: true }}
    fields={[
      { key: 'title', label: 'Title' }, { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'category', label: 'Category', type: 'select', options: ['Administration', 'Academics', 'Student Management', 'Finance', 'Communication', 'Reporting', 'Security and Access Control'] },
      { key: 'icon', label: 'Icon', type: 'media' }, { key: 'order', label: 'Order', type: 'number' }, { key: 'published', label: 'Published', type: 'checkbox' },
    ]} />
);

export const CategoriesScreen = () => (
  <ResourceScreen title="Institution Categories" endpoint="categories" singular="category" slugFrom="name"
    columns={[{ key: 'name', label: 'Name' }, { key: 'slug', label: 'Slug' }, { key: 'published', label: 'Status', badge: true }]}
    defaults={{ name: '', slug: '', summary: '', body: '', order: 0, published: false }}
    fields={[
      { key: 'name', label: 'Name' }, { key: 'slug', label: 'URL slug' }, { key: 'summary', label: 'Summary', type: 'textarea' },
      { key: 'body', label: 'Workflows and capabilities', type: 'textarea' }, { key: 'order', label: 'Order', type: 'number' }, { key: 'published', label: 'Published', type: 'checkbox' },
    ]} />
);

export const PricingScreen = () => (
  <ResourceScreen title="Pricing & Plans" endpoint="pricing" singular="plan"
    columns={[{ key: 'name', label: 'Plan' }, { key: 'priceLabel', label: 'Price' }, { key: 'requestQuote', label: 'Quote only' }, { key: 'published', label: 'Status', badge: true }]}
    defaults={{ name: '', description: '', priceLabel: '', setupCharge: '', duration: '', requestQuote: true, modules: [], features: [], cta: { label: 'Request a Quote', href: '/demo' }, order: 0, published: false }}
    fields={[
      { key: 'name', label: 'Plan name' }, { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'requestQuote', label: 'Show "Request a Quote" instead of a price', type: 'checkbox' },
      { key: 'priceLabel', label: 'Price label', help: 'Shown only when quote mode is off. Enter exactly what you want displayed.' },
      { key: 'setupCharge', label: 'Setup charges' }, { key: 'duration', label: 'Subscription duration' },
      { key: 'modules', label: 'Included modules (one per line)', type: 'lines' },
      { key: 'features', label: 'Feature comparison', type: 'json', help: '[{"label":"","included":true}]' },
      { key: 'cta', label: 'Button', type: 'json', help: '{"label":"","href":""}' },
      { key: 'order', label: 'Order', type: 'number' }, { key: 'published', label: 'Published', type: 'checkbox' },
    ]} />
);

export const BlogScreen = () => (
  <ResourceScreen title="Blog & Articles" endpoint="blogs" singular="article" slugFrom="title"
    columns={[{ key: 'title', label: 'Title' }, { key: 'category', label: 'Category' }, { key: 'status', label: 'Status', badge: true }]}
    defaults={{ title: '', slug: '', excerpt: '', body: '', coverImage: '', status: 'draft', seo: {} }}
    fields={[
      { key: 'title', label: 'Title' }, { key: 'slug', label: 'URL slug' },
      { key: 'category', label: 'Category', type: 'ref', refEndpoint: 'blog-categories' },
      { key: 'excerpt', label: 'Excerpt', type: 'textarea' }, { key: 'coverImage', label: 'Cover image', type: 'media' },
      { key: 'body', label: 'Article body (basic HTML allowed; unsafe tags are stripped)', type: 'textarea' },
      { key: 'status', label: 'Status', type: 'select', options: ['draft', 'published'] }, seoJson,
    ]} />
);

export const BlogCategoriesScreen = () => (
  <ResourceScreen title="Blog Categories" endpoint="blog-categories" singular="category" slugFrom="name"
    columns={[{ key: 'name', label: 'Name' }, { key: 'slug', label: 'Slug' }]}
    defaults={{ name: '', slug: '' }} fields={[{ key: 'name', label: 'Name' }, { key: 'slug', label: 'URL slug' }]} />
);

export const TestimonialsScreen = () => (
  <ResourceScreen title="Testimonials" endpoint="testimonials" singular="testimonial"
    columns={[{ key: 'name', label: 'Name' }, { key: 'institution', label: 'Institution' }, { key: 'published', label: 'Status', badge: true }]}
    defaults={{ quote: '', name: '', designation: '', institution: '', photo: '', published: false }}
    fields={[
      { key: 'quote', label: 'Quote (use only real, permitted customer feedback)', type: 'textarea' }, { key: 'name', label: 'Name' },
      { key: 'designation', label: 'Designation' }, { key: 'institution', label: 'Institution' }, { key: 'photo', label: 'Photo', type: 'media' },
      { key: 'published', label: 'Published', type: 'checkbox' },
    ]} />
);
