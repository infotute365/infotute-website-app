import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const opts = { timestamps: true };

export const ROLES = ['super_admin', 'admin', 'content_editor', 'product_manager', 'sales_manager'];

// Permission map: role -> permitted resources
export const PERMISSIONS = {
  super_admin: ['*'],
  admin: ['pages', 'modules', 'features', 'categories', 'pricing', 'blog', 'testimonials', 'media', 'enquiries', 'seo', 'menus', 'settings', 'revisions', 'logs'],
  content_editor: ['pages', 'blog', 'media', 'testimonials', 'seo'],
  product_manager: ['modules', 'features', 'categories', 'pricing', 'media'],
  sales_manager: ['enquiries'],
};

export const User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, index: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ROLES, default: 'content_editor' },
  active: { type: Boolean, default: true },
  lastLoginAt: Date,
}, opts));

// A block is a flexible document; children enable nested rows/columns.
const BlockSchema = new Schema({
  id: { type: String, required: true },
  type: { type: String, required: true }, // hero, heading_text, image_text, columns, feature_cards, ...
  props: { type: Schema.Types.Mixed, default: {} },   // content (editable text, images, links)
  style: { type: Schema.Types.Mixed, default: {} },   // bg, padding, margin, align, font
  responsive: { type: Schema.Types.Mixed, default: {} }, // per-breakpoint overrides {tablet:{}, mobile:{}}
  children: [Schema.Types.Mixed],
}, { _id: false });

export const Page = model('Page', new Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true, index: true },
  status: { type: String, enum: ['draft', 'published', 'scheduled'], default: 'draft', index: true },
  publishAt: Date,
  draftBlocks: [BlockSchema],     // working copy edited in builder
  publishedBlocks: [BlockSchema], // live copy
  seo: { title: String, description: String, ogImage: String, canonical: String, noindex: Boolean },
  template: String,
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, opts));

export const ContentRevision = model('ContentRevision', new Schema({
  entity: { type: String, index: true },
  entityId: { type: Schema.Types.ObjectId, index: true },
  snapshot: Schema.Types.Mixed,
  note: String,
  by: { type: Schema.Types.ObjectId, ref: 'User' },
}, opts));

export const ErpModule = model('ErpModule', new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  group: { type: String, enum: ['academic', 'administrative', 'communication', 'other'], default: 'other' },
  summary: String,
  intro: String,
  icon: String,
  keyFeatures: [String],
  benefits: [String],
  workflow: [{ title: String, description: String }],
  screenshots: [{ url: String, alt: String, isMockup: { type: Boolean, default: true } }],
  related: [{ type: Schema.Types.ObjectId, ref: 'ErpModule' }],
  order: { type: Number, default: 0 },
  published: { type: Boolean, default: false },
  seo: { title: String, description: String },
}, opts));

export const Feature = model('Feature', new Schema({
  title: String, description: String, icon: String, category: String,
  order: { type: Number, default: 0 }, published: { type: Boolean, default: true },
}, opts));

export const InstitutionCategory = model('InstitutionCategory', new Schema({
  name: String, slug: { type: String, unique: true }, summary: String, body: String,
  blocks: [Schema.Types.Mixed], order: Number, published: { type: Boolean, default: false },
}, opts));

export const PricingPlan = model('PricingPlan', new Schema({
  name: String, description: String,
  priceLabel: String,            // admin-entered; empty => "Request a Quote"
  setupCharge: String, duration: String,
  requestQuote: { type: Boolean, default: true },
  modules: [String], features: [{ label: String, included: Boolean }],
  cta: { label: String, href: String },
  order: Number, published: { type: Boolean, default: false },
}, opts));

export const BlogCategory = model('BlogCategory', new Schema({ name: String, slug: { type: String, unique: true } }, opts));
export const Blog = model('Blog', new Schema({
  title: String, slug: { type: String, unique: true }, excerpt: String, body: String,
  coverImage: String, category: { type: Schema.Types.ObjectId, ref: 'BlogCategory' },
  status: { type: String, enum: ['draft', 'published', 'scheduled'], default: 'draft' },
  publishAt: Date, seo: { title: String, description: String },
  author: { type: Schema.Types.ObjectId, ref: 'User' },
}, opts));
Blog.schema.index({ title: 'text', excerpt: 'text', body: 'text' });

export const Testimonial = model('Testimonial', new Schema({
  quote: String, name: String, designation: String, institution: String, photo: String,
  published: { type: Boolean, default: false },
}, opts));

export const Media = model('Media', new Schema({
  filename: String, originalName: String, mime: String, size: Number,
  url: String, variants: [{ width: Number, url: String, format: String }],
  alt: { type: String, default: '' }, width: Number, height: Number,
  uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, opts));

export const DemoRequest = model('DemoRequest', new Schema({
  reference: { type: String, unique: true, index: true },
  institutionName: String, contactPerson: String, designation: String,
  email: String, mobile: String, institutionType: String, studentCount: String,
  currentSystem: String, modulesOfInterest: [String], message: String,
  status: { type: String, enum: ['new', 'contacted', 'qualified', 'closed'], default: 'new' },
  notes: String, ip: String,
}, opts));

export const ContactRequest = model('ContactRequest', new Schema({
  reference: { type: String, unique: true },
  name: String, email: String, phone: String, subject: String, message: String,
  status: { type: String, enum: ['new', 'replied', 'closed'], default: 'new' }, ip: String,
}, opts));

export const Menu = model('Menu', new Schema({
  key: { type: String, unique: true }, // header, footer
  items: [Schema.Types.Mixed],         // {label, href, children:[]}
}, opts));

// Single document keyed 'global': logo, brand colours, fonts, contact, social, announcement, external app URLs
export const WebsiteSettings = model('WebsiteSettings', new Schema({
  key: { type: String, default: 'global', unique: true },
  data: { type: Schema.Types.Mixed, default: {} },
}, opts));

export const ActivityLog = model('ActivityLog', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  action: String, entity: String, entityId: String, meta: Schema.Types.Mixed,
}, opts));
