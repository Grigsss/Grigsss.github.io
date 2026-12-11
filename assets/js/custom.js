/**
 * custom.js – LD11: JavaScript formos
 * Kontaktų formos duomenų surinkimas, validacija realiu laiku,
 * telefono numerio formatavimas ir formos išvalymas.
 */
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const form = document.getElementById('contact-form');
  if (!form) return;

  const submitBtn = document.getElementById('submit-btn');
  const clearBtn = document.getElementById('clear-btn');
  const resultBox = document.getElementById('form-result');

  const fields = {
    vardas: document.getElementById('vardas'),
    pavarde: document.getElementById('pavarde'),
    email: document.getElementById('email'),
    telefonas: document.getElementById('telefonas'),
    adresas: document.getElementById('adresas'),
    q1: document.getElementById('q1'),
    q2: document.getElementById('q2'),
    q3: document.getElementById('q3')
  };

  // Laukai, kuriuos vartotojas jau „palietė“ – klaidos rodomos tik jiems
  const touched = new Set();

  /* ------------------------------------------------------------
   * Validacijos taisyklės. Kiekviena grąžina klaidos tekstą
   * arba tuščią eilutę, jei reikšmė teisinga.
   * ---------------------------------------------------------- */
  const LETTERS_ONLY = /^\p{L}+$/u;
  const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function validateName(value, label) {
    if (value === '') return `${label} yra privalomas laukas.`;
    if (!LETTERS_ONLY.test(value)) return `${label} gali būti sudarytas tik iš raidžių.`;
    return '';
  }

  function validateRating(value) {
    if (value === '') return 'Įveskite įvertinimą.';
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > 10) return 'Įvertinimas turi būti sveikasis skaičius nuo 1 iki 10.';
    return '';
  }

  const validators = {
    vardas: (v) => validateName(v, 'Vardas'),
    pavarde: (v) => validateName(v, 'Pavardė'),
    email: (v) => {
      if (v === '') return 'El. paštas yra privalomas laukas.';
      if (!EMAIL_FORMAT.test(v)) return 'Neteisingas el. pašto formatas (pvz. vardas@mail.lt).';
      return '';
    },
    telefonas: () => {
      const digits = getPhoneDigits(fields.telefonas.value);
      if (digits.length === 0) return 'Telefono numeris yra privalomas laukas.';
      if (digits[0] !== '6') return 'Mobiliojo numerio formatas: +370 6xx xxxxx.';
      if (digits.length < 8) return 'Numerį turi sudaryti 8 skaitmenys po +370.';
      return '';
    },
    adresas: (v) => (v === '' ? 'Adresas yra privalomas laukas.' : ''),
    q1: validateRating,
    q2: validateRating,
    q3: validateRating
  };

  /* ------------------------------------------------------------
   * Klaidos rodymas po lauku ir raudonas rėmelis
   * ---------------------------------------------------------- */
  function showFieldState(name, error) {
    const input = fields[name];
    const errorBox = input.closest('.form-field').querySelector('.field-error');

    if (!touched.has(name)) {
      input.classList.remove('is-invalid', 'is-valid');
      errorBox.textContent = '';
      return;
    }

    input.classList.toggle('is-invalid', error !== '');
    input.classList.toggle('is-valid', error === '');
    input.setAttribute('aria-invalid', error !== '' ? 'true' : 'false');
    errorBox.textContent = error;
  }

  function getError(name) {
    return validators[name](fields[name].value.trim());
  }

  // „Siųsti“ aktyvus tik tada, kai visi laukai užpildyti ir be klaidų
  function updateSubmitState() {
    const allValid = Object.keys(fields).every((name) => getError(name) === '');
    submitBtn.disabled = !allValid;
  }

  function validateField(name) {
    showFieldState(name, getError(name));
    updateSubmitState();
  }

  Object.keys(fields).forEach((name) => {
    const input = fields[name];

    input.addEventListener('input', () => {
      touched.add(name);
      validateField(name);
    });

    input.addEventListener('blur', () => {
      touched.add(name);
      validateField(name);
    });
  });

  /* ------------------------------------------------------------
   * Telefono numerio formatavimas realiu laiku: +370 6xx xxxxx
   * Vartotojas įveda tik skaitmenis, simboliai pridedami automatiškai.
   * ---------------------------------------------------------- */
  const PHONE_MAX_DIGITS = 8; // skaitmenys po +370

  function getPhoneDigits(value) {
    let digits = value.replace(/\D/g, '');
    if (value.trim().startsWith('+370') || digits.startsWith('370')) {
      digits = digits.slice(3);
    } else if (digits.startsWith('8')) {
      digits = digits.slice(1); // 86xxxxxxx -> 6xxxxxxx
    }
    return digits.slice(0, PHONE_MAX_DIGITS);
  }

  function formatPhone(digits) {
    if (digits.length === 0) return '';
    let out = '+370 ' + digits.slice(0, 3);
    if (digits.length > 3) out += ' ' + digits.slice(3);
    return out;
  }

  const phone = fields.telefonas;

  // Leidžiami tik skaitmenys (ir valdymo klavišai)
  phone.addEventListener('keydown', (e) => {
    const controlKeys = ['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter'];
    if (e.ctrlKey || e.metaKey || controlKeys.includes(e.key)) {
      // Backspace ištrina paskutinį skaitmenį, o ne tarpą ar „+“
      if (e.key === 'Backspace' && phone.selectionStart === phone.value.length && phone.selectionEnd === phone.value.length) {
        e.preventDefault();
        const digits = getPhoneDigits(phone.value).slice(0, -1);
        phone.value = formatPhone(digits);
        phone.dispatchEvent(new Event('input'));
      }
      return;
    }
    if (!/^\d$/.test(e.key)) {
      e.preventDefault();
      return;
    }
    // Apribojamas ilgis
    if (getPhoneDigits(phone.value).length >= PHONE_MAX_DIGITS && phone.selectionStart === phone.selectionEnd) {
      e.preventDefault();
    }
  });

  // Formatavimas po kiekvieno pakeitimo (įskaitant įklijavimą)
  phone.addEventListener('input', () => {
    const formatted = formatPhone(getPhoneDigits(phone.value));
    if (phone.value !== formatted) {
      phone.value = formatted;
      phone.setSelectionRange(formatted.length, formatted.length);
    }
  });

  /* ------------------------------------------------------------
   * Formos pateikimas
   * ---------------------------------------------------------- */
  form.addEventListener('submit', (e) => {
    e.preventDefault(); // puslapis neperkraunamas

    // Paskutinė patikra prieš apdorojimą
    Object.keys(fields).forEach((name) => touched.add(name));
    Object.keys(fields).forEach((name) => showFieldState(name, getError(name)));
    updateSubmitState();
    if (submitBtn.disabled) return;

    // Duomenys surenkami į JavaScript objektą
    const formData = {
      vardas: fields.vardas.value.trim(),
      pavarde: fields.pavarde.value.trim(),
      elPastas: fields.email.value.trim(),
      telefonas: fields.telefonas.value.trim(),
      adresas: fields.adresas.value.trim(),
      klausimas1: Number(fields.q1.value),
      klausimas2: Number(fields.q2.value),
      klausimas3: Number(fields.q3.value)
    };

    console.log('Formos duomenys:', formData);

    // Trijų klausimų vidurkis
    const average = (formData.klausimas1 + formData.klausimas2 + formData.klausimas3) / 3;
    const averageText = average.toFixed(1);

    renderResult(formData, averageText);
  });

  function renderResult(data, averageText) {
    const rows = [
      ['Vardas', data.vardas],
      ['Pavardė', data.pavarde],
      ['El. paštas', data.elPastas],
      ['Tel. Numeris', data.telefonas],
      ['Adresas', data.adresas],
      ['Dizaino įvertinimas', data.klausimas1],
      ['Informacijos aiškumas', data.klausimas2],
      ['Rekomendacija', data.klausimas3]
    ];

    resultBox.innerHTML = '';

    const title = document.createElement('h3');
    title.textContent = 'Pateikti duomenys';
    resultBox.appendChild(title);

    rows.forEach(([label, value]) => {
      const p = document.createElement('p');
      const strong = document.createElement('strong');
      strong.textContent = `${label}: `;
      p.appendChild(strong);
      p.appendChild(document.createTextNode(String(value)));
      resultBox.appendChild(p);
    });

    const avg = document.createElement('p');
    avg.className = 'result-average';
    const avgLabel = document.createElement('strong');
    avgLabel.textContent = `${data.vardas} ${data.pavarde}: `;
    avg.appendChild(avgLabel);
    avg.appendChild(document.createTextNode(averageText));
    resultBox.appendChild(avg);

    resultBox.hidden = false;
  }

  /* ------------------------------------------------------------
   * Formos išvalymas – grąžinama pradinė būsena be perkrovimo
   * ---------------------------------------------------------- */
  clearBtn.addEventListener('click', () => {
    form.reset();
    touched.clear();

    Object.keys(fields).forEach((name) => {
      const input = fields[name];
      input.classList.remove('is-invalid', 'is-valid');
      input.removeAttribute('aria-invalid');
      input.closest('.form-field').querySelector('.field-error').textContent = '';
    });

    resultBox.innerHTML = '';
    resultBox.hidden = true;
    submitBtn.disabled = true;
  });

  updateSubmitState();
});
