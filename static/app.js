/* ── DOM references ─────────────────────────────────────────────────────── */
const form        = document.getElementById('predict-form');
const submitBtn   = document.getElementById('submit-btn');
const btnText     = document.getElementById('btn-text');
const spinner     = document.getElementById('spinner');
const inputCard   = document.getElementById('input-card');
const resultCard  = document.getElementById('result-card');
const resultGlow  = document.getElementById('result-glow');
const resultIcon  = document.getElementById('result-icon');
const resultName  = document.getElementById('result-name');
const resultConf  = document.getElementById('result-confidence');
const probBars    = document.getElementById('prob-bars');
const errorBox    = document.getElementById('error-box');
const errorText   = document.getElementById('error-text');
const btnAgain    = document.getElementById('btn-again');
const riskSlider  = document.getElementById('risk-score');
const riskValLbl  = document.getElementById('risk-val-label');
const riskBarFill = document.getElementById('risk-bar-fill');

/* ── Risk slider live update ─────────────────────────────────────────────── */
riskSlider.addEventListener('input', () => {
  const v = riskSlider.value;
  riskValLbl.textContent = v;
  riskBarFill.style.width = v + '%';
});

/* ── Quick-fill samples ──────────────────────────────────────────────────── */
const SAMPLES = {
  premium:  { age: 45, income: 25000, credit: 820, usage: 28, risk: 12 },
  standard: { age: 35, income: 8500,  credit: 670, usage: 18, risk: 48 },
  low:      { age: 28, income: 3200,  credit: 510, usage: 8,  risk: 75 },
};

function fillSample(s) {
  document.getElementById('age').value           = s.age;
  document.getElementById('monthly-income').value = s.income;
  document.getElementById('credit-score').value  = s.credit;
  document.getElementById('app-usage').value     = s.usage;
  riskSlider.value                               = s.risk;
  riskValLbl.textContent                         = s.risk;
  riskBarFill.style.width                        = s.risk + '%';
  clearErrors();
}

document.getElementById('btn-premium').addEventListener('click', () => fillSample(SAMPLES.premium));
document.getElementById('btn-standard').addEventListener('click', () => fillSample(SAMPLES.standard));
document.getElementById('btn-low').addEventListener('click',     () => fillSample(SAMPLES.low));

document.getElementById('btn-reset').addEventListener('click', () => {
  form.reset();
  riskValLbl.textContent = '50';
  riskBarFill.style.width = '50%';
  riskSlider.value = 50;
  clearErrors();
});

btnAgain.addEventListener('click', () => {
  resultCard.hidden = true;
  inputCard.hidden  = false;
  hideError();
});

/* ── Helpers ─────────────────────────────────────────────────────────────── */
function setLoading(on) {
  submitBtn.disabled  = on;
  btnText.hidden      = on;
  spinner.hidden      = !on;
}

function showError(msg) {
  errorText.textContent = msg;
  errorBox.hidden = false;
}
function hideError() { errorBox.hidden = true; }
function clearErrors() {
  hideError();
  document.querySelectorAll('.input-wrapper input').forEach(el => el.classList.remove('error'));
}

function markInvalid(id) {
  document.getElementById(id).classList.add('error');
}

/* ── Validation ──────────────────────────────────────────────────────────── */
function validate() {
  let ok = true;
  const age    = parseFloat(document.getElementById('age').value);
  const income = parseFloat(document.getElementById('monthly-income').value);
  const credit = parseFloat(document.getElementById('credit-score').value);
  const usage  = parseFloat(document.getElementById('app-usage').value);

  if (isNaN(age) || age < 18 || age > 100)      { markInvalid('age');            ok = false; }
  if (isNaN(income) || income < 0)               { markInvalid('monthly-income'); ok = false; }
  if (isNaN(credit) || credit < 300 || credit > 900) { markInvalid('credit-score'); ok = false; }
  if (isNaN(usage) || usage < 0)                 { markInvalid('app-usage');      ok = false; }

  if (!ok) showError('Lütfen geçersiz veya boş alanları düzeltin.');
  return ok;
}

/* ── Result rendering ─────────────────────────────────────────────────────── */
const CLASS_COLORS = {
  'Premium':  { glow: 'premium',  fill: 'premium',  color: '#fbbf24' },
  'Standard': { glow: 'standard', fill: 'standard', color: '#818cf8' },
  'Low-Risk': { glow: 'lowrisk',  fill: 'lowrisk',  color: '#34d399' },
};

function renderResult(data) {
  const cfg = CLASS_COLORS[data.class_name] ?? CLASS_COLORS['Standard'];

  // Icon & name
  resultIcon.textContent = data.class_icon;
  resultName.textContent = data.class_name;
  resultName.style.color = cfg.color;
  resultConf.textContent = `Güven: ${data.confidence}%`;

  // Glow
  resultGlow.className = `result-glow ${cfg.glow}`;

  // Probability bars
  probBars.innerHTML = '';
  for (const [name, pct] of Object.entries(data.probabilities)) {
    const c = CLASS_COLORS[name] ?? CLASS_COLORS['Standard'];
    const item = document.createElement('div');
    item.className = 'prob-item';
    item.innerHTML = `
      <div class="prob-meta">
        <span class="prob-name">${name}</span>
        <span class="prob-pct" style="color:${c.color}">${pct}%</span>
      </div>
      <div class="prob-track">
        <div class="prob-fill ${c.fill}" style="width:0%"></div>
      </div>`;
    probBars.appendChild(item);

    // Animate bar width on next frame
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        item.querySelector('.prob-fill').style.width = pct + '%';
      });
    });
  }

  // Switch cards
  inputCard.hidden  = true;
  resultCard.hidden = false;
}

/* ── Form submit ──────────────────────────────────────────────────────────── */
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();

  if (!validate()) return;

  const payload = {
    age:                  parseFloat(document.getElementById('age').value),
    monthly_income:       parseFloat(document.getElementById('monthly-income').value),
    credit_score:         parseFloat(document.getElementById('credit-score').value),
    app_usage_frequency:  parseFloat(document.getElementById('app-usage').value),
    risk_score:           parseFloat(riskSlider.value),
  };

  setLoading(true);

  try {
    const res = await fetch('/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail ?? `HTTP ${res.status}`);
    }

    const data = await res.json();
    renderResult(data);
  } catch (err) {
    showError(err.message || 'Sunucuya bağlanılamadı.');
  } finally {
    setLoading(false);
  }
});
