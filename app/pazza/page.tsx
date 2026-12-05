import Link from "next/link";
import "../globals.css";

export default function PazzaProject() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <p className="text-sm font-medium text-gray-600">
        CS5610 Web Development · Section 02
      </p>
      <h1 className="my-4 text-4xl font-semibold">Kambaz Pazza</h1>
      <p>Questions, Answers, and Discussions in Kambaz</p>
      <p className="my-6">Pyait (Ryan) Myat & Minjing Liu</p>
      <Link
        href="/account/signin"
        className="inline-block rounded bg-red-700 px-4 py-2 text-white"
      >
        Open Kambaz
      </Link>
      <br />
      <br />
      <a
        href="https://github.com/pyaitzm/webdev-client/tree/pazza"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block rounded bg-gray-700 px-4 py-2 text-white"
      >
        Open Frontend GitHub Repo
      </a>{" "}
      <a
        href="https://github.com/pyaitzm/webdev-server/tree/pazza-api"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block rounded bg-gray-700 px-4 py-2 text-white"
      >
        Open Backend GitHub Repo
      </a>
    </main>
  );
}
