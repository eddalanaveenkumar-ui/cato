import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LayoutDashboard, FolderOpen, Film, Settings, Zap } from 'lucide-react';
import { useUIStore } from '../../stores/uiStore';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/projects', icon: FolderOpen, label: 'Projects' },
];

export default function Sidebar() {
  const expanded = useUIStore((s) => s.sidebarExpanded);
  const setExpanded = useUIStore((s) => s.setSidebarExpanded);

  return (
    <motion.aside
      className="fixed left-0 top-0 h-screen z-40 glass-panel border-r border-white/5 flex flex-col items-center py-6"
      animate={{ width: expanded ? 220 : 72 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
    >
      {/* Logo */}
      <div className="flex items-center gap-2 mb-10 px-4 w-full">
        <div className="w-9 h-9 rounded-xl gradient-bg flex items-center justify-center shrink-0">
          <Zap size={18} className="text-white" />
        </div>
        {expanded && (
          <motion.span
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-base font-bold gradient-text whitespace-nowrap"
          >
            RetentionOS
          </motion.span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 w-full px-3 space-y-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group
              ${isActive
                ? 'bg-white/5 text-white border-l-2 border-blue-500'
                : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.03]'
              }`
            }
          >
            <Icon size={20} className="shrink-0" />
            {expanded && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-sm font-medium whitespace-nowrap"
              >
                {label}
              </motion.span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Settings at bottom */}
      <div className="w-full px-3">
        <button className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-500 hover:text-slate-300 hover:bg-white/[0.03] transition-all w-full">
          <Settings size={20} className="shrink-0" />
          {expanded && <span className="text-sm font-medium">Settings</span>}
        </button>
      </div>
    </motion.aside>
  );
}
