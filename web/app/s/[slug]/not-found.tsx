import Link from "next/link";

export default function NotFound() {
  return <div className="sf-wrap done"><h1>Page not found</h1><p>The page you are looking for does not exist or has moved.</p><Link href="/" className="sf-btn">Back to the store</Link></div>;
}
