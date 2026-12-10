(() => {
  const production = ['clientsteady.com', 'www.clientsteady.com'].includes(location.hostname);
  const id = 'G-48BKH9YFZB';
  const key = 'clientsteady-analytics-v2';
  const toggle = document.querySelector('[data-analytics-toggle]');
  const disableKey = 'ga-disable-' + id;
  let analytics = false;
  let choice = readPreference();

  function readPreference() {
    try {
      const value = localStorage.getItem(key);
      return value === 'allow' || value === 'decline' ? value : null;
    } catch {
      return null;
    }
  }

  function savePreference(value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      // The choice still applies to this page when storage is unavailable.
      return false;
    }
  }

  function campaignQuery() {
    const params = new URLSearchParams(location.search);
    const allowed = new URLSearchParams();
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
      const value = params.get(key);
      if (value && /^[a-zA-Z0-9_-]{1,100}$/.test(value)) allowed.set(key, value);
    }
    return allowed.size ? '?' + allowed.toString() : '';
  }

  function startAnalytics() {
    if (analytics || !production) return;
    analytics = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', id, {
      page_location: location.origin + location.pathname + campaignQuery(),
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);

    window._hsq = window._hsq || [];
    window._hsq.push(['doNotTrack', { track: true }]);
    const hubspot = document.createElement('script');
    hubspot.id = 'hs-script-loader';
    hubspot.async = true;
    hubspot.defer = true;
    hubspot.src = 'https://js-na2.hs-scripts.com/247030634.js';
    document.head.append(hubspot);

    const event = document.body.dataset.pageEvent;
    if (event) track(event);
  }
  function track(name) {
    if (analytics && !window['ga-disable-' + id]) window.gtag('event', name);
  }

  function applyPreference() {
    window[disableKey] = choice !== 'allow' || !production;
    if (production && choice !== 'allow' && analytics) {
      window._hsq = window._hsq || [];
      window._hsq.push(['doNotTrack']);
      window._hsp = window._hsp || [];
      window._hsp.push(['revokeCookieConsent']);
    }
    if (!window[disableKey]) startAnalytics();
  }

  applyPreference();

  if (toggle) {
    const panel = document.createElement('section');
    panel.id = 'analytics-consent';
    panel.className = 'analytics-consent';
    panel.setAttribute('aria-labelledby', 'analytics-consent-title');
    panel.innerHTML = `
      <div>
        <h2 id="analytics-consent-title" tabindex="-1">We use cookies</h2>
        <p>We use Google Analytics and HubSpot cookies to understand how visitors use ClientSteady and improve our website. You can accept or reject optional cookies. Change your choice anytime in Analytics preferences.</p>
      </div>
      <div class="analytics-consent-actions">
        <button type="button" data-consent-choice="allow">Accept all</button>
        <button type="button" data-consent-choice="decline">Reject optional</button>
        <a href="/rental-privacy.html">Privacy Policy</a>
      </div>`;
    const status = document.createElement('p');
    status.className = 'analytics-consent-status';
    status.setAttribute('role', 'status');
    document.body.prepend(panel, status);
    toggle.hidden = false;

    function showPanel(open) {
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
    }

    showPanel(choice === null);

    toggle.addEventListener('click', () => {
      if (!panel.hidden) {
        showPanel(false);
        return;
      }
      showPanel(true);
      panel.querySelector('h2').focus({ preventScroll: true });
    });

    panel.addEventListener('keydown', event => {
      if (event.key === 'Escape' && choice !== null) {
        showPanel(false);
        toggle.focus();
      }
    });

    panel.querySelectorAll('[data-consent-choice]').forEach(button => {
      button.addEventListener('click', () => {
        const previous = choice;
        const openedFromFooter = panel.contains(document.activeElement) && choice !== null;
        choice = button.dataset.consentChoice;
        const persisted = savePreference(choice);
        applyPreference();
        showPanel(false);
        const nextFocus = openedFromFooter ? toggle :
          document.querySelector('.skip, main, h1') || toggle;
        nextFocus.focus({ preventScroll: true });
        status.textContent = choice === 'allow'
          ? 'Analytics preference saved: accepted.'
          : 'Analytics preference saved: declined.';
        if (persisted && production && analytics && previous === 'allow' && choice === 'decline') {
          // Unload any third-party tag code already running in this document.
          location.reload();
        }
      });
    });

    window.addEventListener('storage', event => {
      if (event.key !== key && event.key !== null) return;
      const wasActive = analytics && choice === 'allow';
      choice = readPreference();
      applyPreference();
      if (wasActive && choice !== 'allow') location.reload();
      if (!panel.hidden && choice !== null && panel.contains(document.activeElement)) {
        toggle.focus({ preventScroll: true });
      }
      showPanel(choice === null);
    });
  }

  document.querySelectorAll('[data-event]').forEach(link => {
    link.addEventListener('click', () => track(link.dataset.event));
  });
  const pricing = document.querySelector('#pricing h2');
  if (pricing && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting) && analytics && !window['ga-disable-' + id]) {
        track('view_pricing');
        observer.disconnect();
      }
    });
    observer.observe(pricing);
  }
  const form = document.querySelector('#inquiry');
  if (form) {
    const listing = form.querySelector('#listing');
    // Normalize before native URL validation, including paste and keyboard submit.
    listing.type = 'text';
    function normalizeListing() {
      const raw = listing.value.trim();
      listing.setCustomValidity('');
      if (!raw) return;
      try {
        if (/\s/.test(raw)) throw new Error('Whitespace');
        const url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
        if (!['http:', 'https:'].includes(url.protocol) ||
            !url.hostname.includes('.') || url.username || url.password ||
            !/^[a-z0-9.-]+$/i.test(url.hostname) ||
            /(^|\.)-|-(\.|$)|\.\./.test(url.hostname) ||
            !/\.[a-z]{2,}$/i.test(url.hostname)) throw new Error('Invalid address');
        listing.value = url.href;
      } catch {
        listing.setCustomValidity('Enter a valid listing or website address, such as vrbo.com/123456.');
      }
    }
    listing.addEventListener('input', () => listing.setCustomValidity(''));
    listing.addEventListener('blur', normalizeListing);
    form.addEventListener('focusin', () => track('audit_form_start'), { once: true });
    const fallback = document.querySelector('#inquiry-email-fallback');
    fallback.addEventListener('click', () => track('audit_email_open'));
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      const status = document.querySelector('#inquiry-status');
      normalizeListing();
      if (!listing.reportValidity()) return;
      const fields = new FormData(form);
      button.disabled = true;
      fallback.hidden = true;
      status.hidden = false;
      status.textContent = 'Sending your inquiry…';
      try {
        const response = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(fields),
          signal: AbortSignal.timeout(12000)
        });
        if (!response.ok) throw new Error('Inquiry endpoint did not accept the submission.');
        track('audit_submit');
        location.assign(form.action);
      } catch {
        const body = [
          'Name: ' + fields.get('name'),
          'Email: ' + fields.get('email'),
          'Listing: ' + fields.get('listing'),
          'Goals: ' + fields.get('notes')
        ].join('\n');
        fallback.href = 'mailto:hello@clientsteady.com?subject=' +
          encodeURIComponent('Property marketing audit') + '&body=' + encodeURIComponent(body);
        fallback.hidden = false;
        status.textContent = 'We could not confirm your inquiry. You can try again or open an email draft below.';
        button.disabled = false;
      }
    });
  }
  const handoff = document.querySelector('[data-demo-handoff]');
  if (handoff) {
    handoff.addEventListener('click', () => {
      document.querySelector('#booking-status').hidden = false;
      document.querySelector('[data-demo-status]').textContent = 'This is a fictional property. No reservation is available.';
      handoff.setAttribute('aria-expanded', 'true');
    });
  }
})();
