import { CREATOR_CREDIT_TEXT } from '../data/loveLetterContent';

interface CreatorCreditProps {
  /** 'floating' anchors gently at viewport bottom edge; 'inline' sits at the bottom of scrollable pages/cards */
  variant?: 'floating' | 'inline' | 'card';
  /** Surface tone for optimal contrast against bright pink backgrounds vs light blush cards */
  tone?: 'light' | 'rose';
  className?: string;
}

/**
 * Minimal, elegant creator attribution displaying the exact required text:
 * "Created by So Yi Jung"
 */
export function CreatorCredit({
  variant = 'inline',
  tone = 'light',
  className = '',
}: CreatorCreditProps) {
  const toneClass =
    tone === 'rose'
      ? 'creator-credit-rose text-[#831843]/85'
      : 'creator-credit-light text-white/95';

  if (variant === 'floating') {
    return (
      <footer
        data-testid="creator-credit"
        className={`creator-credit-floating pointer-events-none fixed inset-x-0 z-20 flex justify-center px-4 text-center select-none ${className}`}
      >
        <p className={`creator-credit-text font-medium tracking-[0.06em] ${toneClass}`}>
          {CREATOR_CREDIT_TEXT}
        </p>
      </footer>
    );
  }

  if (variant === 'card') {
    return (
      <p
        data-testid="creator-credit"
        className={`creator-credit-text mt-3.5 text-center font-medium tracking-[0.06em] select-none ${toneClass} ${className}`}
      >
        {CREATOR_CREDIT_TEXT}
      </p>
    );
  }

  return (
    <footer
      data-testid="creator-credit"
      className={`mt-7 flex justify-center px-4 text-center select-none sm:mt-9 ${className}`}
    >
      <p className={`creator-credit-text font-medium tracking-[0.06em] ${toneClass}`}>
        {CREATOR_CREDIT_TEXT}
      </p>
    </footer>
  );
}
