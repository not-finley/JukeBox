import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';


import App from './App';
import AuthProvider from '@/lib/AuthContext';
import { QueryProvider } from './lib/react-query/QueryProvider';
import { Analytics } from "@vercel/analytics/react"
import { PlayerProvider } from './context/PlayerContext';
import ThemeProvider from './context/ThemeProvider';
import { ErrorBoundary } from '@sentry/react';
import ErrorFallback from '@/components/shared/ErrorFallback';
import { initMonitoring } from '@/lib/monitoring';

initMonitoring();

ReactDOM.createRoot(document.getElementById('root')!).render(
    <ErrorBoundary fallback={<ErrorFallback />}>
        <BrowserRouter>
            <ThemeProvider>
                <QueryProvider>
                    <AuthProvider>
                        <Analytics/>
                            <PlayerProvider>
                                <App/>
                            </PlayerProvider>
                    </AuthProvider>
                </QueryProvider>
            </ThemeProvider>
        </BrowserRouter>
    </ErrorBoundary>
)