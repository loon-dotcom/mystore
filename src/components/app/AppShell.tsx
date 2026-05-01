import { ReactNode } from 'react';
import { classNames } from '../../utils/formatters';

interface AppShellProps {
  children: ReactNode;
  className?: string;
}

export default function AppShell({ children, className }: AppShellProps) {
  return (
    <div
      className={classNames(
        'flex flex-col min-h-screen w-full bg-vault-bg text-[#F5F5F1] overflow-x-hidden',
        className,
      )}
    >
      {children}
    </div>
  );
}
