import { Suspense } from 'react';
import RouteFallback from '@/components/shared/RouteFallback';
import { Outlet, Navigate } from "react-router-dom";
import Footer from '../components/shared/Footer';

const AuthLayout = () => {
  const isAuthenticated = false;

  return (
    <>
      {isAuthenticated ? (
        <Navigate to="/home" replace />
      ) : (
        /* Use 100dvh to prevent mobile address bar clipping/layout shifts */
        <div className="flex flex-col h-[100dvh] w-full overflow-hidden bg-[#050505] text-white">
          
          {/* Main content split wrapper - min-h-0 is essential for nested flex scrolling */}
          <div className="flex flex-1 min-h-0 w-full"> 
            
            {/* Scrollable form container with mobile overscroll protection. The child centres itself with m-auto: justify-center would push the top of a tall form out of reach. */}
            <section data-scroll-container className="flex flex-1 flex-col p-4 sm:p-6 overflow-y-auto overscroll-y-none custom-scrollbar">
              <div className="m-auto w-full max-w-md py-8">
                <Suspense fallback={<RouteFallback />}>
                    <Outlet />
                </Suspense>
              </div>
            </section>

            {/* Desktop side image preview */}
            <img
              src="/assets/images/side-image-small.png"
              alt=""
              aria-hidden="true"
              className="hidden xl:block w-1/2 object-cover bg-no-repeat"
              loading="lazy"
            />
          </div>

          <Footer />
        </div>
      )}
    </>
  );
};

export default AuthLayout;