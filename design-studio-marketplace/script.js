const toggle = document.querySelector('.menu-toggle');
const nav = document.getElementById('category-nav');

if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
}

document.querySelectorAll('.btn-small').forEach((button) => {
  button.addEventListener('click', () => {
    const original = button.textContent;
    button.textContent = 'Added ✓';
    button.disabled = true;
    setTimeout(() => {
      button.textContent = original;
      button.disabled = false;
    }, 1200);
  });
});

// product gallery thumbnails
document.querySelectorAll('.gallery-thumbs button').forEach((thumb) => {
  thumb.addEventListener('click', () => {
    document.querySelectorAll('.gallery-thumbs button').forEach((b) => b.classList.remove('active'));
    thumb.classList.add('active');
    const main = document.querySelector('.gallery-main');
    if (main) {
      main.className = 'gallery-main ' + [...thumb.classList].find((c) => c.startsWith('p-'));
    }
  });
});

// product detail tabs
const tabButtons = document.querySelectorAll('.tab-bar button');
tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    tabButtons.forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    document.querySelectorAll('.tab-panel').forEach((panel) => { panel.hidden = true; });
    const target = document.getElementById('panel-' + btn.dataset.tab);
    if (target) target.hidden = false;
  });
});

// quantity steppers
document.querySelectorAll('.qty-box').forEach((box) => {
  const input = box.querySelector('input');
  const [minus, plus] = box.querySelectorAll('button');
  if (minus) minus.addEventListener('click', () => {
    input.value = Math.max(1, parseInt(input.value || '1', 10) - 1);
  });
  if (plus) plus.addEventListener('click', () => {
    input.value = parseInt(input.value || '1', 10) + 1;
  });
});

// checkout payment option highlight (for browsers without :has support)
document.querySelectorAll('.pay-option input').forEach((input) => {
  input.addEventListener('change', () => {
    const name = input.name;
    document.querySelectorAll(`input[name="${name}"]`).forEach((sibling) => {
      sibling.closest('.pay-option').style.borderColor = '';
      sibling.closest('.pay-option').style.background = '';
    });
    if (input.checked) {
      input.closest('.pay-option').style.borderColor = 'var(--green-700)';
      input.closest('.pay-option').style.background = 'var(--green-50)';
    }
  });
});
