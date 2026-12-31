import { useEffect, useState } from "react";

const DEFAULT_RESEND_SECONDS = 60;

export function useOtpResendCountdown(
  initialSeconds = DEFAULT_RESEND_SECONDS,
) {
  const [secondsRemaining, setSecondsRemaining] = useState(initialSeconds);

  useEffect(() => {
    if (secondsRemaining <= 0) return;

    const timer = setInterval(() => {
      setSecondsRemaining((seconds) => Math.max(seconds - 1, 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsRemaining]);

  return {
    secondsRemaining,
    canResend: secondsRemaining === 0,
    restartCountdown: () => setSecondsRemaining(initialSeconds),
  };
}
