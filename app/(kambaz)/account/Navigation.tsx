"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAccountContext } from "./AccountContext";

export default function AccountNavigation() {
  const { currentUser } = useAccountContext();
  const pathname = usePathname() ?? "";

  const links = currentUser ? ["profile"] : ["signin", "signup"];

  if (currentUser?.role === "ADMIN") {
    links.push("users");
  }

  return (
    <div id="wd-account-navigation">
      {links.map((link) => (
        <span key={link}>
          <Link
            href={`/account/${link}`}
            className={
              pathname.endsWith(link)
                ? "font-semibold text-black"
                : "text-red-600"
            }
          >
            {link.charAt(0).toUpperCase() + link.slice(1)}
          </Link>
          <br />
        </span>
      ))}
    </div>
  );
}
