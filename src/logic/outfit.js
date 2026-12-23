import { COLOURS } from "../data/tags"
import { db } from "../db/db"

// weights for each part of the score, change these to tune it
const W = {
    warmth: 2,          // per point away from the learned warmth target
    favourite: 1.5,     // starting boost, learning can override it
    colourPrior: 1,     // starting guess for colour clashes
    patternPrior: 1,    // starting guess for pattern clashes
    item: 1,
    itemPair: 1.5,
    typePair: 1,
    colourPair: 1.5,
    patternPair: 1,
    noise: 1,           // randomness so "new" gives variety
}

const DAY = 86400000
const pick = arr => arr[Math.floor(Math.random() * arr.length)]
const norm = s => (s || "").trim().toLowerCase()
const clamp = n => Math.max(-3, Math.min(3, n))

const neutrals = COLOURS.filter(colour => colour.neutral).map(colour => colour.name)

// every pair from a list, as sorted "a|b" strings
function pairs(list) {
    const out = []
    for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
            out.push([list[i], list[j]].sort().join("|"))
        }
    }
    return out
}

// weather

function summariseWeather(weather) {
    const d = weather.daily
    return {
        feels: (d.apparent_temperature_max[0] + d.apparent_temperature_min[0]) / 2,
        rainChance: d.precipitation_probability_max[0],
    }
}

// how much a past outfit's weather counts towards today's
function weatherSimilarity(past, now) {
    const diff = Math.abs(past.feels - now.feels)
    const temp = diff <= 4 ? 1 : diff <= 8 ? 0.5 : 0.15
    const sameRain = (past.rainChance >= 50) === (now.rainChance >= 50)
    return temp * (sameRain ? 1 : 0.5)
}

// features, the things it learns about

function featureKeys(pieces) {
    const clothes = pieces.filter(p => p.category !== "shoes")
    return [
        ...pieces.map(p => `i:${p.id}`),
        ...pairs(pieces.map(p => p.id)).map(k => `p:${k}`),
        ...pairs(pieces.map(p => `${p.category}-${p.type}`)).map(k => `t:${k}`),
        ...pairs(clothes.map(p => norm(p.colour)).filter(Boolean)).map(k => `c:${k}`),
        ...pairs(clothes.map(p => p.pattern || "plain")).map(k => `n:${k}`),
    ]
}

export function outfitKey(pieces) {
    return pieces.map(p => p.id).sort((a, b) => a - b).join("-")
}

// learning

function ageDecay(date) {
    return Math.pow(0.5, (Date.now() - date) / DAY / 60)    // halves every 60 days
}

function learnScores(feedback, now) {
    const scores = {}
    for (const f of feedback) {
        if (!f.pieces) continue     // old records without a snapshot
        const weight = ageDecay(f.date) * weatherSimilarity(f, now)
        const delta = (f.accepted ? 1 : -0.5) * weight
        for (const key of featureKeys(f.pieces)) {
            scores[key] = (scores[key] || 0) + delta
        }
    }
    return scores
}

// the formula is the starting guess, ticked outfits slowly replace it
function formulaWarmth(feels) {
    return Math.round((26 - feels) / 3) + 2
}

function learnTarget(feedback, now) {
    let sum = 0
    let total = 0
    for (const f of feedback) {
        if (!f.accepted || f.warmth == null) continue
        const w = ageDecay(f.date) * weatherSimilarity(f, now)
        sum += f.warmth * w
        total += w
    }
    const guess = formulaWarmth(now.feels)
    if (total === 0) return guess
    const confidence = total / (total + 3)      // more data, more trust
    return confidence * (sum / total) + (1 - confidence) * guess
}

// rules, what is allowed

function randomOutfit(pool) {
    const by = c => pool.filter(i => i.category === c)
    const tops = by("top")
    const bottoms = by("bottom")
    const skirts = by("skirt")
    const dresses = by("dress")
    const shoes = by("shoes")
    const mids = pool.filter(i => i.category === "outerwear" && i.layer === "mid")
    const outers = pool.filter(i => i.category === "outerwear" && i.layer === "outer")

    const bases = []
    if (tops.length && bottoms.length) bases.push(() => [pick(tops), pick(bottoms)])
    if (tops.length && skirts.length) bases.push(() => [pick(tops), pick(skirts)])
    if (dresses.length) bases.push(() => [pick(dresses)])
    if (!bases.length || !shoes.length) return null

    const pieces = pick(bases)()
    let mid = mids.length && Math.random() < 0.5 ? pick(mids) : null
    const outer = outers.length && Math.random() < 0.5 ? pick(outers) : null
    if (mid && outer && !outer.fitsOverMid) mid = null      // jacket can't go over a mid layer

    if (mid) pieces.push(mid)
    if (outer) pieces.push(outer)
    pieces.push(pick(shoes))
    return pieces
}

// scoring, starting guesses plus learned

