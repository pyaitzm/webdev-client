"use client";

import { useState, type ReactNode } from "react";
import { FaUserCircle } from "react-icons/fa";
import { useAccountContext, type User } from "../../../account/AccountContext";
import PeopleDetails from "./Details";

export default function PeopleTable({
  users = [],
  fetchUsers,
  renderActions,
}: {
  users?: User[];
  fetchUsers: () => void;
  renderActions?: (user: User) => ReactNode;
}) {
  const { currentUser } = useAccountContext();
  const [showDetails, setShowDetails] = useState(false);
  const [showUserId, setShowUserId] = useState<string | null>(null);

  const canManage =
    currentUser?.role === "ADMIN" || currentUser?.role === "FACULTY";

  return (
    <div id="wd-people-table" className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-neutral-300">
            <th className="p-2">Name</th>
            <th className="p-2">Login ID</th>
            <th className="p-2">Section</th>
            <th className="p-2">Role</th>
            <th className="p-2">Last Activity</th>
            <th className="p-2">Total Activity</th>

            {renderActions && <th className="p-2">Enrollment</th>}
          </tr>
        </thead>

        <tbody>
          {users.map((user) => (
            <tr key={user._id} className="odd:bg-neutral-50">
              <td className="wd-full-name p-2 text-nowrap">
                <FaUserCircle className="me-2 inline align-middle text-3xl text-neutral-500" />

                <button
                  type="button"
                  disabled={!canManage}
                  className={canManage ? "cursor-pointer text-red-600" : ""}
                  onClick={() => {
                    setShowUserId(user._id);
                    setShowDetails(true);
                  }}
                >
                  <span className="wd-first-name">{user.firstName}</span>{" "}
                  <span className="wd-last-name">{user.lastName}</span>
                </button>
              </td>

              <td className="wd-login-id p-2">{user.loginId}</td>

              <td className="wd-section p-2">{user.section}</td>

              <td className="wd-role p-2">{user.role}</td>

              <td className="wd-last-activity p-2">{user.lastActivity}</td>

              <td className="wd-total-activity p-2">{user.totalActivity}</td>

              {renderActions && <td className="p-2">{renderActions(user)}</td>}
            </tr>
          ))}
        </tbody>
      </table>

      {showDetails && (
        <PeopleDetails
          uid={showUserId}
          onClose={() => {
            setShowDetails(false);
            setShowUserId(null);
            fetchUsers();
          }}
        />
      )}
    </div>
  );
}
