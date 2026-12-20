// Guide pages: the paste box opens the cleaner on the home page with the text in the
// #fragment, which browsers never send to the server.
for (const form of document.querySelectorAll('form.try')) {
  form.addEventListener('submit', (e) => {
    const input = form.querySelector('input');
    const text = input.value.trim();
    e.preventDefault();
    if (!text) return input.focus();
    location.href = '/#text=' + encodeURIComponent(text);
  });
}

// Article citations: open the folded source list before jumping to the source.
const sources = document.getElementById('sources');
if (sources) {
  for (const a of document.querySelectorAll('sup.ref a')) a.addEventListener('click', () => (sources.open = true));
  if (/^#src-\d+$/.test(location.hash)) sources.open = true;
}

// "Buy me a coffee" sheet (same markup as the home page; only present when donate.json has addresses)
const donate = document.getElementById('donate');
if (donate) {
  const open = () => {
    if (!donate.open) donate.showModal();
  };
  document.getElementById('donate-open')?.addEventListener('click', open);
  document.getElementById('donate-close').addEventListener('click', () => donate.close());
  donate.addEventListener('click', (e) => {
    if (e.target === donate) donate.close();
  });
  donate.addEventListener('close', () => {
    if (location.hash === '#donate') history.replaceState(null, '', location.pathname + location.search);
  });
  for (const tab of donate.querySelectorAll('.dn-tab')) {
    tab.addEventListener('click', () => {
      for (const t of donate.querySelectorAll('.dn-tab')) t.setAttribute('aria-selected', String(t === tab));
      for (const p of donate.querySelectorAll('.dn-panel')) p.hidden = p.dataset.coin !== tab.dataset.coin;
    });
  }
  for (const btn of donate.querySelectorAll('.dn-copy')) {
    btn.addEventListener('click', async () => {
      const label = btn.querySelector('span');
      try {
        await navigator.clipboard.writeText(btn.dataset.addr);
      } catch {
        label.textContent = 'Long-press the address to copy it';
        return;
      }
      btn.classList.add('copied');
      label.textContent = 'Address copied';
      setTimeout(() => {
        btn.classList.remove('copied');
        label.textContent = 'Copy address';
      }, 1800);
    });
  }
  if (location.hash === '#donate') open();
  window.addEventListener('hashchange', () => {
    if (location.hash === '#donate') open();
  });
}