function scoreOutfit(pieces, ctx) {
    const clothes = pieces.filter(p => p.category !== "shoes")
    const warmth = clothes.reduce((s, p) => s + p.warmth, 0)
    const parts = {}

    // starting guesses
    parts.prior_warmth = -Math.abs(warmth - ctx.target) * W.warmth
    parts.prior_favourite = pieces.filter(p => p.favourite).length * W.favourite

    const loud = [...new Set(clothes.map(p => norm(p.colour)).filter(c => c && !neutrals.includes(c)))]
    parts.prior_colour = -Math.max(0, loud.length - 1) * W.colourPrior

    const patterned = clothes.filter(p => p.pattern && p.pattern !== "plain")
    parts.prior_pattern = -Math.max(0, patterned.length - 1) * W.patternPrior

    // learned from ticks and crosses
    const keys = featureKeys(pieces)
    const sum = prefix => keys
        .filter(k => k.startsWith(prefix))
        .reduce((s, k) => s + clamp(ctx.scores[k] || 0), 0)

    parts.learned_item = sum("i:") * W.item
    parts.learned_itemPair = sum("p:") * W.itemPair
    parts.learned_typePair = sum("t:") * W.typePair
    parts.learned_colourPair = sum("c:") * W.colourPair
    parts.learned_patternPair = sum("n:") * W.patternPair

    const total = Object.values(parts).reduce((a, b) => a + b, 0)
    return { total, parts, warmth }
}

function search(pool, ctx, excluded, tries) {
    let best = null
    for (let n = 0; n < tries; n++) {
        const pieces = randomOutfit(pool)
        if (!pieces) return null
        if (excluded.includes(outfitKey(pieces))) continue
        const { total, parts, warmth } = scoreOutfit(pieces, ctx)
        const score = total + Math.random() * W.noise
        if (!best || score > best.score) {
            best = { pieces, score, parts, warmth, target: ctx.target }
        }
    }
    return best
}

export function buildOutfit({ items, weather, occasion = "any", feedback = [], history = [], excluded = [], tries = 300 }) {
    const now = summariseWeather(weather)

    // rule: clean and right occasion
    const allowed = items.filter(i =>
        i.status === "clean" &&
        (occasion === "any" || i.occasions?.includes(occasion))
    )

    // rule: not worn in the last 2 days
    const recent = new Set(history.filter(h => Date.now() - h.date < 2 * DAY).flatMap(h => h.itemIds))
    const fresh = allowed.filter(i => !recent.has(i.id))

    const ctx = { scores: learnScores(feedback, now), target: learnTarget(feedback, now) }

    let result = search(fresh, ctx, excluded, tries)
    if (!result) {
        // not enough unworn items, so relax the recent rule rather than show nothing
        result = search(allowed, ctx, excluded, tries)
        if (result) result.relaxed = true
    }
    return result
}

// replace one item in an outfit, keeping everything else
export function swapPiece({ items, pieces, swapId, weather, occasion = "any", feedback = [], history = [], avoid = [] }) {
    const now = summariseWeather(weather)
    const ctx = { scores: learnScores(feedback, now), target: learnTarget(feedback, now) }

    const old = pieces.find(p => p.id === swapId)
    const inOutfit = new Set(pieces.map(p => p.id))
    const recent = new Set(history.filter(h => Date.now() - h.date < 2 * DAY).flatMap(h => h.itemIds))

    // rules: clean, same slot, right occasion, not already in the outfit or refused
    const allowed = items.filter(i =>
        i.status === "clean" &&
        !inOutfit.has(i.id) &&
        !avoid.includes(i.id) &&
        i.category === old.category &&
        (old.category !== "outerwear" || i.layer === old.layer) &&
        (occasion === "any" || i.occasions?.includes(occasion))
    )
    const fresh = allowed.filter(i => !recent.has(i.id))
    const pool = fresh.length ? fresh : allowed

    let best = null
    for (const candidate of pool) {
        const next = pieces.map(p => p.id === swapId ? candidate : p)

        // rule: jacket can't go over a mid layer
        const outer = next.find(p => p.category === "outerwear" && p.layer === "outer")
        const mid = next.find(p => p.category === "outerwear" && p.layer === "mid")
        if (outer && mid && !outer.fitsOverMid) continue

        const { total, parts, warmth } = scoreOutfit(next, ctx)
        const score = total + Math.random() * W.noise
        if (!best || score > best.score) {
            best = { pieces: next, score, parts, warmth, target: ctx.target }
        }
    }
    return best    // null if there is nothing to swap in
}

// saving what you chose

export async function saveFeedback(pieces, accepted, weather, occasion) {
    const w = summariseWeather(weather)
    await db.feedback.add({
        date: Date.now(),
        accepted,
        feels: w.feels,
        rainChance: w.rainChance,
        occasion,
        warmth: pieces.filter(p => p.category !== "shoes").reduce((s, p) => s + p.warmth, 0),
        itemIds: pieces.map(p => p.id),
        // snapshot, so learning still works if an item is edited or deleted later
        pieces: pieces.map(p => ({
            id: p.id,
            category: p.category,
            type: p.type,
            colour: p.colour,
            pattern: p.pattern,
        })),
    })
}

export async function wearOutfit(pieces, weather, occasion) {
    const washed = []
    await db.transaction("rw", db.items, db.history, db.feedback, async () => {
        await saveFeedback(pieces, true, weather, occasion)
        await db.history.add({ date: Date.now(), itemIds: pieces.map(p => p.id) })
        for (const p of pieces) {
            const wearCount = (p.wearCount || 0) + 1
            const washes = p.category !== "shoes" && wearCount >= p.wearsBeforeWash
            if (washes) washed.push(p)
            await db.items.update(p.id, {
                wearCount,
                status: washes ? "wash" : "clean",
            })
        }
    })
    return washed
}