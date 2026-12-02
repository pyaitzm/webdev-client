"use client";

import { useParams } from "next/navigation";
import { useAccountContext } from "../../../account/AccountContext";
import { BoardProvider } from "./shared/BoardProvider";

export default function PiazzaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { cid } = useParams<{ cid: string }>();
  const { currentUser } = useAccountContext();
  return (
    <BoardProvider
      key={cid + ":" + (currentUser?._id ?? "guest")}
      courseId={cid}
    >
      {children}
    </BoardProvider>
  );
}
