import { useEffect } from "react";

// Medusa's own login, invite and reset screens are not used here: sign-in lives in the console.
export const ExitToConsole = () => {
  useEffect(() => { window.location.assign("/stores"); }, []);
  return null;
};
