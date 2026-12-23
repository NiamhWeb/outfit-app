import { GiClothes } from "react-icons/gi";
import { MdEdit, MdHome, MdLocalLaundryService, MdSettings } from "react-icons/md";
import { NavLink, Outlet } from "react-router-dom";

function Layouts() {
    return (
        <div className="app">
            <nav className="topnav">
                <NavLink to="/"><MdHome/><span>Home</span></NavLink>
                <NavLink to="/upload"><MdEdit/><span>Add</span></NavLink>
                <NavLink to="/laundry"><MdLocalLaundryService/><span>Laundry</span></NavLink>
                <NavLink to="/wardrobe"><GiClothes/><span>Wardrobe</span></NavLink>
                <NavLink to="/settings"><MdSettings/><span>Settings</span></NavLink>
            </nav>

            <main>
                <Outlet/>
            </main>
        </div>
    )
}

export default Layouts