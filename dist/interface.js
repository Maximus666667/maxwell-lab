// Presentation-only controls. Physics, scene construction and camera are owned by app.js.
const toggle = document.querySelector('#toggle-panel');
toggle.addEventListener('click', () => {
  const hidden = document.body.classList.toggle('panel-hidden');
  toggle.setAttribute('aria-expanded', String(!hidden));
  toggle.textContent = hidden ? 'Показать панель' : 'Скрыть панель';
});
const experiment = document.querySelector('#experiment');
function showWorkTitle() {
  const [number, title] = experiment.selectedOptions[0].textContent.split(' · ');
  document.querySelector('#work-number').textContent = `Работа ${number}`;
  document.querySelector('#work-title').textContent = title;
}
experiment.addEventListener('change', showWorkTitle);
showWorkTitle();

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
