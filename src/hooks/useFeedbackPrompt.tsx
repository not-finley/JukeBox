import { useState } from "react";

const STORAGE_KEYS = {
  ACTION_COUNT: "jukeboxd_action_count",
  LAST_PROMPTED: "jukeboxd_feedback_last_prompted",
  HAS_SUBMITTED: "jukeboxd_feedback_submitted",
};

const COOLDOWN_DAYS = 14;
const TRIGGER_AT_ACTION = 3; // Trigger on their 3rd review/listen

export const useFeedbackPrompt = () => {
  const [showPrompt, setShowPrompt] = useState(false);

  const trackActionAndCheckPrompt = () => {
    // 1. Don't bother users who already gave feedback
    if (localStorage.getItem(STORAGE_KEYS.HAS_SUBMITTED) === "true") return;

    // 2. Increment their review/listen count
    const currentCount = parseInt(localStorage.getItem(STORAGE_KEYS.ACTION_COUNT) || "0", 10) + 1;
    localStorage.setItem(STORAGE_KEYS.ACTION_COUNT, currentCount.toString());

    // 3. Check cooldown
    const lastPrompted = localStorage.getItem(STORAGE_KEYS.LAST_PROMPTED);
    if (lastPrompted) {
      const daysSince = (Date.now() - parseInt(lastPrompted, 10)) / (1000 * 60 * 60 * 24);
      if (daysSince < COOLDOWN_DAYS) return;
    }

    // 4. Trigger on the 3rd action (and every 10th after that if ignored)
    if (currentCount === TRIGGER_AT_ACTION || (currentCount > TRIGGER_AT_ACTION && currentCount % 10 === 0)) {
      localStorage.setItem(STORAGE_KEYS.LAST_PROMPTED, Date.now().toString());
      setShowPrompt(true);
    }
  };

  const markFeedbackSubmitted = () => {
    localStorage.setItem(STORAGE_KEYS.HAS_SUBMITTED, "true");
    setShowPrompt(false);
  };

  return {
    showPrompt,
    setShowPrompt,
    trackActionAndCheckPrompt,
    markFeedbackSubmitted,
  };
};