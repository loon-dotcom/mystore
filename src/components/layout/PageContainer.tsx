import { type ReactNode } from 'react';
import { classNames } from '../../utils/formatters';

interface PageContainerProps {
  children: ReactNode;
  className?: string;
  padBottom?: boolean;
}

export default function PageContainer({ children, className, padBottom = true }: PageContainerProps) {
  return (
    <main
      className={classNames(
        'flex-1 overflow-y-auto animate-fade-in',
        padBottom ? 'pb-24' : '',
        className,
      )}
    >
      {children}
    </main>
  );
}
