
import { HashRouter, Route, Routes } from 'react-router-dom'
import './App.css'
import Home from './pages/Home'
import Laundry from './pages/Laundry'
import Settings from './pages/Settings'
import Wardrobe from './pages/Wardrobe'
import Upload from './pages/Upload'
import Layouts from './components/Layouts'

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layouts/>}>
          <Route path="/" element={<Home/>}/>
          <Route path="/laundry" element={<Laundry/>}/>
          <Route path="/settings" element={<Settings/>}/>
          <Route path="/wardrobe" element={<Wardrobe/>}/>
          <Route path="/upload" element={<Upload/>}/>
          <Route path="/upload/:id" element={<Upload/>}/>
        </Route>
      </Routes>
    </HashRouter>
  )
}

export default App
