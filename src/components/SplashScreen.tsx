import { useEffect, useState } from 'react';
import logoSrc from '../assets/logo.png';

export default function SplashScreen({ onDone }: { onDone: () => void }) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const exitTimer = setTimeout(() => setExiting(true), 1100);
    const doneTimer = setTimeout(onDone, 1500);
    return () => { clearTimeout(exitTimer); clearTimeout(doneTimer); };
  }, [onDone]);

  return (
    <div
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-3 bg-[#0a0a0a]"
      style={{ animation: exiting ? 'splashOut 0.38s ease-in both' : undefined }}
    >
      <img
        src={logoSrc}
        alt="Atelier Paralel"
        width={140}
        height={140}
        className="animate-splash-in rounded-2xl"
        style={{ animation: 'splashIn 0.5s cubic-bezier(0.25, 1, 0.5, 1) both' }}
      />
    </div>
  );
}
