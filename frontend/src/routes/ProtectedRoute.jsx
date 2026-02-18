import PropTypes from "prop-types";
import { Navigate, useLocation } from "react-router-dom";
import { useContext } from "react";
import ShopContext from "../context/ShopContextInstance";

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const { isAuthenticated } = useContext(ShopContext);
  if (!isAuthenticated) {
    const existingFrom = location.state?.from;
    const from =
      existingFrom ??
      {
        pathname: location.pathname,
        search: location.search || "",
      };
    return <Navigate to="/login" state={{ from }} replace />;
  }
  return children;
}

ProtectedRoute.propTypes = {
  children: PropTypes.node.isRequired,
};
