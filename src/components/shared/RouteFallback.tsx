import Loader from "@/components/shared/loader";

const RouteFallback = () => (
    <div className="flex-center w-full min-h-[40vh]" role="status" aria-label="Loading page">
        <Loader />
    </div>
);

export default RouteFallback;
