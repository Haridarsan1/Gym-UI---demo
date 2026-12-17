import { Navigate, useLocation } from "react-router-dom";

/** The old address of Book. Keeps the query (for example `?book=1`) and sends the person to Book. */
export default function BookingsRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/m/book${search}`} replace />;
}
