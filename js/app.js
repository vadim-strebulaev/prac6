const root = document.documentElement;
const themeToggle = document.querySelector('#theme-toggle');
const dialog = document.querySelector('#settings-dialog');

function toggleTheme() {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  themeToggle.setAttribute('aria-pressed', String(next === 'dark'));
  themeToggle.textContent = next === 'dark' ? '☀️ Светлая тема' : '🌙 Сменить тему';
}
themeToggle.addEventListener('click', toggleTheme);

// Нативный диалог сам ограничивает фокус и возвращает его после закрытия.
for (const trigger of document.querySelectorAll('#open-dialog, [data-open-dialog]')) {
  trigger.addEventListener('click', () => dialog.showModal());
}

const form = document.querySelector('#demo-form');
const messages = {
  'user-name': ['Укажите имя для сохранения изменений', 'Введите имя сотрудника.'],
  'user-email': ['Мы отправим подтверждение на эту почту', 'Введите корректный адрес электронной почты.']
};
function validate(input) {
  const invalid = !input.checkValidity();
  input.setAttribute('aria-invalid', String(invalid));
  document.getElementById(input.getAttribute('aria-describedby')).textContent = messages[input.id][invalid ? 1 : 0];
  return !invalid;
}
for (const input of form.querySelectorAll('input[required]')) {
  input.addEventListener('blur', () => validate(input));
  input.addEventListener('input', () => { if (input.hasAttribute('aria-invalid')) validate(input); });
}
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const inputs = [...form.querySelectorAll('input[required]')];
  const valid = inputs.map(validate).every(Boolean);
  document.querySelector('#form-feedback').textContent = valid ? 'Данные прошли проверку.' : 'Исправьте поля формы.';
  if (!valid) inputs.find(input => input.getAttribute('aria-invalid') === 'true').focus();
});

const alerts = document.querySelector('.alerts-stack');
const initialAlerts = alerts.innerHTML;
alerts.addEventListener('click', (event) => {
  const dismiss = event.target.closest('.ui-alert__dismiss');
  if (dismiss) dismiss.closest('.ui-alert')?.remove();
});
document.querySelector('#restore-alerts').addEventListener('click', () => { alerts.innerHTML = initialAlerts; });
for (const input of document.querySelectorAll('.ui-switch input')) {
  input.addEventListener('change', () => {
    document.querySelector('#switch-feedback').textContent = `${input.closest('.ui-switch').querySelector('strong').textContent}: ${input.checked ? 'включено' : 'выключено'}`;
  });
}
