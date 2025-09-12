import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Plus, Edit3, Settings } from 'lucide-react';

interface FloatingActionButtonProps {
  onClick: () => void;
  variant?: 'create' | 'edit' | 'admin';
  className?: string;
}

const variantConfig = {
  create: {
    icon: Plus,
    bg: 'bg-gradient-to-r from-brand-purple to-brand-purple-light',
    hover: 'hover:from-brand-purple-light hover:to-brand-pink'
  },
  edit: {
    icon: Edit3,
    bg: 'bg-gradient-to-r from-brand-blue to-brand-pink',
    hover: 'hover:from-brand-pink hover:to-brand-purple-light'
  },
  admin: {
    icon: Settings,
    bg: 'bg-gradient-to-r from-brand-purple-light to-brand-pink',
    hover: 'hover:from-brand-purple hover:to-brand-purple-light'
  }
};

export default function FloatingActionButton({ 
  onClick, 
  variant = 'create', 
  className = "" 
}: FloatingActionButtonProps) {
  const config = variantConfig[variant];
  const Icon = config.icon;

  return (
    <motion.div
      className={`fixed bottom-6 right-6 z-50 ${className}`}
      initial={{ scale: 0, rotate: -180 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{
        type: "spring",
        stiffness: 260,
        damping: 20,
        delay: 0.3
      }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
    >
      <Button
        onClick={onClick}
        size="lg"
        className={`
          w-14 h-14 rounded-full shadow-xl hover:shadow-2xl transition-all duration-300 border-0
          ${config.bg} ${config.hover} text-white
        `}
      >
        <Icon className="w-6 h-6" />
      </Button>
    </motion.div>
  );
}