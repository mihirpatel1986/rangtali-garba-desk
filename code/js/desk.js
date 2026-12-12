import { PRICES, PLACES, CANCEL_FEE, calculatePrice } from "./pricing.js";

export class PassDesk {
  constructor(sales = []) {
    this.sales = Array.isArray(sales) ? sales : [];
    const highestId = this.sales.reduce((max, sale) => Math.max(max, Number(sale.id) || 100), 100);
    this.nextId = highestId + 1;
  }

  getSoldCount(category) {
    return this.sales
      .filter(sale => !sale.cancelled && sale.category === category)
      .reduce((total, sale) => total + Number(sale.passes), 0);
  }

  getLeftCount(category) {
    return PLACES[category] - this.getSoldCount(category);
  }

  sell(data) {
    const passes = Number(data.passes);
    if (!Number.isInteger(passes) || passes < 1) {
      throw new Error("Passes must be a whole number from 1.");
    }
    if (passes > 6) throw new Error("At most 6 passes in one sale.");
    if (!Object.hasOwn(PLACES, data.category)) throw new Error("Please choose a pass category.");
    const left = this.getLeftCount(data.category);
    if (passes > left) throw new Error(`Only ${left} places left in ${data.category}.`);

    const price = calculatePrice(data.category, passes, Boolean(data.parking));
    const sale = {
      id: this.nextId++,
      name: data.name.trim(),
      phone: data.phone,
      category: data.category,
      passes,
      parking: Boolean(data.parking),
      ...price,
      cancelled: false,
      fee: 0,
      refund: 0,
      createdAt: new Date().toISOString()
    };
    this.sales.push(sale);
    return sale;
  }

  cancel(id) {
    const sale = this.sales.find(item => item.id === Number(id));
    if (!sale) throw new Error("Sale not found.");
    if (sale.cancelled) throw new Error("This sale is already cancelled.");
    sale.cancelled = true;
    sale.fee = sale.passes * CANCEL_FEE;
    sale.refund = sale.total - sale.fee;
    return sale;
  }

  search(query = "") {
    const term = String(query).trim().toLowerCase();
    if (!term) return [...this.sales];
    return this.sales.filter(sale =>
      sale.name.toLowerCase().includes(term) || sale.phone.includes(term)
    );
  }

  report() {
    const categories = Object.keys(PRICES).map(category => {
      const activeSales = this.sales.filter(s => !s.cancelled && s.category === category);
      const sold = activeSales.reduce((sum, s) => sum + s.passes, 0);
      const collection = activeSales.reduce((sum, s) => sum + s.total, 0);
      return {
        category,
        sold,
        places: PLACES[category],
        filled: PLACES[category] ? (sold / PLACES[category]) * 100 : 0,
        collection
      };
    });
    const totalCollection = categories.reduce((sum, item) => sum + item.collection, 0);
    const feesKept = this.sales
      .filter(s => s.cancelled)
      .reduce((sum, s) => sum + s.fee, 0);
    return { categories, totalCollection, feesKept };
  }
}
