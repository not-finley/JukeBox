import type { ReactNode } from "react";

// A phone drawn in CSS. The screen inside is laid out at a real phone's size (390 x 844) and scaled down to fit,
// so the mock-ups use the app's real text sizes rather than unreadably small ones.
const PhoneFrame = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`landing-phone ${className}`} aria-hidden="true">
    <div className="landing-phone_screen">
      <div className="landing-phone_canvas">{children}</div>
      <div className="landing-phone_island" />
    </div>
  </div>
);

export default PhoneFrame;
