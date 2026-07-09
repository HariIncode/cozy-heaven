import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import toast from "react-hot-toast";

import hotelService from "../../services/hotelService";
import { useLoadingBar } from "../../context/LoadingBarContext";

function ManageHotels() {
  const navigate = useNavigate();
  const loadingBar = useLoadingBar();

  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHotels();
  }, []);

  const fetchHotels = () => {
    loadingBar.current.continuousStart();
    hotelService
      .getAllHotels()
      .then((res) => setHotels(res.data))
      .catch(() => toast.error("Failed to load hotels"))
      .finally(() => {
        setLoading(false);
        loadingBar.current.complete();
      });
  };

  const handleDelete = (hotelId, hotelName) => {
    Swal.fire({
      title: `Delete ${hotelName}?`,
      text: "All rooms under this hotel will also be affected.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      confirmButtonColor: "#dc2626",
    }).then((result) => {
      if (result.isConfirmed) {
        const toastId = toast.loading("Deleting hotel...");
        loadingBar.current.staticStart();
        hotelService
          .deleteHotel(hotelId)
          .then(() => {
            toast.success("Hotel deleted", { id: toastId });
            setHotels((prev) => prev.filter((h) => h.hotelId !== hotelId));
          })
          .catch((error) => {
            toast.error(error.response?.data?.message || "Delete failed", {
              id: toastId,
            });
          })
          .finally(() => loadingBar.current.complete());
      }
    });
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="spinner-border text-primary" />
      </div>
    );
  }

  return (
    <div className="cozy-page">
      <div className="container">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h2 className="cozy-title mb-0">Manage Hotels</h2>
            <p className="cozy-subtitle mb-0">{hotels.length} hotels listed</p>
          </div>
        </div>

        <div className="cozy-card overflow-hidden">
          <table className="table mb-0">
            <thead style={{ background: "#f8f9fa" }}>
              <tr>
                <th className="fw-semibold">ID</th>
                <th className="fw-semibold">Hotel Name</th>
                <th className="fw-semibold">Location</th>
                <th className="fw-semibold">Owner</th>
                <th className="fw-semibold">Rating</th>
                <th className="fw-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {hotels.map((hotel) => (
                <tr key={hotel.hotelId}>
                  <td className="cozy-subtitle">#{hotel.hotelId}</td>
                  <td className="fw-semibold">{hotel.name}</td>
                  <td className="cozy-subtitle">{hotel.location}</td>
                  <td className="cozy-subtitle">{hotel.ownerName || "—"}</td>
                  <td>
                    <span className="fw-semibold">
                      ★ {hotel.averageRating?.toFixed(1) || "0.0"}
                    </span>
                    <span className="cozy-subtitle small ms-1">
                      ({hotel.totalReviews})
                    </span>
                  </td>
                  <td>
                    <div className="d-flex gap-2">
                      <button
                        className="btn cozy-btn-outline btn-sm"
                        style={{ fontSize: "0.8rem" }}
                        onClick={() => navigate(`/hotels/${hotel.hotelId}`)}
                      >
                        View
                      </button>
                      <button
                        className="btn cozy-btn-danger btn-sm"
                        style={{ fontSize: "0.8rem" }}
                        onClick={() => handleDelete(hotel.hotelId, hotel.name)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {hotels.length === 0 && (
            <div className="p-4 text-center cozy-subtitle">
              No hotels found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ManageHotels;
