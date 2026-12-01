import { Outlet } from "react-router-dom";
import { PatientNavbar } from "./components/PatientNavbar";

export function PatientLayout() {
  return (
    <>
      <PatientNavbar />
      <Outlet />
    </>
  );
}