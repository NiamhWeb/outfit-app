import { db } from "../db/db";

export async function dirtyClothes(id) {
    await db.items.update(id, {
        status: "wash"
    })
}

export async function handleFav(item) {
    await db.items.update(item.id, { favourite: !item.favourite })
}
