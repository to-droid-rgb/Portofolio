// On phones the browser's own video bar covers most of a small video, so each one
// starts with a single play button. The normal controls come back once it is tapped.
export function play() {
  if (!matchMedia('(max-width: 40rem)').matches) return;
  document.querySelectorAll('.slot video[controls]').forEach(video => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'play';
    button.setAttribute('aria-label', `Play ${video.getAttribute('aria-label')}`);
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
    button.onclick = () => {
      video.controls = true;
      video.style.objectFit = 'contain'; // nothing is cropped while it plays
      button.remove();
      video.focus({ preventScroll: true });
      video.play().catch(() => {}); // the controls are there if the browser refuses
    };
    video.controls = false;
    video.after(button);
  });
}
