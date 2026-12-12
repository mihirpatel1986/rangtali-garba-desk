import { PassDesk } from "./desk.js";
import { PRICES, PLACES } from "./pricing.js";
import { loadSales, saveSales, resetSales } from "./storage.js";

const $ = selector => document.querySelector(selector);
const money = value => `₹${Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const desk = new PassDesk(loadSales());
let toastTimer;

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}
function persistAndDraw() {
  saveSales(desk.sales);
  renderPasses();
  renderSales();
  renderReport();
}
function validateSale(data) {
  const name = data.name.trim();
  if (name.length < 2 || name.length > 40) throw new Error("Name must be 2–40 characters after trimming.");
  if (!/^\d{10}$/.test(data.phone)) throw new Error("Phone must be 10 digits.");
  if (!["Single", "Couple", "Kids"].includes(data.category)) throw new Error("Please choose a category.");
  const passes = Number(data.passes);
  if (!Number.isInteger(passes) || passes < 1) throw new Error("Passes must be a whole number from 1.");
  if (passes > 6) throw new Error("At most 6 passes in one sale.");
  const left = desk.getLeftCount(data.category);
  if (passes > left) throw new Error(`Only ${left} places left in ${data.category}.`);
  return { ...data, name, passes };
}
function renderPasses() {
  const styles = {
    Single: ["♟", "#7650c9", "#f0eafb"],
    Couple: ["♡", "#d77c46", "#fff0e5"],
    Kids: ["✿", "#29956f", "#e7f7ef"]
  };
  $("#pass-cards").innerHTML = Object.entries(PRICES).map(([category, price]) => {
    const sold = desk.getSoldCount(category);
    const left = PLACES[category] - sold;
    const fill = (sold / PLACES[category]) * 100;
    const [symbol, accent, tint] = styles[category];
    return `<article class="pass-card" style="--accent:${accent};--tint:${tint}">
      <div class="pass-card-top"><span class="pass-icon">${symbol}</span>
      ${left === 0 ? '<span class="sold-tag">SOLD OUT</span>' : '<span class="available-tag sold-tag">AVAILABLE</span>'}</div>
      <h3>${category} pass</h3><p class="pass-price">${money(price)} <small>/ pass</small></p>
      <div class="inventory-line"><span>Places left</span><strong>${left} / ${PLACES[category]}</strong></div>
      <div class="progress"><span style="width:${Math.min(fill, 100)}%"></span></div>
      <div class="inventory-line" style="margin-top:9px"><span>${sold} sold</span><span>${fill.toFixed(1)}% filled</span></div>
    </article>`;
  }).join("");
  $("#inventory-summary").textContent = `${Object.keys(PRICES).reduce((n, c) => n + desk.getSoldCount(c), 0)} passes sold tonight`;
}
function renderSales(query = $("#sales-search").value) {
  const matches = desk.search(query);
  $("#sales-count").textContent = `${matches.length} record${matches.length === 1 ? "" : "s"}`;
  $("#sales-table-body").innerHTML = matches.map(s => `<tr>
    <td><strong>#${s.id}</strong></td>
    <td class="customer-cell"><strong>${escapeHTML(s.name)}</strong><small>${escapeHTML(s.phone)}</small></td>
    <td>${s.category}</td><td>${s.passes}</td><td><strong>${money(s.total)}</strong></td>
    <td><span class="status ${s.cancelled ? "cancelled" : "active"}">${s.cancelled ? "Cancelled" : "Confirmed"}</span></td>
    <td><button class="cancel-button" data-cancel-id="${s.id}" ${s.cancelled ? "disabled" : ""}>${s.cancelled ? "Cancelled" : "Cancel"}</button></td>
  </tr>`).join("");
  $("#sales-empty").hidden = matches.length > 0;
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
}
function renderReport() {
  const report = desk.report();
  $("#report-table-body").innerHTML = report.categories.map(item => `<tr>
    <td><strong>${item.category}</strong></td>
    <td>${item.sold} / ${item.places}</td>
    <td>${item.filled.toFixed(1)}%</td>
    <td><strong>${money(item.collection)}</strong></td>
  </tr>`).join("");
  $("#report-stats").innerHTML = `
    <article class="stat-card"><span>Total collection</span><strong>${money(report.totalCollection)}</strong><small>From active sales</small></article>
    <article class="stat-card"><span>Cancellation fees kept</span><strong>${money(report.feesKept)}</strong><small>₹50 per pass cancelled</small></article>
    <article class="stat-card"><span>Active passes sold</span><strong>${report.categories.reduce((n, c) => n + c.sold, 0)}</strong><small>Across all categories</small></article>`;
}
function updateEstimate() {
  const category = $("#category").value || "Single";
  const passes = Math.max(1, Number($("#passes").value) || 1);
  const subtotal = PRICES[category] * passes;
  const discount = passes >= 5 ? subtotal * .10 : 0;
  const parking = $("#parking").checked ? 100 : 0;
  $("#estimate-subtotal").textContent = money(subtotal);
  $("#estimate-discount").textContent = `− ${money(discount)}`;
  $("#estimate-parking").textContent = money(parking);
  $("#estimate-total").textContent = money(subtotal - discount + parking);
}
function showReceipt(sale) {
  $("#receipt").hidden = false;
  $("#receipt").innerHTML = `<h4>✓ Sale confirmed · #${sale.id}</h4>
    <div>Customer: <strong>${escapeHTML(sale.name)}</strong></div>
    <div>Phone: ${escapeHTML(sale.phone)}</div><div>Category: ${sale.category}</div>
    <div>Passes: ${sale.passes}</div><div>Parking: ${sale.parking ? "Yes" : "No"}</div>
    <div>Subtotal: ${money(sale.subtotal)}</div><div>Discount: − ${money(sale.discount)}</div>
    <div>Parking charge: ${money(sale.parkingAmount)}</div>
    <div class="receipt-total">Payable: ${money(sale.total)}</div>`;
}
async function loadSchedule() {
  const content = $("#schedule-content");
  content.innerHTML = '<p class="muted">Loading schedule...</p>';
  try {
    const response = await fetch("./schedule.json");
    if (!response.ok) throw new Error(`Could not load schedule (status ${response.status})`);
    const entries = await response.json();
    if (!Array.isArray(entries) || entries.length !== 4) throw new Error("Schedule must contain four entries.");
    content.innerHTML = entries.map((entry, index) => `<div class="schedule-row">
      <div class="schedule-time">${escapeHTML(entry.time)}</div>
      <div class="schedule-event"><span class="schedule-index">0${index + 1}</span>${escapeHTML(entry.what)}</div>
    </div>`).join("");
  } catch (error) {
    content.innerHTML = `<p class="message error">${escapeHTML(error.message)}</p>`;
  }
}

// Navigation: exactly five menu items; only one page section is visible at a time.
document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(item => item.classList.toggle("active", item === button));
    document.querySelectorAll(".page-section").forEach(section => {
      const active = section.id === `section-${button.dataset.section}`;
      section.classList.toggle("active", active);
      section.hidden = !active;
    });
    const titles = { passes:"Pass overview", "new-sale":"New sale", sales:"Sales register", report:"Sales report", schedule:"Garba schedule" };
    $("#page-title").textContent = titles[button.dataset.section];
    if (button.dataset.section === "schedule") loadSchedule();
  });
});

$("#sale-form").addEventListener("submit", event => {
  event.preventDefault();
  const errorBox = $("#form-error");
  errorBox.hidden = true;
  try {
    const data = validateSale({
      name: $("#customer-name").value,
      phone: $("#customer-phone").value.trim(),
      category: $("#category").value,
      passes: $("#passes").value === "" ? NaN : Number($("#passes").value),
      parking: $("#parking").checked
    });
    const sale = desk.sell(data);
    persistAndDraw();
    showReceipt(sale);
    $("#sale-form").reset();
    $("#passes").value = 1;
    updateEstimate();
    showToast(`Sale #${sale.id} completed successfully.`);
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  }
});
["category", "passes", "parking"].forEach(id => $(`#${id}`).addEventListener("input", updateEstimate));
$("#sales-search").addEventListener("input", event => renderSales(event.target.value));

