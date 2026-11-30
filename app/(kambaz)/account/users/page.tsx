"use client";

import { useEffect, useState } from "react";
import PeopleTable from "../../courses/[cid]/people/Table";
import { useAccountContext, type User } from "../AccountContext";
import * as client from "../client";

export default function Users() {
  const { currentUser } = useAccountContext();
  const [users, setUsers] = useState<User[]>([]);
  const [role, setRole] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const admin = currentUser?.role === "ADMIN";

  const fetchUsers = async () => {
    try {
      setError("");

      const data = role
        ? await client.findUsersByRole(role)
        : name
          ? await client.findUsersByPartialName(name)
          : await client.findAllUsers();

      setUsers(data);
    } catch {
      setError("Unable to retrieve users");
    }
  };

  useEffect(() => {
    if (admin) fetchUsers();
  }, [admin, role, name]);

  const filterUsersByRole = (role: string) => {
    setRole(role);
    setName("");
  };

  const filterUsersByName = (name: string) => {
    setName(name);
    setRole("");
  };

  const createUser = async () => {
    try {
      setError("");

      const user = await client.createUser({
        firstName: "New",
        lastName: `User ${users.length + 1}`,
        username: `newuser${Date.now()}`,
        password: "password123",
        email: `email${users.length + 1}@neu.edu`,
        section: "S101",
        role: "STUDENT",
      });

      setRole("");
      setName("");

      if (role || name) {
        setUsers(await client.findAllUsers());
      } else {
        setUsers([...users, user]);
      }
    } catch {
      setError("Unable to create user");
    }
  };

  if (!admin) {
    return <p>Administrator access required.</p>;
  }

  return (
    <div id="wd-users-screen">
      <h3>Users</h3>

      <div className="mb-2 flex items-center gap-2">
        <input
          className="wd-filter-by-name mb-2 w-1/4 rounded border border-neutral-300 px-2 py-1"
          placeholder="Search people"
          value={name}
          onChange={(e) => filterUsersByName(e.target.value)}
        />

        <select
          value={role}
          onChange={(e) => filterUsersByRole(e.target.value)}
          className="wd-select-role mb-2 w-1/4 rounded border border-neutral-300 px-2 py-1"
        >
          <option value="">All Roles</option>
          <option value="STUDENT">Students</option>
          <option value="TA">Assistants</option>
          <option value="FACULTY">Faculty</option>
          <option value="ADMIN">Administrators</option>
        </select>

        <button
          type="button"
          id="wd-add-user"
          onClick={createUser}
          className="ms-auto mb-2 rounded bg-red-600 px-3 py-1 text-white"
        >
          + Users
        </button>
      </div>

      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}

      <PeopleTable users={users} fetchUsers={fetchUsers} />
    </div>
  );
}
