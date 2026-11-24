import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Navbar from '../components/Navbar';

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-6 py-24">
        <div className="max-w-md w-full text-center space-y-6">
          
          {/* Simple Bold Red 404 Accent */}
          <div className="text-red-500 font-mono font-bold text-6xl tracking-widest">
            404
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-heading font-medium tracking-wide text-white">
              Page Not Found
            </h1>
            <p className="text-xs sm:text-sm text-[#D0C5AF]/70 leading-relaxed font-light">
              The page you are looking for doesn't exist or has been moved.
            </p>
          </div>

          {/* Simple & Clean Navigation Buttons */}
          <div className="flex items-center justify-center gap-4 pt-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-5 py-2.5 rounded-sm border border-[#30463B] text-xs font-semibold uppercase tracking-wider text-[#D0C5AF] hover:text-white hover:border-gray-500 transition-colors flex items-center gap-2 cursor-pointer"
            >
              <ArrowLeft size={14} /> Go Back
            </button>

            <Link
              to="/"
              className="px-6 py-2.5 rounded-sm bg-red-600 hover:bg-red-700 text-white text-xs font-semibold uppercase tracking-wider transition-colors shadow-md shadow-red-950/40"
            >
              Back to Home
            </Link>
          </div>

        </div>
      </main>
    </div>
  );
};

export default NotFound;