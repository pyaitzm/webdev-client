import Link from "next/link";

export default function Labs() {
  const HTTP_SERVER = process.env.NEXT_PUBLIC_HTTP_SERVER;

  return (
    <div id="wd-labs">
      <h1>Labs</h1>
      <h2>Pyait (Ryan) Myat</h2>
      <p>CS5610 Section 02</p>

      <a
        href="https://github.com/pyaitzm/webdev-client"
        id="wd-github"
        target="_blank"
        rel="noopener noreferrer"
      >
        webdev-client GitHub Repository
      </a>
      <br />

      <a
        href="https://github.com/pyaitzm/webdev-server"
        id="wd-github-server"
        target="_blank"
        rel="noopener noreferrer"
      >
        webdev-server GitHub Repository
      </a>
      <br />

      <a
        href={HTTP_SERVER}
        id="wd-render"
        target="_blank"
        rel="noopener noreferrer"
      >
        webdev-server Render
      </a>

      <ul>
        <li>
          <Link href="/labs/lab1">Lab 1: HTML Examples</Link>
        </li>
        <li>
          <Link href="/labs/lab2">Lab 2: CSS Basics</Link>
        </li>
        <li>
          <Link href="/labs/lab3">Lab 3: JavaScript Fundamentals</Link>
        </li>
        <li>
          <Link href="/labs/lab4">Lab 4: Client State</Link>
        </li>
        <li>
          <Link href="/labs/lab5">Lab 5: RESTful Web APIs</Link>
        </li>
        <li>
          <Link href="/labs/lab6">Lab 6: MongoDB</Link>
        </li>
      </ul>
    </div>
  );
}
