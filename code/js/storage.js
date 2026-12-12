// This is the only module that reads or writes localStorage.
const STORAGE_KEY = "rangtaliSales";

export function saveSales(sales) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sales));
  } catch (error) {
    console.error("Could not save sales:", error);
    throw new Error("Unable to save data in this browser.");
  }
}

export function loadSales() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === null) return [];
  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error("Saved sales must be an array.");
    const valid = parsed.every(s =>
      s && Number.isInteger(Number(s.id)) &&
      typeof s.name === "string" && typeof s.phone === "string" &&
      ["Single", "Couple", "Kids"].includes(s.category) &&
      Number.isInteger(Number(s.passes)) && Number(s.passes) >= 1
    );
    if (!valid) throw new Error("Invalid sale record.");
    return parsed;
  } catch (error) {
    console.error("Saved data was damaged; starting fresh.", error);
    localStorage.removeItem(STORAGE_KEY);
    // main.js displays this message when the load warning is set.
    sessionStorage.setItem("rangtaliLoadWarning", "1");
    return [];
  }
}

export function resetSales() {
  localStorage.removeItem(STORAGE_KEY);
}
