import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import toast from "react-hot-toast";

import bookingService from "../../services/bookingService";
import paymentService from "../../services/paymentService";
import { useLoadingBar } from "../../context/LoadingBarContext";

function ManageBookings() {
  const navigate   = useNavigate();
  const loadingBar = useLoadingBar();

  const [bookings, setBookings] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState("ALL");

  useEffect(() => {
    fetchBookings();
  }, [filter]);

  const fetchBookings = () => {
    loadingBar.current.continuousStart();
    bookingService
      .getAll()
      .then((res) => setBookings(res.data))
      .catch(() => toast.error("Failed to load bookings"))
      .finally(() => {
        setLoading(false);
        loadingBar.current.complete();
      });
  };

  // PENDING → CONFIRMED (admin manually confirms payment)
  const handleConfirmPayment = (booking) => {
    Swal.fire({
      title: "Confirm Payment?",
      text: `This will mark booking #${booking.bookingId} as CONFIRMED and payment as SUCCESS.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, confirm",
    }).then((result) => {
      if (result.isConfirmed) {
        const toastId = toast.loading("Confirming payment...");
        loadingBar.current.staticStart();
        paymentService
          .updatePaymentStatus({
            paymentId:     booking.paymentId,
            status:        "SUCCESS",
            transactionId: booking.transactionId || "MANUAL-" + Date.now(),
          })
          .then(() => {
            toast.success("Payment confirmed — booking is now CONFIRMED", { id: toastId });
            setBookings((prev) =>
              prev.map((b) =>
                b.bookingId === booking.bookingId
                  ? { ...b, status: "CONFIRMED", paymentStatus: "SUCCESS" }
                  : b
              )
            );
          })
          .catch((error) => {
            toast.error(error.response?.data?.message || "Failed", { id: toastId });
          })
          .finally(() => loadingBar.current.complete());
      }
    });
  };

  // CONFIRMED → COMPLETED (guest has checked out)
  const handleComplete = (bookingId) => {
    Swal.fire({
      title: "Mark as Completed?",
      text: "This confirms the guest has checked out.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, complete",
    }).then((result) => {
      if (result.isConfirmed) {
        const toastId = toast.loading("Completing booking...");
        loadingBar.current.staticStart();
        bookingService
          .completeBooking(bookingId)
          .then(() => {
            toast.success("Booking marked as completed", { id: toastId });
            setBookings((prev) =>
              prev.map((b) =>
                b.bookingId === bookingId ? { ...b, status: "COMPLETED" } : b
              )
            );
          })
          .catch((error) => {
            toast.error(error.response?.data?.message || "Failed", { id: toastId });
          })
          .finally(() => loadingBar.current.complete());
      }
    });
  };

  // Mark as NO_SHOW
  const handleNoShow = (bookingId) => {
    Swal.fire({
      title: "Mark as No Show?",
      text: "Guest never arrived. This cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, mark no show",
      confirmButtonColor: "#dc2626",
    }).then((result) => {
      if (result.isConfirmed) {
        const toastId = toast.loading("Updating...");
        loadingBar.current.staticStart();
        bookingService
          .markNoShow(bookingId)
          .then(() => {
            toast.success("Booking marked as No Show", { id: toastId });
            setBookings((prev) =>
              prev.map((b) =>
                b.bookingId === bookingId ? { ...b, status: "NO_SHOW" } : b
              )
            );
          })
          .catch((error) => {
            toast.error(error.response?.data?.message || "Failed", { id: toastId });
          })
          .finally(() => loadingBar.current.complete());
      }
    });
  };

  const statusStyles = {
    CONFIRMED:  { bg: "#eff6ff", color: "#1d4ed8" },
    PENDING:    { bg: "#fff7ed", color: "#c2410c" },
    CANCELLED:  { bg: "#fef2f2", color: "#b91c1c" },
    COMPLETED:  { bg: "#f0fdf4", color: "#15803d" },
    NO_SHOW:    { bg: "#f5f5f5", color: "#6b7280" },
  };

  const filtered = filter === "ALL"
    ? bookings
    : bookings.filter((b) => b.status === filter);

  return (
    <div className="cozy-page">
      <div className="container">

        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h2 className="cozy-title mb-0">Manage Bookings</h2>
            <p className="cozy-subtitle mb-0">{filtered.length} bookings</p>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            {["ALL", "PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"].map((s) => (
              <button
                key={s}
                className={`btn ${filter === s ? "cozy-btn-primary" : "cozy-btn-outline"}`}
                style={{ fontSize: "0.8rem", padding: "4px 12px" }}
                onClick={() => setFilter(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="d-flex flex-column gap-3">
          {filtered.length === 0 ? (
            <div className="cozy-card p-4 text-center cozy-subtitle">
              No bookings found.
            </div>
          ) : (
            filtered.map((booking) => {
              const style = statusStyles[booking.status] || statusStyles.PENDING;
              return (
                <div className="cozy-card p-4" key={booking.bookingId}>
                  <div className="row align-items-center">

                    {/* Left — booking info */}
                    <div className="col-md-7">
                      <div className="d-flex align-items-center gap-2 mb-2">
                        <h6 className="fw-bold mb-0">Booking #{booking.bookingId}</h6>
                        <span
                          className="cozy-badge"
                          style={{ background: style.bg, color: style.color }}
                        >
                          {booking.status}
                        </span>
                        {booking.paymentStatus && (
                          <span
                            className="cozy-badge"
                            style={{
                              background: booking.paymentStatus === "SUCCESS" ? "#f0fdf4" : "#fff7ed",
                              color:      booking.paymentStatus === "SUCCESS" ? "#15803d" : "#c2410c",
                              fontSize:   "0.7rem",
                            }}
                          >
                            💳 {booking.paymentStatus}
                          </span>
                        )}
                      </div>

                      <div className="d-flex gap-3 cozy-subtitle" style={{ fontSize: "0.875rem" }}>
                        <span>👤 {booking.userName}</span>
                        <span>🏨 {booking.hotelName}</span>
                        <span>🏷 Room {booking.roomNumber}</span>
                      </div>
                      <div className="d-flex gap-3 cozy-subtitle mt-1" style={{ fontSize: "0.875rem" }}>
                        <span>📅 {booking.checkIn} → {booking.checkOut}</span>
                        <span>🌙 {booking.totalNights} night{booking.totalNights !== 1 ? "s" : ""}</span>
                        <span className="fw-semibold text-dark">₹{booking.totalAmount}</span>
                      </div>
                    </div>

                    {/* Right — actions based on status */}
                    <div className="col-md-5 d-flex gap-2 mt-3 mt-md-0 justify-content-md-end flex-wrap">

                      <button
                        className="btn cozy-btn-outline btn-sm"
                        onClick={() => navigate(`/bookings/${booking.bookingId}`)}
                      >
                        View
                      </button>

                      {/* PENDING — admin can confirm payment manually */}
                      {booking.status === "PENDING" && (
                        <button
                          className="btn cozy-btn-primary btn-sm"
                          onClick={() => handleConfirmPayment(booking)}
                        >
                          Confirm Payment
                        </button>
                      )}

                      {/* CONFIRMED — mark complete or no show */}
                      {booking.status === "CONFIRMED" && (
                        <>
                          <button
                            className="btn cozy-btn-success btn-sm"
                            onClick={() => handleComplete(booking.bookingId)}
                          >
                            Complete
                          </button>
                          <button
                            className="btn cozy-btn-danger btn-sm"
                            onClick={() => handleNoShow(booking.bookingId)}
                          >
                            No Show
                          </button>
                        </>
                      )}

                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

      </div>
    </div>
  );
}

export default ManageBookings;