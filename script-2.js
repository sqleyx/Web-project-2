// API: open.er-api.com, бесплатный, без ключа, поддерживает CORS.
const API = "https://open.er-api.com/v6/latest/";

// Запасные курсы к USD на случай, если API недоступен (приблизительные).
const FALLBACK = {
  USD: 1, EUR: 0.86, GBP: 0.75, RUB: 80, KGS: 87.5, KZT: 520,
  UZS: 12000, CNY: 7.1, JPY: 150, TRY: 42, AED: 3.67, INR: 85
};
const POPULAR = ["EUR", "KGS", "RUB", "KZT", "CNY", "GBP"];

const $ = id => document.getElementById(id);
const els = {
  amount: $("amount"), from: $("from"), to: $("to"), swap: $("swap"),
  fromText: $("fromText"), toText: $("toText"), rateText: $("rateText"),
  status: $("status"), card: $("card"), chips: $("chips")
};

let rates = FALLBACK; // курсы относительно базы
let names = null;

try { names = new Intl.DisplayNames(["ru"], { type: "currency" }); } catch (e) {}
const nameOf = c => (names && names.of(c)) || c;

const fmt = (n, max = 2) =>
  new Intl.NumberFormat("ru-RU", { maximumFractionDigits: n < 1 ? 6 : max }).format(n);

function fillSelects(codes) {
  for (const sel of [els.from, els.to]) {
    sel.innerHTML = "";
    codes.forEach(c => {
      const o = document.createElement("option");
      o.value = c;
      o.textContent = c + " — " + nameOf(c);
      sel.appendChild(o);
    });
  }
}

async function loadRates(code) {
  els.card.classList.add("loading");
  els.status.className = "status";
  els.status.textContent = "Загрузка курсов…";
  try {
    const res = await fetch(API + code);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (data.result !== "success") throw new Error(data["error-type"] || "API error");
    rates = data.rates;
    const updated = new Date(data.time_last_update_unix * 1000);
    els.status.textContent = "Курсы обновлены: " + updated.toLocaleString("ru-RU");
  } catch (err) {
    rates = FALLBACK;
    els.status.className = "status warn";
    els.status.textContent = "API недоступен (" + err.message + "). Показаны приблизительные курсы.";
  }
  els.card.classList.remove("loading");
}

// Курс from -> to через любую базу
function rate(from, to) {
  const f = rates[from], t = rates[to];
  if (!f || !t) return null;
  return t / f;
}

function render() {
  const amount = parseFloat(els.amount.value);
  const from = els.from.value, to = els.to.value;
  const r = rate(from, to);
  if (r === null || isNaN(amount)) {
    els.fromText.textContent = "";
    els.toText.textContent = "—";
    els.rateText.textContent = isNaN(amount) ? "Введите сумму" : "Нет курса для этой пары";
    return;
  }
  els.fromText.textContent = fmt(amount) + " " + from + " =";
  els.toText.textContent = fmt(amount * r) + " " + to;
  els.rateText.textContent = "1 " + from + " = " + fmt(r, 4) + " " + to;
  renderChips();
}

function renderChips() {
  els.chips.innerHTML = "";
  POPULAR.filter(c => rates[c]).forEach(c => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.textContent = fmt(100 * rate("USD", c)) + " " + c;
    b.addEventListener("click", () => {
      els.from.value = "USD";
      els.to.value = c;
      els.amount.value = 100;
      render();
    });
    els.chips.appendChild(b);
  });
}

async function init() {
  await loadRates("USD");
  fillSelects(Object.keys(rates).sort());
  els.from.value = "USD";
  els.to.value = rates.KGS ? "KGS" : "EUR";
  render();
}

els.amount.addEventListener("input", render);
els.from.addEventListener("change", render);
els.to.addEventListener("change", render);
els.swap.addEventListener("click", () => {
  const f = els.from.value;
  els.from.value = els.to.value;
  els.to.value = f;
  render();
});

init();
