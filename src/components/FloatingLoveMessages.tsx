import { useEffect, useState } from 'react';
import { motion } from 'motion/react';

const WHISPERS = [
  'You make every ordinary day feel magical',
  'My favorite place in the world is next to you',
  'Every heartbeat whispers your name',
  'Forever begins with one little smile',
  'You are the brightest sparkle in my sky',
];

const CELEBRATION_WHISPERS = [
  'Two hearts, one unforgettable story',
  'Officially the happiest moment ever',
  'Here is to endless laughter & sweet memories',
  'Always & forever starts today',
];

interface FloatingLoveMessagesProps {
  celebrating: boolean;
  worldShift: { x: number; y: number };
}

export function FloatingLoveMessages({ celebrating, worldShift }: FloatingLoveMessagesProps) {
  const [index, setIndex] = useState(0);
  const messages = celebrating ? CELEBRATION_WHISPERS : WHISPERS;

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % messages.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [messages.length]);

  const topMessage = messages[index % messages.length];

  return (
    <motion.div
      aria-hidden="true"
      animate={{
        x: worldShift.x * 0.75,
        y: worldShift.y * 0.55,
      }}
      transition={{ type: 'spring', stiffness: 200, damping: 22 }}
      className="love-whisper-wrap pointer-events-none fixed inset-x-0 z-[5] flex justify-center text-center"
    >
      <p
        key={`${celebrating ? 'c' : 'p'}-${topMessage}`}
        className="love-whisper-text font-display italic font-medium text-[#6c0f38]/85 drop-shadow-[0_2px_10px_rgba(255,255,255,0.9)] transition-opacity duration-700"
      >
        “{topMessage}”
      </p>
    </motion.div>
  );
}