// One delegated click listener handles every Cancel button in the sales table.
$("#sales-table-body").addEventListener("click", event => {
  const button = event.target.closest("[data-cancel-id]");
  if (!button) return;
  const id = Number(button.dataset.cancelId);
  const sale = desk.sales.find(s => s.id === id);
  if (!sale || sale.cancelled) return;
  if (!confirm(`Cancel sale #${id} for ${sale.name}? A fee of ₹${sale.passes * 50} will be kept.`)) return;
  try {
    const cancelled = desk.cancel(id);
    persistAndDraw();
    showToast(`Sale #${id} cancelled. Fee ${money(cancelled.fee)} · Refund ${money(cancelled.refund)}.`);
  } catch (error) {
    showToast(error.message);
  }
});
$("#reset-day").addEventListener("click", () => {
  if (!confirm("Reset today's sales? This removes only the Rangtali sales saved in this browser.")) return;
  resetSales();
  desk.sales = [];
  desk.nextId = 101;
  $("#sales-search").value = "";
  $("#receipt").hidden = true;
  persistAndDraw();
  showToast("Day reset. Sale IDs start again at 101.");
});
$("#reload-schedule").addEventListener("click", loadSchedule);

$("#today-label").textContent = new Intl.DateTimeFormat("en-IN", { day:"2-digit", month:"short", year:"numeric" }).format(new Date()).toUpperCase();
renderPasses();
renderSales("");
renderReport();
updateEstimate();
if (sessionStorage.getItem("rangtaliLoadWarning") === "1") {
  sessionStorage.removeItem("rangtaliLoadWarning");
  showToast("Saved data was damaged; starting fresh.");
}
