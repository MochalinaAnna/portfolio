const walk = document.querySelector('.walk');
const options = [...walk.querySelectorAll('button')];
function chooseScreen(selected) {
  for (const option of options) {
    const active = option === selected;
    option.setAttribute('aria-pressed', String(active));
    document.getElementById(option.getAttribute('aria-controls')).hidden = !active;
  }
}
options.forEach(option => option.onclick = () => chooseScreen(option));
chooseScreen(options[0]);
walk.hidden = false;
const colorHint = document.querySelector('.tones + .hint');
document.querySelectorAll('.tones button').forEach(button => {
  const hex = button.textContent;
  button.setAttribute('aria-label', 'Скопировать цвет ' + hex);
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(hex);
      colorHint.textContent = 'Скопировано ' + hex;
    } catch {
      colorHint.textContent = 'Код цвета для копирования ' + hex;
    }
  };
});

// Return to the last screen viewed in the full-size gallery.
const lightbox = document.querySelector('#zoom');
lightbox.addEventListener('close', () => {
  const src = lightbox.querySelector('img').src;
  const selected = options.find(option =>
    document.getElementById(option.getAttribute('aria-controls')).querySelector('a').href === src);
  if (selected) {
    chooseScreen(selected);
    document.getElementById(selected.getAttribute('aria-controls')).querySelector('a').focus({preventScroll:true});
  }
});
