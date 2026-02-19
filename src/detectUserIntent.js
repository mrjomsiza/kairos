export const detectUserIntent = (text = "") => {
    const t = text.toLowerCase().trim();
  
    // Quick exit
    if (!t) return "Edit";
  
    // Settings keywords (strong signals)
    const settingsKeywords = [
      "domain", "subdomain", "custom domain",
      "publish", "deploy", "go live", "live",
      "seo", "meta", "title tag", "description tag", "og", "open graph",
      "favicon", "icon", "logo",
      "analytics", "pixel", "facebook pixel", "google analytics", "gtm",
      "cookie", "privacy", "terms",
      "email", "smtp", "contact form", "form submissions",
      "theme", "font", "typography", "colors", "palette",
      "settings", "site settings", "website settings",
      "billing", "plan", "subscription",
      "language", "timezone",
      "password", "lock", "protected", "members",
      "backup", "export", "import", "change website name"
    ];
  
    // Edit keywords (content/layout/page changes)
    const editKeywords = [
      "edit", "change", "update", "rewrite",
      "add", "remove", "delete", "replace",
      "make it", "move", "resize",
      "section", "hero", "about", "services", "pricing", "testimonials", "contact",
      "button", "nav", "navbar", "footer", "header",
      "image", "photo", "gallery", "background",
      "layout", "spacing", "padding", "margin",
      "copy", "text", "headline", "title", "paragraph",
      "page", "home", "landing"
    ];
  
    // Score approach (more robust than first-match)
    const score = (keywords) =>
      keywords.reduce((acc, kw) => (t.includes(kw) ? acc + 1 : acc), 0);
  
    const settingsScore = score(settingsKeywords);
    const editScore = score(editKeywords);
  
    // If both match, Settings wins if it’s clearly about publish/domain/seo
    const strongSettings = /(publish|domain|seo|analytics|pixel|cookie|privacy|terms|billing|subscription)/.test(t);
  
    if (strongSettings) return "Settings";
    if (settingsScore > editScore) return "Settings";
    return "Edit";
  };
  