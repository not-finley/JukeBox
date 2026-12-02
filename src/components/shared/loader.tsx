import { maskImage } from "@/lib/maskImage";

// A mask filled with the text colour, so the spinner is white on dark and dark on light.
const Loader = () => (
  <div className="flex-center w-full">
    <span
      role="status"
      aria-label="Loading"
      className="inline-block w-6 h-6 animate-spin bg-white"
      style={maskImage("/assets/icons/loader.svg")}
    />
  </div>
);

export default Loader;
