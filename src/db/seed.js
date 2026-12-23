import { db } from "./db"

const HEX = {
    white: "#ffffff", black: "#222222", grey: "#9e9e9e", navy: "#1f2a52",
    cream: "#f2e8d0", beige: "#d8c3a5", denim: "#4a6fa5", brown: "#6b4a2f",
    red: "#c0392b", green: "#2e7d4f", yellow: "#e6c229", pink: "#e88fb0",
}

// a flat coloured picture with the item name, standing in for a real photo
function swatch(colour, label) {
    const fill = HEX[colour] || "#cccccc"
    const text = ["white", "cream", "beige", "yellow", "pink"].includes(colour) ? "#333" : "#fff"
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400">
        <rect width="300" height="400" fill="${fill}"/>
        <text x="150" y="210" font-size="28" text-anchor="middle" fill="${text}" font-family="sans-serif">${label}</text>
    </svg>`
    return "data:image/svg+xml;utf8," + encodeURIComponent(svg)
}

// category, type, colour, warmth, wears, occasions, extras
const ITEMS = [
    ["top", "tshirt", "white", 1, 1, ["casual", "athletic"]],
    ["top", "tshirt", "black", 1, 1, ["casual", "going out"]],
    ["top", "tank top", "pink", 0, 1, ["casual", "athletic"]],
    ["top", "long sleeve", "navy", 2, 2, ["casual", "work"]],
    ["top", "long sleeve", "cream", 2, 2, ["casual", "casual formal"]],
    ["top", "shirt", "white", 1, 2, ["work", "formal", "casual formal"]],
    ["top", "shirt", "green", 1, 2, ["casual", "going out"], { pattern: "striped" }],
    ["bottom", "jeans", "denim", 3, 5, ["casual", "going out"]],
    ["bottom", "jeans", "black", 3, 5, ["casual", "going out", "casual formal"]],
    ["bottom", "pants", "grey", 3, 4, ["work", "formal", "casual formal"]],
    ["bottom", "shorts", "beige", 1, 3, ["casual", "athletic"]],
    ["skirt", "midi", "brown", 2, 3, ["casual", "work", "casual formal"]],
    ["skirt", "short", "black", 1, 3, ["going out", "casual"]],
    ["dress", "midi", "red", 2, 2, ["going out", "formal"], { pattern: "floral" }],
    ["dress", "short", "yellow", 1, 2, ["casual", "going out"]],
    ["shoes", "sneakers", "white", null, null, ["casual", "athletic"]],
    ["shoes", "boots", "black", null, null, ["casual", "going out"], { waterproof: true }],
    ["shoes", "loafers", "brown", null, null, ["work", "casual formal", "formal"]],
    ["shoes", "sandals", "tan", null, null, ["casual"]],
    ["outerwear", "jumper", "grey", 3, 4, ["casual", "work"], { layer: "mid" }],
    ["outerwear", "cardigan", "cream", 2, 4, ["casual", "work", "casual formal"], { layer: "mid" }],
    ["outerwear", "jacket", "black", 3, 8, ["casual", "going out"], { layer: "outer", fitsOverMid: true }],
    ["outerwear", "raincoat", "yellow", 2, 6, ["casual"], { layer: "outer", fitsOverMid: false, waterproof: true }],
    ["outerwear", "coat", "navy", 5, 10, ["work", "formal", "casual"], { layer: "outer", fitsOverMid: true }],
]

export async function addSeedItems() {
    const rows = ITEMS.map(([category, type, colour, warmth, wearsBeforeWash, occasions, extra = {}]) => ({
        photo: swatch(colour, `${colour} ${type}`),
        category,
        type,
        colour,
        occasions,
        warmth,
        wearsBeforeWash,
        pattern: "plain",
        layer: "base",
        fitsOverMid: true,
        waterproof: false,
        favourite: false,
        wearCount: 0,
        status: "clean",
        createdAt: Date.now(),
        seed: true,
        ...extra,
    }))
    await db.items.bulkAdd(rows)
}

export async function removeSeedItems() {
    await db.items.filter(i => i.seed).delete()
}