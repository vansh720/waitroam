import { ChartColumn, ListOrdered, QrCode, Settings } from 'lucide-react';
import { NavLink } from 'react-router';

const links = [
  { to: '/staff', label: 'Queue', Icon: ListOrdered },
  { to: '/staff/analytics', label: 'Analytics', Icon: ChartColumn },
  { to: '/staff/poster', label: 'QR poster', Icon: QrCode },
  { to: '/staff/settings', label: 'Settings', Icon: Settings, adminOnly: true },
];

/** The pages for the desk and the admin. A doctor has one page and needs no menu. */
export function StaffNav({ isAdmin }: { isAdmin: boolean }) {
  return (
    <nav aria-label="Main">
      <ul className="flex rounded-2xl border border-line bg-card p-1">
        {links
          .filter(({ adminOnly }) => isAdmin || !adminOnly)
          .map(({ to, label, Icon }) => (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                end
                className={({ isActive }) =>
                  `flex min-h-12 flex-col items-center justify-center gap-x-2.5 rounded-xl px-2 py-1 text-sm font-semibold whitespace-nowrap transition-colors sm:flex-row sm:px-5 sm:text-lg ${isActive ? 'bg-wait text-white' : 'text-mute hover:text-ink'}`
                }
              >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                <span className="sm:pt-0.5">{label}</span>
              </NavLink>
            </li>
          ))}
      </ul>
    </nav>
  );
}
