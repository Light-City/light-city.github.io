// Record identifiable arrivals using the site's existing Material/GA4 tag.
// A referral does not imply that an answer cited the destination.
(() => {
  if (!Array.isArray(window.dataLayer)) return
  const domains = {
    'chatgpt.com': 'chatgpt',
    'chat.openai.com': 'chatgpt',
    'perplexity.ai': 'perplexity',
    'claude.ai': 'claude',
    'gemini.google.com': 'gemini',
    'copilot.microsoft.com': 'copilot',
    'grok.com': 'grok',
    'chat.deepseek.com': 'deepseek',
    'kimi.com': 'kimi',
    'doubao.com': 'doubao',
  }
  function identify(host) {
    for (const [domain, service] of Object.entries(domains)) {
      if (host === domain || host.endsWith('.' + domain)) return service
    }
  }

  const nav = window.performance?.getEntriesByType?.('navigation')[0]
  if (nav && nav.type !== 'navigate') return
  const ref = document.referrer ? new URL(document.referrer) : null
  if (ref && ref.origin === location.origin) return

  const referral = ref && identify(ref.hostname)
  const campaign = new URLSearchParams(location.search).get('utm_source') || ''
  const service = referral || identify(campaign.toLowerCase())
  if (!service) return

  // Only send fixed labels. No prompts, raw referrers or UTM values.
  function track() {
    window.dataLayer.push(arguments)
  }
  track('event', 'ai_referral_' + service, {
    ai_signal: referral ? 'referrer' : 'utm',
    ai_language: document.documentElement.lang,
  })
})()
