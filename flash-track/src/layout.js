import { Navbar } from "./components/Navbar";
import { Outlet } from "react-router-dom";

export function Layout(){
    return (
        <div className="app-shell">
            <Navbar/>
            <main>
                <Outlet/>
            </main>
        </div>
    )
}
