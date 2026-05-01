import { ReactNode, forwardRef } from 'react';
import { classNames } from '../../utils/formatters';

interface PageProps {
  children: ReactNode;
  className?: string;
  noPadding?: boolean;
  bottomGutter?: number; // extra px above fixed bottom tabs / sticky CTA
}

const Page = forwardRef<HTMLDivElement, PageProps>(function Page(
  { children, className, noPadding, bottomGutter = 96 },
  ref,
) {
  return (
    <main
      ref={ref}
      className={classNames(
        'flex-1 w-full overflow-y-auto overflow-x-hidden overscroll-contain',
        noPadding ? '' : 'px-4',
        className,
      )}
      style={{ paddingBottom: `calc(env(safe-area-inset-bottom) + ${bottomGutter}px)` }}
    >
      {children}
    </main>
  );
});

export default Page;
