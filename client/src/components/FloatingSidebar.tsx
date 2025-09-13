import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Home, 
  Settings, 
  Calendar, 
  Users, 
  BarChart3,
  Menu,
  X,
  ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface FloatingSidebarProps {
  className?: string;
}

const navigationItems = [
  {
    id: 'weekly-headlines',
    label: 'WEEKLY HEADLINES',
    icon: Home,
    active: true,
    badge: null
  },
  {
    id: 'admin-console',
    label: 'ADMIN CONSOLE',
    icon: Settings,
    active: false,
    badge: null
  }
];

const sectionItems = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: BarChart3,
    active: false
  },
  {
    id: 'events',
    label: 'Events',
    icon: Calendar,
    active: false
  },
  {
    id: 'team',
    label: 'Team',
    icon: Users,
    active: false
  }
];

export default function FloatingSidebar({ className = "" }: FloatingSidebarProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <>
      {/* Sidebar Toggle Button - Always visible with mobile optimization */}
      <motion.div
        className="fixed top-4 left-4 sm:top-6 sm:left-6 z-50"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Button
          variant="outline"
          size="icon"
          onClick={() => setIsExpanded(!isExpanded)}
          className="bg-white/90 backdrop-blur-md border border-gray-200/50 shadow-lg hover:shadow-xl transition-all 
                     w-11 h-11 sm:w-10 sm:h-10 touch-manipulation" /* Larger touch target on mobile */
          data-testid="button-sidebar-toggle"
        >
          {isExpanded ? <X className="w-5 h-5 sm:w-4 sm:h-4" /> : <Menu className="w-5 h-5 sm:w-4 sm:h-4" />}
        </Button>
      </motion.div>

      {/* Floating Sidebar */}
      <AnimatePresence>
        {isExpanded && (
          <>
            {/* Backdrop */}
            <motion.div
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsExpanded(false)}
            />

            {/* Sidebar Panel - Mobile responsive width */}
            <motion.div
              className={`fixed top-0 left-0 h-full w-[85vw] max-w-80 sm:w-80 bg-white shadow-2xl z-50 ${className}`}
              initial={{ x: -320, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -320, opacity: 0 }}
              transition={{ 
                type: "spring", 
                damping: 25, 
                stiffness: 200,
                opacity: { duration: 0.2 }
              }}
            >
              <div className="flex flex-col h-full">
                {/* Header */}
                <div className="p-6 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-red-500 rounded-lg flex items-center justify-center text-white font-bold text-lg">
                      B
                    </div>
                    <div>
                      <h2 className="font-bold text-gray-900">Bellagala</h2>
                      <p className="text-sm text-gray-500">WEEKLY HEADLINES</p>
                    </div>
                  </div>
                </div>

                {/* Navigation Section */}
                <div className="flex-1 p-4">
                  <div className="space-y-1 mb-8">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 mb-3">
                      NAVIGATION
                    </p>
                    
                    {navigationItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <motion.button
                          key={item.id}
                          className={`
                            w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all
                            ${item.active 
                              ? 'bg-orange-50 text-orange-700 border-l-3 border-orange-500' 
                              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                            }
                          `}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          data-testid={`nav-${item.id}`}
                        >
                          <Icon className="w-4 h-4" />
                          <span className="font-medium text-sm">{item.label}</span>
                          {item.badge && (
                            <Badge variant="secondary" className="ml-auto">
                              {item.badge}
                            </Badge>
                          )}
                          <ChevronRight className="w-3 h-3 ml-auto opacity-40" />
                        </motion.button>
                      );
                    })}
                  </div>

                  {/* Additional Sections */}
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 mb-3">
                      MANAGEMENT
                    </p>
                    
                    {sectionItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <motion.button
                          key={item.id}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-all"
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          data-testid={`nav-${item.id}`}
                        >
                          <Icon className="w-4 h-4" />
                          <span className="font-medium text-sm">{item.label}</span>
                          <ChevronRight className="w-3 h-3 ml-auto opacity-40" />
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-gray-100">
                  <div className="text-xs text-gray-400 px-3">
                    <p>© 2025 Bellagala</p>
                    <p>Weekly Headlines System</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}