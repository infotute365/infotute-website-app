// Mirrors backend PERMISSIONS. The server is the real gate; this only hides links a role can't use.
export const PERMS: Record<string, string[]> = {
  super_admin: ['*'],
  admin: ['pages', 'modules', 'features', 'categories', 'pricing', 'blog', 'testimonials', 'media', 'enquiries', 'seo', 'menus', 'settings', 'revisions', 'logs'],
  content_editor: ['pages', 'blog', 'media', 'testimonials', 'seo'],
  product_manager: ['modules', 'features', 'categories', 'pricing', 'media'],
  sales_manager: ['enquiries'],
};
export const allowed = (role: string | undefined, resource: string) =>
  !!role && (PERMS[role]?.includes('*') || PERMS[role]?.includes(resource));

export const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Administrator', admin: 'Administrator', content_editor: 'Content Editor',
  product_manager: 'Product Manager', sales_manager: 'Sales Manager',
};
