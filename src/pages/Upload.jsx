import { useEffect, useState } from "react"
import { CATEGORIES, COLOURS, OCCASIONS, PATTERNS } from "../data/tags"
import { db } from "../db/db"
import { useNavigate, useParams } from "react-router-dom"
import { useLiveQuery } from "dexie-react-hooks"
import { useMemoryState } from "../logic/useMemoryState"

function resizePhoto(file, maxSize = 600) {
    return new Promise(resolve => {
        const img = new Image()
        img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
        const canvas = document.createElement("canvas")
        canvas.width = img.width * scale
        canvas.height = img.height * scale
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL("image/jpeg", 0.8))
        }
        img.src = URL.createObjectURL(file)
    })
}

const emptyForm = {
    photo: null,
    category: "",
    type: "",
    occasions: [],
    colour: "",
    pattern: "plain",
    layer: "base",
    wearsBeforeWash: 2,
    warmth: 3,
    waterproof: false,
    favourite: false,
}

const sortedColours = [...COLOURS].sort((a,b) => a.name.localeCompare(b.name))

function Upload() {
    const { id } = useParams()
    const [form, setForm] = useMemoryState(`upload.${id ?? "new"}`, emptyForm)
    const item = useLiveQuery(() => id ? db.items.get(Number(id)) : null, [id])
    const navigate = useNavigate()

    useEffect(() => {
        if (item && form.id !== item.id) setForm(item)
    }, [item])

    function setField(name, value) {
        setForm(prev => ({...prev, [name]: value}))
    }

    function pickCategory(category) {
        setForm(prev => ({
            ...prev , 
            category, 
            type: "",
            layer: category === "outerwear" ? "outer" : "base",
        }))  
    }
    
    function toggleOccasion(occasion) {
        const has = form.occasions.includes(occasion)
        setField("occasions",
            has ? form.occasions.filter(o => o !== occasion) : [...form.occasions, occasion]
        )
    }

    async function handlePhoto(e) {
        const file = e.target.files[0]
        e.target.value = ""
        if (!file) return
        setField("photo", await resizePhoto(file))
    }

    async function handleSave() {
        if (!form.photo || !form.category || !form.type || !form.colour) {
            alert(`Add a photo, category, type and colour first`)
            return
        }
        const fields = { ...form }
        if (form.category === "shoes") {
            fields.warmth = null
            fields.wearsBeforeWash = null
        }
        try {
            if (id) {
                await db.items.update(Number(id), fields)
                navigate("/wardrobe")
            } else {
                await db.items.add({
                    ...fields,
                    wearCount: 0,
                    status: "clean",
                    createdAt: Date.now(),
                })
                setForm(emptyForm)
            }
        } catch (err) {
            console.error(err)
            alert("Couldn't save. Storage might be full.")
        }
        
    }

    const category = CATEGORIES[form.category]

    return(
        <div>
            <h1>{ id ? "Edit Item" : "Add Item"}</h1>
            <p>All fields required unless marked extra</p>

            <p>Tip: Take the photo on a plain background and upright.</p>
            <label className="fileBtn action">
                {form.photo ? "Change Photo" : "Add Photo"}
                <input type="file" accept="image/*" onChange={handlePhoto} hidden/>
            </label>
            {form.photo && <img src={form.photo} alt="preview" className="itemPhoto"/>}

            <div className="field">
                <h3>Category</h3>
                <div className="optionGrid">
                    {Object.entries(CATEGORIES).map(([key, value]) => (
                        <label key={key} className="option">
                            <input
                                type="radio"
                                name="category"
                                checked={form.category === key}
                                onChange={() => pickCategory(key)}
                            />
                            {value.label}
                        </label>
                    ))}
                </div>
            </div>

            {category && (
                    <div className="field">
                        <h3>Type</h3>
                        <div className="optionGrid">
                            {category.types.map(t => (
                                <label key={t} className="option">
                                    <input
                                        type="radio"
                                        name="type"
                                        checked={form.type === t}
                                        onChange={() => setField("type", t)}
                                    />
                                    {t}
                                </label>
                            ))}
                        </div>
                    </div>
            )}

            {form.category !== "shoes" && (
                <>
                <div className="field">
                    <h3>Warmth: {form.warmth}</h3>
                    <input type="range" min={0} max={5} value={form.warmth}
                    onChange={event => setField("warmth", Number(event.target.value))} />
                </div>

                <div className="field">
                    <h3>Wears before Wash: {form.wearsBeforeWash}</h3>
                    <input type="range" min={1} max={10} value={form.wearsBeforeWash}
                    onChange={event => setField("wearsBeforeWash", Number(event.target.value))} />
                </div>
                </>
            )}

            <div className="field">
                <h3>Colour</h3>
                <select id="colour" value={form.colour} onChange={event => setField("colour", event.target.value)}>
                    <option value="">choose a colour</option>
                    
                    {sortedColours.map((colour) =>
                        <option key={colour.name} value={colour.name}>{colour.name}</option>
                    )}
                </select>
            </div>
            
            <div className="field">
                <h3>Pattern</h3>
                <select id="pattern" value={form.pattern} onChange={event => setField("pattern", event.target.value)}>
                {PATTERNS.map(pattern =>
                    <option key={pattern} value={pattern}>{pattern}</option>)}
                </select>
            </div>

            <div className="field">
                <h3>Occasion</h3>
                <div className="optionGrid">
                    {OCCASIONS.map(occasion => (
                        <label key={occasion} className="option">
                            <input type="checkbox" checked={form.occasions.includes(occasion)} onChange={() => toggleOccasion(occasion)}/>
                            {occasion}
                        </label>
                    ))}
                </div>
            </div>

            <div className="field">
                <h3>Extras</h3>
                <div className="optionGrid">
                    <label className="option">
                        <input type="checkbox" checked={form.waterproof} onChange={event => setField("waterproof", event.target.checked)} />
                        Waterproof
                    </label>
                    <label className="option">
                        <input type="checkbox" checked={form.favourite} onChange={event => setField("favourite", event.target.checked)} />
                        Favourite
                    </label>
                </div>
            </div>

            <button className="action" onClick={handleSave}>Save</button>
        </div>
    )
}

export default Upload