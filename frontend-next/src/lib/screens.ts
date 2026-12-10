import { NEXT_SCREENS_REGISTRY } from '../screens';

export const VALID_SCREENS = Object.keys(NEXT_SCREENS_REGISTRY);

function sanitizeSsrTemplateHtml(html: string): string {
  return html
    // Strip all baked-in static dummy table rows from SSR HTML so dummy data NEVER flashes before hydration
    .replace(/(<tbody\b[^>]*>)[\s\S]*?(<\/tbody>)/gi, '$1$2')
    // Replace static hardcoded header user name on SSR
    .replace(/م\.\s*فهد السديري/g, 'مدير النظام')
    // Hide baked-in static "4 عاجل" sidebar pill on SSR
    .replace(/>(\s*4\s*عاجل\s*)</g, ' style="display:none">$1<');
}

export function loadScreenParts(screenName: string): {
  bodyHtml: string;
  inlineScripts: string[];
} {
  const normalized = (screenName || 'live-ops').replace(/_/g, '-');
  const screenDef =
    NEXT_SCREENS_REGISTRY[normalized] ||
    NEXT_SCREENS_REGISTRY[screenName] ||
    NEXT_SCREENS_REGISTRY['live-ops'];

  return {
    bodyHtml: sanitizeSsrTemplateHtml(screenDef.bodyHtml),
    inlineScripts: screenDef.inlineScripts,
  };
}
