(() => {
  const production = ['clientsteady.com', 'www.clientsteady.com'].includes(location.hostname);
  const id = 'G-48BKH9YFZB';
  const key = 'clientsteady-analytics';
  const controls = document.querySelector('[data-analytics-settings]');
  let analytics = false;
  function preference(value) {
    try {
      if (value) localStorage.setItem(key, value);
      else return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function startAnalytics() {
    if (analytics || !production) return;
    analytics = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', id, {
      page_location: location.origin + location.pathname,
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);

    const event = document.body.dataset.pageEvent;
    if (event) track(event);
  }
  function track(name) {
    if (analytics && !window['ga-disable-' + id]) window.gtag('event', name);
  }

  if (controls && production) {
    const saved = preference();
    const choices = controls.querySelector('[data-analytics-choices]');
    const toggle = controls.querySelector('[data-analytics-toggle]');
    const status = controls.querySelector('[role="status"]');
    controls.hidden = false;
    choices.hidden = Boolean(saved);
    toggle.setAttribute('aria-expanded', String(!saved));
    if (saved === 'allow') startAnalytics();

    toggle.addEventListener('click', () => {
      choices.hidden = !choices.hidden;
      toggle.setAttribute('aria-expanded', String(!choices.hidden));
    });
    controls.querySelectorAll('[data-choice]').forEach(button => {
      button.addEventListener('click', () => {
        const allow = button.dataset.choice === 'allow';
        preference(allow ? 'allow' : 'decline');
        window['ga-disable-' + id] = !allow;
        if (allow) startAnalytics();
        choices.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
        status.textContent = allow ? 'Website analytics enabled.' : 'Website analytics disabled.';
      });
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
    form.addEventListener('focusin', () => track('audit_form_start'), { once: true });
    const fallback = document.querySelector('#inquiry-email-fallback');
    fallback.addEventListener('click', () => track('audit_email_open'));
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      const status = document.querySelector('#inquiry-status');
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
