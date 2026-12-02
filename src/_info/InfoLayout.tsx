import { Suspense } from 'react';
import RouteFallback from '@/components/shared/RouteFallback';
import Footer from "@/components/shared/Footer";
import InfoHeader from "./InfoHeader";
import { Outlet } from "react-router-dom";

const InfoLayout = () => {
    return (
        <div className="min-h-screen flex flex-col bg-dark-1">
            <InfoHeader />
            <main className="flex-1">
                <Suspense fallback={<RouteFallback />}>
                    <Outlet />
                </Suspense>
            </main>
            <Footer />
        </div>
    );
};

export default InfoLayout;