"use client";

import { useEffect, useState } from "react";
import { FaUserCircle, FaPencilAlt, FaCheck } from "react-icons/fa";
import { IoCloseSharp } from "react-icons/io5";
import { useAccountContext, type User } from "../../../account/AccountContext";
import * as client from "../../../account/client";

export default function PeopleDetails({
  uid,
  onClose,
}: {
  uid: string | null;
  onClose: () => void;
}) {
  const { currentUser, setCurrentUser } = useAccountContext();
  const [user, setUser] = useState<User | null>(null);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const fetchUser = async () => {
      if (!uid) return;

      setUser(null);
      setEditing(false);
      setError("");

      try {
        const found = await client.findUserById(uid);

        if (active) {
          setUser(found);
          setName(`${found.firstName ?? ""} ${found.lastName ?? ""}`.trim());
        }
      } catch {
        if (active) setError("Unable to load user");
      }
    };

    fetchUser();

    return () => {
      active = false;
    };
  }, [uid]);

  const saveUser = async () => {
    if (!user || !name.trim()) return;

    const [firstName, ...remaining] = name.trim().split(/\s+/);
    const lastName = remaining.join(" ");

    const updatedUser = {
      ...user,
      firstName,
      lastName,
    };

    try {
      setError("");

      const saved = await client.updateUser(updatedUser);

      setUser(saved);

      if (saved._id === currentUser?._id) {
        setCurrentUser(saved);
      }

      setEditing(false);
      onClose();
    } catch {
      setError("Unable to update user");
    }
  };

  const deleteUser = async () => {
    if (!uid) return;

    try {
      setError("");
      await client.deleteUser(uid);
      onClose();
    } catch {
      setError("Unable to delete user");
    }
  };

  if (!uid) return null;

  return (
    <div className="wd-people-details fixed top-0 end-0 bottom-0 z-20 w-full max-w-sm overflow-y-auto bg-white p-4 shadow">
      <button
        type="button"
        onClick={onClose}
        className="wd-close-details absolute end-2 top-2"
        aria-label="Close details"
      >
        <IoCloseSharp className="text-3xl" />
      </button>

      <div className="mt-2 text-center">
        <FaUserCircle className="mx-auto text-4xl text-neutral-500" />
      </div>

      <hr className="my-3" />

      {error && (
        <p role="alert" className="mb-2 text-red-600">
          {error}
        </p>
      )}

      {!user && !error && <p>Loading user...</p>}

      {user && (
        <>
          <div className="wd-name mb-3 flex items-center gap-2 text-lg text-red-700">
            {editing ? (
              <>
                <input
                  aria-label="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveUser();
                  }}
                  className="w-full rounded border border-neutral-300 px-2 py-1"
                />

                <button type="button" onClick={saveUser} aria-label="Save user">
                  <FaCheck className="text-green-600" />
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => setEditing(true)}>
                  {user.firstName} {user.lastName}
                </button>

                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  aria-label="Edit user"
                >
                  <FaPencilAlt />
                </button>
              </>
            )}
          </div>
          <div className="mb-2">
            <b>Roles:</b>{" "}
            {editing ? (
              <select
                aria-label="Role"
                value={user.role}
                disabled={user._id === currentUser?._id}
                onChange={(e) => setUser({ ...user, role: e.target.value })}
                className="wd-roles rounded border border-neutral-300 px-2 py-1"
              >
                <option value="STUDENT">Student</option>
                <option value="TA">Assistant</option>
                <option value="FACULTY">Faculty</option>
                <option value="ADMIN">Administrator</option>
                <option value="USER">User</option>
              </select>
            ) : (
              <span className="wd-roles">{user.role}</span>
            )}
          </div>
          <div className="mb-2">
            <b>Email:</b>{" "}
            {editing ? (
              <input
                aria-label="Email"
                type="email"
                value={user.email ?? ""}
                onChange={(e) => setUser({ ...user, email: e.target.value })}
                className="wd-email w-full rounded border border-neutral-300 px-2 py-1"
              />
            ) : (
              <span className="wd-email">{user.email}</span>
            )}
          </div>
          <b>Login ID:</b> <span className="wd-login-id">{user.loginId}</span>
          <br />
          <b>Section:</b> <span className="wd-section">{user.section}</span>
          <br />
          <b>Total Activity:</b>{" "}
          <span className="wd-total-activity">{user.totalActivity}</span>
          <div className="mt-4">
            <button
              type="button"
              onClick={deleteUser}
              disabled={user._id === currentUser?._id}
              className="wd-delete float-end rounded bg-red-600 px-3 py-1 text-sm text-white disabled:opacity-50"
            >
              Delete
            </button>

            <button
              type="button"
              onClick={onClose}
              className="wd-cancel float-end me-2 rounded bg-neutral-200 px-3 py-1 text-sm"
            >
              Cancel
            </button>
          </div>
        </>
      )}
    </div>
  );
}
