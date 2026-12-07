export default function NotFound() {
  return (
    <div className="container-page py-28 text-center">
      <p className="eyebrow mx-auto">404</p>
      <h1 className="mt-4 text-3xl sm:text-4xl font-bold text-[#0B2D4A]">Page not found</h1>
      <p className="mt-3 text-[#66727D]">The page you are looking for doesn’t exist or has moved.</p>
      <a href="/" className="btn-primary mt-6 inline-flex">Back to Home</a>
    </div>
  );
}
