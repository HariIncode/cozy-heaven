import { useState, useEffect } from "react";
import Swal from "sweetalert2";
import toast from "react-hot-toast";

import refundService from "../../services/refundService";
import { useLoadingBar } from "../../context/LoadingBarContext";

function ManageRefunds() {
  const loadingBar = useLoadingBar();

  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");

  useEffect(() => {
    fetchRefunds();
  }, []);

  const fetchRefunds = () => {
    loadingBar.current.continuousStart();
    refundService
      .getAll()
      .then((res) => setRefunds(res.data))
      .catch(() => toast.error("Failed to load refunds"))
      .finally(() => {
        setLoading(false);
        loadingBar.current.complete();
      });
  };

  const handleApprove = (refundId) => {
    const toastId = toast.loading("Approving refund...");
    loadingBar.current.staticStart();
    refundService
      .approve(refundId)
      .then(() => {
        toast.success("Refund approved", { id: toastId });
        updateStatus(refundId, "APPROVED");
      })
      .catch((error) => {
        toast.error(error.response?.data?.message || "Failed", { id: toastId });
      })
      .finally(() => loadingBar.current.complete());
  };

  const handleProcess = (refundId) => {
    const toastId = toast.loading("Processing refund...");
    loadingBar.current.staticStart();
    refundService
      .process(refundId)
      .then(() => {
        toast.success("Refund processed — money sent to user", { id: toastId });
        updateStatus(refundId, "PROCESSED");
      })
      .catch((error) => {
        toast.error(error.response?.data?.message || "Failed", { id: toastId });
      })
      .finally(() => loadingBar.current.complete());
  };

  const handleReject = (refundId) => {
    Swal.fire({
      title: "Reject this refund?",
      input: "textarea",
      inputPlaceholder: "Enter reason for rejection...",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Reject",
      confirmButtonColor: "#dc2626",
    }).then((result) => {
      if (result.isConfirmed) {
        const toastId = toast.loading("Rejecting refund...");
        loadingBar.current.staticStart();
        refundService
          .reject(refundId, result.value)
          .then(() => {
            toast.success("Refund rejected", { id: toastId });
            updateStatus(refundId, "REJECTED");
          })
          .catch((error) => {
            toast.error(error.response?.data?.message || "Failed", {
              id: toastId,
            });
          })
          .finally(() => loadingBar.current.complete());
      }
    });
  };

  const updateStatus = (refundId, newStatus) => {
    setRefunds((prev) =>
      prev.map((r) =>
        r.refundId === refundId ? { ...r, refundStatus: newStatus } : r,
      ),
    );
  };

  const statusStyles = {
    REQUESTED: { bg: "#fff7ed", color: "#c2410c" },
    APPROVED: { bg: "#eff6ff", color: "#1d4ed8" },
    PROCESSED: { bg: "#f0fdf4", color: "#15803d" },
    REJECTED: { bg: "#fef2f2", color: "#b91c1c" },
  };

  const filtered =
    filter === "ALL"
      ? refunds
      : refunds.filter((r) => r.refundStatus === filter);

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="spinner-border text-primary" />
      </div>
    );
  }

  console.log("Refund", refunds);
  

  return (
    <div className="cozy-page">
      <div className="container">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h2 className="cozy-title mb-0">Manage Refunds</h2>
            <p className="cozy-subtitle mb-0">{filtered.length} refunds</p>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            {["ALL", "REQUESTED", "APPROVED", "PROCESSED", "REJECTED"].map(
              (s) => (
                <button
                  key={s}
                  className={`btn ${filter === s ? "cozy-btn-primary" : "cozy-btn-outline"}`}
                  style={{ fontSize: "0.8rem", padding: "4px 12px" }}
                  onClick={() => setFilter(s)}
                >
                  {s}
                </button>
              ),
            )}
          </div>
        </div>

        <div className="d-flex flex-column gap-3">
          {filtered.length === 0 ? (
            <div className="cozy-card p-4 text-center cozy-subtitle">
              No refunds found.
            </div>
          ) : (
            filtered.map((refund) => {
              const style =
                statusStyles[refund.refundStatus] || statusStyles.REQUESTED;
              return (
                <div className="cozy-card p-4" key={refund.refundId}>
                  <div className="row align-items-center">
                    <div className="col-md-8">
                      <div className="d-flex align-items-center gap-2 mb-2">
                        <h6 className="fw-bold mb-0">
                          Refund #{refund.refundId}
                        </h6>
                        <span
                          className="cozy-badge"
                          style={{ background: style.bg, color: style.color }}
                        >
                          {refund.refundStatus}
                        </span>
                      </div>
                      <div
                        className="d-flex gap-4 cozy-subtitle"
                        style={{ fontSize: "0.875rem" }}
                      >
                        <span>👤 {refund.userName}</span>
                        <span>📧 {refund.userEmail}</span>
                        <span>📱 {refund.userContact || "—"}</span>
                      </div>
                      <div
                        className="d-flex gap-4 cozy-subtitle mt-1"
                        style={{ fontSize: "0.875rem" }}
                      >
                        <span>Booking #{refund.bookingId}</span>
                        <span>
                          💰 ₹{refund.refundAmount} ({refund.refundPercentage}%)
                        </span>
                        <span>💳 {refund.paymentMethod || "UPI"}</span>
                      </div>
                      {refund.reason && (
                        <p
                          className="cozy-subtitle mt-2 mb-0"
                          style={{ fontSize: "0.85rem" }}
                        >
                          Reason: {refund.reason}
                        </p>
                      )}
                    </div>

                    <div className="col-md-4 d-flex gap-2 mt-3 mt-md-0 justify-content-md-end">
                      {refund.refundStatus === "REQUESTED" && (
                        <>
                          <button
                            className="btn cozy-btn-primary btn-sm"
                            onClick={() => handleApprove(refund.refundId)}
                          >
                            Approve
                          </button>
                          <button
                            className="btn cozy-btn-danger btn-sm"
                            onClick={() => handleReject(refund.refundId)}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {refund.refundStatus === "APPROVED" && (
                        <button
                          className="btn cozy-btn-success btn-sm"
                          onClick={() => handleProcess(refund.refundId)}
                        >
                          Mark Processed
                        </button>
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

export default ManageRefunds;
