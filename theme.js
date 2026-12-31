(() => {
  const key = 'chec-sla-appearance';
  const device = matchMedia('(prefers-color-scheme: dark)');
  let preference = 'system';
  try { preference = localStorage.getItem(key) || 'system'; } catch {}
  function apply(value) {
    preference = ['light','dark'].includes(value) ? value : 'system';
    document.documentElement.dataset.theme = preference === 'system'
      ? (device.matches ? 'dark' : 'light') : preference;
    const control = document.getElementById('appearance');
    if (control) control.value = preference;
  }
  apply(preference);
  device.addEventListener('change', () => apply(preference));
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) apply(event.newValue);
  });
  document.addEventListener('DOMContentLoaded', () => {
    const control = document.getElementById('appearance');
    if (!control) return;
    control.value = preference;
    control.addEventListener('change', () => {
      apply(control.value);
      try { localStorage.setItem(key, preference); } catch {}
      const frame = document.querySelector('#mapPanel iframe');
      if (frame?.contentDocument) frame.contentDocument.documentElement.dataset.theme = document.documentElement.dataset.theme;
    });
  });
})();
