const viewMenu = document.querySelector('.view-menu');
document.addEventListener('click', event => {
  if (viewMenu.open && (!viewMenu.contains(event.target) || event.target.closest('.view-options button'))) {
    viewMenu.open = false;
  }
});
viewMenu.addEventListener('keydown', event => {
  if (event.key === 'Escape' && viewMenu.open) {
    viewMenu.open = false;
    viewMenu.querySelector('summary').focus();
  }
});

const welcome = document.querySelector('#welcome-overlay');
let welcomeClosing = false;
function closeWelcome() {
  if (welcomeClosing) return;
  welcomeClosing = true;
  welcome.classList.add('is-closing');
  welcome.addEventListener('transitionend', () => welcome.remove(), { once: true });
  window.setTimeout(() => welcome.remove(), 500);
  document.removeEventListener('keydown', closeWelcome);
}
welcome.addEventListener('pointerdown', closeWelcome);
document.addEventListener('keydown', closeWelcome);
welcome.focus();
