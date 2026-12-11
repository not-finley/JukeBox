import { Music, RefreshCw, Home } from "lucide-react";

// Shown when something crashes while rendering. It sits above the router and providers, so it uses plain
// links and a full reload instead of anything that needs them.
const ErrorFallback = () => (
  <div className="flex flex-col items-center justify-center min-h-screen text-center px-4">
    <Music className="w-16 h-16 text-accent-500 mb-6" />
    <h1 className="text-3xl md:text-4xl font-bold text-white mb-3 tracking-tight">Something went wrong</h1>
    <p className="text-gray-400 text-lg max-w-md mb-8 leading-relaxed">
      Jukeboxd hit a snag. Reloading usually fixes it.
    </p>
    <div className="flex flex-col sm:flex-row gap-4">
      <button
        onClick={() => window.location.reload()}
        className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 text-on-accent hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-900/20"
      >
        <RefreshCw className="w-4 h-4" />
        Reload
      </button>
      <a
        href="/"
        className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gray-800 text-gray-200 hover:bg-gray-700 transition-all border border-gray-700"
      >
        <Home className="w-4 h-4" />
        Back to Home
      </a>
    </div>
  </div>
);

export default ErrorFallback;
