import { Outlet, useLocation } from "react-router-dom";

import Navbar from "./Navbar";
import Footer from "./Footer";
import SearchBar from "./SearchBar";

const Layout = () => {
  const location = useLocation();

  if (location.pathname === "/login") {
    return <Outlet />;
  }

  return (
    <>
      <Navbar />
      <SearchBar />
      <Outlet />
      <Footer />
    </>
  );
};

export default Layout;