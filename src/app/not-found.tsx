import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-[#fafafa]">
      <div className="w-16 h-16 rounded-2xl bg-[#502880]/10 flex items-center justify-center mb-4 text-[#502880] font-bold text-2xl font-mono">
        404
      </div>
      <h1 className="text-2xl font-bold text-[#171717] mb-2">Page Not Found</h1>
      <p className="text-sm text-[#8f8f8f] max-w-md mb-6">
        The room or visualizer page you are looking for does not exist or has moved.
      </p>
      <Link
        href="/"
        className="px-5 py-2.5 rounded-full bg-[#502880] hover:bg-[#381c5a] text-white text-xs font-semibold shadow-md transition-all"
      >
        Return to Wakefit Visualizer
      </Link>
    </div>
  );
}
