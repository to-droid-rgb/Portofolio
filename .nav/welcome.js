// A small card at the bottom of the screen on phones and tablets, until it is closed.
// It stays away for the rest of the visit.
const KEY = 'desktop-reminder';
const seen = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
const remember = () => { try { sessionStorage.setItem(KEY, '1'); } catch { /* storage is blocked: it shows again on reload */ } };

export function welcome() {
  if (!matchMedia('(pointer: coarse) and (max-width: 64rem)').matches || seen()) return;

  const card = document.createElement('aside');
  card.className = 'welcome';
  card.setAttribute('aria-label', 'Reminder');
  card.innerHTML = `
    <p>Use desktop for the best experience</p>
    <button type="button" aria-label="Close reminder"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  card.querySelector('button').onclick = () => {
    remember();
    card.classList.add('leaving');
    setTimeout(() => card.remove(), 300);
  };
  document.body.append(card);
}
