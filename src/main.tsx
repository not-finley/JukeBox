import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';


import App from './App';
import AuthProvider from '@/lib/AuthContext';
import { QueryProvider } from './lib/react-query/QueryProvider';
import { Analytics } from "@vercel/analytics/react"
import { PlayerProvider } from './context/PlayerContext';
import ThemeProvider from './context/ThemeProvider';


ReactDOM.createRoot(document.getElementById('root')!).render(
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
)