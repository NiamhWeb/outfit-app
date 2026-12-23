import Dexie from "dexie";

export const db = new Dexie("outfitApp")

db.version(1).stores({
  items: "++id, category, status, favourite",
  history: "++id, date",
  feedback: "++id, date",
})