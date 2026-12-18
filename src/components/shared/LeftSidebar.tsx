import { isNavActive, sidebarLinks } from '@/constants';
import Avatar from "@/components/shared/Avatar";
import { useUserContext } from '@/lib/AuthContext';
import { useSignOutAccount } from '@/lib/react-query/queriesAndMutations';
import { INavLink } from '@/types';
import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import defaultAvatar from "/assets/icons/profile-placeholder.svg"; 
import { Button } from '../ui/button';
import  AuthModal from './AuthModal';
import { Bug, LogOut } from 'lucide-react';
import SupportModal from './SupportModal';

import Logo from "@/components/shared/Logo";
const LeftSidebar = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { mutate: signOut, isSuccess } = useSignOutAccount();
  const { user, isAuthenticated } = useUserContext();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);

  useEffect(() => {
    if(isSuccess) {
      navigate(0);
    }}, [isSuccess])
  
  return (
    <>
    <nav className="leftsidebar">
      <div className="flex flex-col gap-8">
        <Link to="/home" className="flex gap-3 items-center">
          <Logo width={200} height={36} />
        </Link>

          {isAuthenticated ? (
            <Link to={`/profile/${user.accountId}`} className="flex gap-3 items-center">
              <Avatar src={user.imageUrl} alt="profile" className="h-14 w-14 rounded-full object-cover" />
              <div className="flex flex-col text-white">
                <p className="body-bold">{user.name}</p>
                <p className="small-regular text-light-3">@{user.username}</p>
              </div>
            </Link>
          ) : (
            /* GUEST: Show Sign In Button */
            <Link to="/sign-in" className="flex items-center gap-3 p-4 bg-emerald-600/10 border border-emerald-500/20 rounded-xl hover:bg-emerald-600/20 transition">
              <img src={defaultAvatar} className="h-10 w-10 opacity-50" alt="default" />
              <p className="text-accent-500 font-semibold">Sign in to Join</p>
            </Link>
          )}
        <ul className="flex flex-col gap-1">
          {sidebarLinks.map((link: INavLink) => {
            const isActive = isNavActive(pathname, link.route);
            const Icon = link.icon;
            const itemClass = `leftsidebar-link ${isActive ? 'leftsidebar-link_active' : ''}`;
            const content = (
              <>
                <Icon size={22} strokeWidth={isActive ? 2.25 : 1.75} aria-hidden />
                {link.label}
              </>
            );
            return (
              <li key={link.label}>
                {link.authRequired && !isAuthenticated ? (
                  <button type="button" className={`${itemClass} w-full`} onClick={() => setShowAuthModal(true)}>
                    {content}
                  </button>
                ) : (
                  <NavLink to={link.route} className={itemClass} aria-current={isActive ? 'page' : undefined}>
                    {content}
                  </NavLink>
                )}
              </li>
            )
          })}
        </ul>
      </div>
        {isAuthenticated && (
          <div className="mt-auto flex items-center justify-between w-full pt-6 border-t border-gray-800">
            {/* Logout Button */}
            <Button 
              variant="ghost" 
              className="shad-button_ghost gap-4 px-2" 
              onClick={() => signOut()}
            >
              <LogOut size={20} className="text-gray-400" aria-hidden />
              <p className="small-medium lg:base-medium">Logout</p>
            </Button>

            {/* Small Bug Button beside it */}
            <Button 
              variant="ghost" 
              className="hover:bg-emerald-500/10 p-2 rounded-lg transition group" 
              onClick={() => setIsSupportOpen(true)}
              title="Report a bug"
            >
              <Bug size={20} className="text-accent-500/50 group-hover:text-accent-500" />
            </Button>
          </div>
        )}
        
    </nav>
    <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
            <SupportModal 
        isOpen={isSupportOpen} 
        onClose={() => setIsSupportOpen(false)} 
      />
    </>
  )
}

export default LeftSidebar