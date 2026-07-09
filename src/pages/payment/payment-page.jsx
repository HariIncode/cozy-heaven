import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import toast from "react-hot-toast";

import bookingService from "../../services/bookingService";
import paymentService from "../../services/paymentService";
import { useLoadingBar } from "../../context/LoadingBarContext";

function getSecretKey(transactionId) {
  if (!transactionId) return "";
  return transactionId.replace(/\D/g, "").slice(-6);
}

function PaymentPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const loadingBar = useLoadingBar();

  const [booking, setBooking] = useState(null);
  const [inputKey, setInputKey] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadingBar.current.continuousStart();
    bookingService
      .get(bookingId)
      .then((res) => setBooking(res.data))
      .catch(() => toast.error("Failed to load booking"))
      .finally(() => loadingBar.current.complete());
  }, [bookingId]);

  const secretKey = getSecretKey(booking?.transactionId);

  const handleConfirm = () => {
    if (inputKey.trim() !== secretKey) {
      setError("Incorrect key. Please try again.");
      return;
    }
    setError("");
    setLoading(true);
    const toastId = toast.loading("Confirming payment...");
    loadingBar.current.staticStart();

    paymentService
      .updatePaymentStatus({ paymentId: booking.paymentId, status: "SUCCESS" })
      .then(() => {
        toast.success("Payment successful!", { id: toastId });
        navigate(`/bookings/${bookingId}`);
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || "Payment failed", {
          id: toastId,
        });
      })
      .finally(() => {
        setLoading(false);
        loadingBar.current.complete();
      });
  };

  const handleCancel = () => {
    setLoading(true);
    const toastId = toast.loading("Cancelling booking...");
    loadingBar.current.staticStart();

    bookingService
      .cancelBooking({
        bookingId: Number(bookingId),
        reason: "Payment cancelled by user",
      })
      .then(() => {
        toast.success("Booking cancelled", { id: toastId });
        navigate(`/bookings/${bookingId}`);
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || "Cancellation failed", {
          id: toastId,
        });
      })
      .finally(() => {
        setLoading(false);
        loadingBar.current.complete();
      });
  };

  if (!booking) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="spinner-border text-primary" />
      </div>
    );
  }

  return (
    <div
      className="cozy-page d-flex align-items-center justify-content-center"
      style={{ minHeight: "80vh" }}
    >
      <div style={{ width: "100%", maxWidth: 420 }}>
        <div className="cozy-card p-4 p-md-5">
          {/* Header */}
          <div className="text-center mb-4">
            <h4 className="fw-bold mb-1">Complete Payment</h4>
            <p className="cozy-subtitle small mb-0">
              {booking.hotelName} · ₹{booking.totalAmount}
            </p>
          </div>

          <div className="cozy-divider" />

          {/* QR Code */}
          <div className="text-center mb-4">
            <p className="cozy-subtitle small mb-3">
              Scan to reveal your secret key
            </p>
            <div
              style={{
                display: "inline-block",
                border: "3px solid #000",
                borderRadius: 12,
                boxShadow: "5px 5px 0px #000",
                padding: 10,
                background: "#fff",
              }}
            >
              <QRCodeSVG
                value={secretKey}
                size={180}
                bgColor="#ffffff"
                fgColor="#111111"
                level="M"
              />
            </div>
          </div>

          {/* Secret Key Input */}
          <div className="mb-3">
            <label
              className="form-label fw-semibold"
              style={{ fontSize: "0.9rem" }}
            >
              Enter Secret Key
            </label>
            <input
              type="text"
              className="form-control cozy-input text-center fw-bold"
              style={{
                fontSize: "1.5rem",
                letterSpacing: "0.4rem",
                padding: "12px",
              }}
              maxLength={6}
              placeholder="······"
              value={inputKey}
              onChange={(e) => {
                setInputKey(e.target.value.replace(/\D/g, "").slice(0, 6));
                setError("");
              }}
              onKeyDown={(e) =>
                e.key === "Enter" && inputKey.length === 6 && handleConfirm()
              }
            />
            {error && <p className="text-danger small mt-1 mb-0">{error}</p>}
          </div>

          {/* Actions */}
          <button
            className="btn cozy-btn-primary w-100 mb-2"
            style={{ padding: "11px" }}
            disabled={inputKey.length !== 6 || loading}
            onClick={handleConfirm}
          >
            {loading ? (
              <span className="spinner-border spinner-border-sm me-2" />
            ) : null}
            Confirm Payment
          </button>

          <button
            className="btn cozy-btn-outline w-100"
            style={{ padding: "11px" }}
            disabled={loading}
            onClick={handleCancel}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export default PaymentPage;
