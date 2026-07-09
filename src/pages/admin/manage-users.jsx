import { useState, useEffect } from "react";
import Swal from "sweetalert2";
import toast from "react-hot-toast";

import userService from "../../services/userService";
import { useLoadingBar } from "../../context/LoadingBarContext";

function ManageBooking() {
  const loadingBar = useLoadingBar();
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState("ALL");

  useEffect(() => {
    fetchUssers();
  }, []);

  const fetchUssers = () => {
    loadingBar.current.continuousStart();
    userService
      .getAll()
      .then((res) => {
        setUsers(res.data);
      })
      .catch(() => {
        toast.error("Failed to load users");
      })
      .finally(() => {
        loadingBar.current.complete();
      });
  };

  const handleDelete = (userId, userName) => {
    Swal.fire({
      title: `Delete ${userName}?`,
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      confirmButtonColor: "#dc2626",
    }).then((result) => {
      if (result.isConfirmed) {
        const toastId = toast.loading("Deleting user...");
        loadingBar.current.staticStart();
        userService
          .delete(userId)
          .then(() => {
            toast.success("User deleted", {
              id: toastId,
            });
            setUsers((prev) => prev.filter((u) => u.userId !== userId));
          })
          .catch((err) => {
            toast.error(err.response.data || "Delete failed", { id: toastId });
          })
          .finally(() => {
            loadingBar.current.complete();
          });
      }
    });
  };

  const roleColors = {
    ADMIN: { bg: "#fef2f2", color: "#b91c1c" },
    HOTEL_OWNER: { bg: "#fff7ed", color: "#c2410c" },
    GUEST: { bg: "#eff6ff", color: "#1d4ed8" },
  };

  const filtered =
    filter === "ALL" ? users : users.filter((u) => u.role === filter);

  return (
    <div className="cozy-page">
      <div className="container">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h2 className="cozy-title mb-0">Manage Users</h2>
            <p className="cozy-subtitle mb-0">{filtered.length} users</p>
          </div>
          {/* Role filter */}
          <div className="d-flex gap-2">
            {["ALL", "GUEST", "HOTEL_OWNER", "ADMIN"].map((role) => (
              <button
                key={role}
                className={`btn ${filter === role ? "cozy-btn-primary" : "cozy-btn-outline"}`}
                style={{ fontSize: "0.8rem", padding: "4px 12px" }}
                onClick={() => setFilter(role)}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        <div className="cozy-card overflow-hidden">
          <table className="table mb-0">
            <thead style={{ background: "#f8f9fa" }}>
              <tr>
                <th className="fw-semibold">ID</th>
                <th className="fw-semibold">Name</th>
                <th className="fw-semibold">Email</th>
                <th className="fw-semibold">Contact</th>
                <th className="fw-semibold">Role</th>
                <th className="fw-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => {
                const style = roleColors[user.role] || roleColors.GUEST;
                return (
                  <tr key={user.userId}>
                    <td className="cozy-subtitle">#{user.userId}</td>
                    <td className="fw-semibold">{user.name}</td>
                    <td className="cozy-subtitle">{user.email}</td>
                    <td className="cozy-subtitle">
                      {user.contactNumber || "—"}
                    </td>
                    <td>
                      <span
                        className="cozy-badge"
                        style={{ background: style.bg, color: style.color }}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn cozy-btn-danger btn-sm"
                        style={{ fontSize: "0.8rem" }}
                        onClick={() => handleDelete(user.userId, user.name)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="p-4 text-center cozy-subtitle">No users found.</div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ManageBooking;
