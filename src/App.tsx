import { Routes, Route, useNavigate } from 'react-router-dom';


import './globals.css';
import AuthLayout from './_auth/AuthLayout';
import RootLayout from './_root/RootLayout';
import SignedInLayout from './_root/SignedInLayout';
import InfoLayout from './_info/InfoLayout';
import LandingRedirect from './_info/LandingRedirect';
import AuthCallback from './_auth/AuthCallback';
import NotFound from './components/shared/NotFound';
import ScrollToTop from "./components/shared/ScrollToTop";
import RouteFallback from './components/shared/RouteFallback';
import { Toaster } from "@/components/ui/toaster"
import { Helmet } from 'react-helmet';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Suspense, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { nativeCallbackToRoute } from '@/lib/auth/oauth';
import { lazyWithReload as lazy } from '@/lib/lazyWithReload';
import { useTheme } from '@/context/themeContext';

const SigninForm = lazy(() => import('./_auth/forms/SigninForm'));
const SignupForm = lazy(() => import('./_auth/forms/SignupForm'));
const SelectAuth = lazy(() => import('./_auth/forms/SelectAuth'));
const ResetPasswordPage = lazy(() => import('./_auth/ResetPage'));
const ForgotPasswordPage = lazy(() => import('./_auth/ForgotPasswordPage'));
const About = lazy(() => import('./_info/About'));
const PrivacyPolicy = lazy(() => import('./_info/PrivacyPolicy'));
const Songs = lazy(() => import('./_root/pages/TrendingPage'));
const TrendingSongsPage = lazy(() => import('./_root/pages/TrendingSongsPage'));
const TrendingAlbumsPage = lazy(() => import('./_root/pages/TrendingAlbumsPage'));
const TrendingReviewsPage = lazy(() => import('./_root/pages/TrendingReviewsPage'));
const NewProfile = lazy(() => import('./_root/pages/NewProfile'));
const SongDetailsSection = lazy(() => import('./_root/pages/SongDetails'));
const ReviewPage = lazy(() => import('./_root/pages/ReviewPage'));
const Artist = lazy(() => import('./_root/pages/Artist'));
const Genre = lazy(() => import('./_root/pages/Genre'));
const Discography = lazy(() => import('./_root/pages/Discography'));
const Album = lazy(() => import('./_root/pages/Album'));
const Search = lazy(() => import('./_root/pages/Search'));
const PlaylistPage = lazy(() => import('./_root/pages/PlaylistPage'));
const Home = lazy(() => import('./_root/pages/Home'));
const Library = lazy(() => import('./_root/pages/Library'));
const LibraryReviews = lazy(() => import('./_root/pages/LibraryReviews'));
const LibraryRatings = lazy(() => import('./_root/pages/LibraryRatings'));
const LibraryListened = lazy(() => import('./_root/pages/LibraryListened'));
const UpdateProfile = lazy(() => import('./_root/pages/UpdateProfile'));
const AddReviewSong = lazy(() => import('./_root/pages/AddReviewSong'));
const AddReviewAlbum = lazy(() => import('./_root/pages/AddReviewAlbum'));
const CreatePlaylist = lazy(() => import('./_root/pages/CreatePlaylist'));
const Settings = lazy(() => import('./_root/pages/Settings'));
const Welcome = lazy(() => import('./_root/pages/Welcome'));
const AdminReports = lazy(() => import('./_root/pages/AdminReports'));
const AdminStats = lazy(() => import('./_root/pages/AdminStats'));

const App = () => {
  const { resolved } = useTheme();
  const navigate = useNavigate();

  // Google sign-in runs in the system browser and comes back as a ca.jukeboxd.app:// link.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const handle = CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      const route = nativeCallbackToRoute(url);
      if (!route) return;
      Browser.close().catch(() => {});
      navigate(route, { replace: true });
    });
    return () => { handle.then((h) => h.remove()); };
  }, [navigate]);

  useEffect(() => {
    const initializeApp = async () => {
      if (Capacitor.isNativePlatform()) {
        // Capacitor's names are about the page behind the bar: Dark = light icons for a dark page.
        await StatusBar.setStyle({ style: resolved === 'light' ? Style.Light : Style.Dark });
        await StatusBar.setOverlaysWebView({ overlay: true });
      }
    };

    initializeApp();
  }, [resolved]);
  return (
  <main className="flex flex-col min-h-screen">
        <ScrollToTop />
        <Helmet>
          <meta name="description" content="A place to review and share music!"></meta>
        </Helmet>
        <Suspense fallback={<RouteFallback />}>
        <Routes>
            <Route path="/auth/callback" element={<AuthCallback />} />
            {/* public routes */}
            <Route element={<AuthLayout />}>
              <Route path="/auth-select" element={<SelectAuth />}/>
              <Route path="/sign-up" element={<SignupForm />}/>
              <Route path="/sign-in" element={<SigninForm />}/>
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage/>}/>
            </Route>

            

           <Route element={<InfoLayout />}>
              <Route index element={<LandingRedirect />} />
              <Route path="/about" element={<About />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
            </Route>

            <Route element={<RootLayout />}>
              <Route path="/trending" element={<Songs />}/>
              <Route path="/trending/songs" element={<TrendingSongsPage/>}/>
              <Route path="/trending/albums" element={<TrendingAlbumsPage/>}/>
              <Route path="/trending/reviews" element={<TrendingReviewsPage/>}/>
              <Route path="/profile/:id/*" element={<NewProfile />}/>
              <Route path="/song/:id" element={<SongDetailsSection />}/>
              <Route path="/review/:id" element={<ReviewPage />}/>
              <Route path="/genre/:name" element={<Genre />}/>
              <Route path="/artist/:id" element={<Artist />}/>
              <Route path="/artist/:id/discography" element={<Discography />}/>
              <Route path="/album/:id" element={<Album />}/>
              <Route path="/search" element={<Search  />}/>
              <Route path="/playlist/:id" element={<PlaylistPage />}/>
              <Route path="*" element={<NotFound />} />
            </Route>
            {/* private routes */}
            <Route element={<SignedInLayout />}>
              <Route path="/home" element={<Home />}/>
              <Route path="/library" element={<Library />}/>
              <Route path="/library/reviews" element={<LibraryReviews />}/>
              <Route path="/library/rated" element={<LibraryRatings />}/>
              <Route path="/library/listened" element={<LibraryListened />}/>
              <Route path="/update-profile/:id" element={<UpdateProfile />}/>
              <Route path="/song/:id/add-review" element={<AddReviewSong />}/>
              <Route path="/album/:id/add-review" element={<AddReviewAlbum />}/>
              <Route path="/create-playlist" element={<CreatePlaylist />}/>
              <Route path="/settings" element={<Settings />}/>
              <Route path="/welcome" element={<Welcome />}/>
              <Route path="/admin/reports" element={<AdminReports />}/>
              <Route path="/admin/stats" element={<AdminStats />}/>
            </Route>
        </Routes>
        </Suspense>
        <Toaster />
    </main>
  )
}

export default App