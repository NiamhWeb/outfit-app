import { useState } from "react"
import { useLiveQuery } from "dexie-react-hooks"
import { db } from "../db/db"
import { OCCASIONS } from "../data/tags"
import WeatherArea from "../components/WeatherArea"
import { buildOutfit, outfitKey, saveFeedback, swapPiece, wearOutfit } from "../logic/outfit"
import { MdCheck, MdClose, MdLocalLaundryService, MdRemoveCircleOutline, MdStar, MdStarOutline, MdSwapHoriz } from "react-icons/md"
import { dirtyClothes, handleFav } from "../logic/itemActions"
import EmptyState from "../components/EmptyState"
import { useMemoryState } from "../logic/useMemoryState"

function Home() {
  const items = useLiveQuery(() => db.items.toArray())
  const [weather, setWeather] = useState(null)
  const [occasion, setOccasion] = useMemoryState("home.occasion", "any")
  const [result, setResult] = useMemoryState("home.result", null)
  const [rejected, setRejected] = useMemoryState("home.rejected", [])
  const [message, setMessage] = useMemoryState("home.message", "Press Suggest for an outfit")
  const [swappedOut, setSwappedOut] = useMemoryState("home.swappedOut", [])
  const pieces = result?.pieces?.map(p => items?.find(i => i.id === p.id) ?? p)
  const canAccept = pieces?.length > 0 && pieces.every(p => p.status === "clean")

  async function generate(excluded = rejected) {
    const feedback = await db.feedback.toArray()
    const history = await db.history.toArray()
    const out = buildOutfit({ items, weather, occasion, feedback, history, excluded })

    setResult(out)
    setMessage(out ? "" : "Nothing suitable. Everything may be in the wash, or no items match this occasion.")
  }

  async function handleSwap(piece, disliked = true) {
    const feedback = await db.feedback.toArray()
    const history = await db.history.toArray()
    const next = swapPiece({
        items, pieces: result.pieces, swapId: piece.id,
        weather, occasion, feedback, history, avoid: swappedOut,
    })

    if (!next) {
        setMessage(`No other clean ${piece.type} options.`)
        return
    }
    if (disliked) await saveFeedback([piece], false, weather, occasion)
    setSwappedOut(prev => [...prev, piece.id])
    setResult(next)
    setMessage("")
  }

  async function handleWash(piece) {
    await dirtyClothes(piece.id)
    await handleSwap(piece, false)
  }

  async function handleTick() {
    const washed = await wearOutfit(result.pieces, weather, occasion)
    setResult(null)
    setRejected([])
    setSwappedOut([])
    setMessage( washed.length ? 
      `Enjoy your outfit.\nNow in the wash: ${washed.map(i => `${i.colour} ${i.type}`).join(", ")}` :
      "Enjoy your outfit.")
  }

  async function handleCross() {
    await saveFeedback(result.pieces, false, weather, occasion)
    const updated = [...rejected, outfitKey(result.pieces)]
    setRejected(updated)
    generate(updated)
  }

  function handleRemove(item) {
    setResult(prev => ({
      ...prev,
      pieces: prev.pieces.filter(p => p.id !== item.id)
    }))
  }

  return (
    <div className="home">

      <WeatherArea onWeather={setWeather} />

      <div className="controls">
        <select value={occasion} onChange={e => { setOccasion(e.target.value); setRejected([]) }}>
          <option value="any">any occasion</option>
          {OCCASIONS.map(o => <option key={o}>{o}</option>)}
        </select>
        <button className="action" onClick={() => generate([])} disabled={!weather || !items}>
          Suggest an outfit
        </button>
      </div>
      {!result && (
          <EmptyState message={message}/>
      )}

      {result && pieces && (
        <div className="outfit">

          {pieces.map(p => (
            <div key={p.id} className="outfitItem">
              {p.photo
                ? <img src={p.photo} alt={p.type} style={{ width: 100 }} />
                : <div>No photo</div>}
              
              <div className="itemBar">
                <button className="iconBtn" onClick={() => handleFav(p)}>
                  {p.favourite ? <MdStar/> : <MdStarOutline/>}
                </button>

                <button className="iconBtn" onClick={() => handleSwap(p)}><MdSwapHoriz/></button>
                {p.category === "outerwear" && (
                  <button className="iconBtn" onClick={() => handleRemove(p)}><MdRemoveCircleOutline/></button>
                )}
                {p.category !== "shoes" && (
                  <button className="iconBtn" onClick={() => handleWash(p)}><MdLocalLaundryService/></button>)}
              </div>
              <p className="outfitLabel">{p.colour} {p.type}</p>
            </div>
          ))}

          <div className="controls">
            <button className="actionBtn positive" onClick={handleTick} disabled={!canAccept}><MdCheck/></button>
            <button className="actionBtn" onClick={handleCross}><MdClose/></button>
          </div>
        </div>
      )}
    </div>
  )
}

export default Home