    import { addSeedItems, removeSeedItems } from "../db/seed"
    import { db } from "../db/db"
    import { useState } from "react"
    import { exportDB, importInto } from "dexie-export-import"

    function Settings() {
        const [status, setStatus] = useState("")

        async function handleExport() {
            setStatus("Exporting")
            const blob = await exportDB(db)
            const url = URL.createObjectURL(blob)
            const link = document.createElement("a")
            link.href = url
            link.download = `wardrobe-${new Date().toISOString().slice(0,10)}.json`
            link.click()
            URL.revokeObjectURL(url)
            setStatus("Export Complete")
        }

        async function handleImport(e) {
            const file = e.target.files[0]
            e.target.value = ""
            if (!file) return
            if (!confirm("Replace everything with this ")) return
            try {
                setStatus("Importing")
                await importInto(db, file, { clearTablesBeforeImport: true })
                setStatus("Successfully Imported Wardobe")
            } catch (error) {
                setStatus("Failed import: " + error.message)
            }
        }

        async function handleReset() {
            if (confirm("Reset everything the app has learned? The wardrobe will be kept.")) {
                await db.feedback.clear()
            }
        }
        return (
            <div>
                <h1>Settings</h1>
                {status && <p>{status}</p>}
                <div className="field">
                    <div className="settingRow">
                        <button onClick={handleExport}>Export</button>
                        <p>Save your wardrobe and its learning</p>
                    </div>
                    <div className="settingRow">
                        <label className="fileBtn">Import
                            <input type="file" accept="application/json" onChange={handleImport} hidden/>
                        </label>
                        <p>Replace wardrobe and learning with saved backup</p>
                    </div>

                    <div className="settingRow">
                        <button onClick={handleReset}>Reset Learning</button>
                        <p>Delete the apps learning but keep wardrobe</p>
                    </div>
                </div>

                
                <button onClick={addSeedItems}>Add test items</button>
                <button onClick={removeSeedItems}>Remove test items</button>
            </div>
        )
    }

    export default Settings