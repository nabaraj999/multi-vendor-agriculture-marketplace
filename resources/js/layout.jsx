import { useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Building2, ChevronsUpDown, LayoutDashboard, ListChecks, ClipboardList, IdCard, LogOut, Megaphone, PanelLeft, Sprout, Store, Tags, UserRound, Users, X } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
    Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset,
    SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, useSidebar,
} from '@/components/ui/sidebar';
import { api } from './api';
import { useAuth } from './ui';

/** Sidebar items by role. Add an item only when its page exists. */
const menus = {
    admin: [
        { to: '/admin', label: 'Overview', icon: LayoutDashboard },
        { to: '/admin/cooperatives', label: 'Shops', icon: Building2 },
        { to: '/admin/users', label: 'Users', icon: Users },
        { to: '/admin/categories', label: 'Categories', icon: Tags },
        { to: '/admin/listings', label: 'Listings', icon: ListChecks },
        { to: '/admin/vacancies', label: 'Vacancies', icon: Megaphone },
        { to: '/admin/staff', label: 'Staff', icon: IdCard },
    ],
    cooperative: [
        { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
        { to: '/orders', label: 'Orders', icon: ClipboardList },
        { to: '/listings', label: 'Listings', icon: ListChecks },
        { to: '/farmers', label: 'Farmers', icon: UserRound },
        { to: '/manage-vacancies', label: 'Vacancies', icon: Megaphone },
        { to: '/staff', label: 'Staff', icon: IdCard },
    ],
    farmer: [
        { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
        { to: '/listings', label: 'My listings', icon: ListChecks },
    ],
};

const roleNames = { admin: 'Administrator', cooperative: 'Shop staff', farmer: 'Farmer', buyer: 'Buyer' };

export function useLogout() {
    const { setUser } = useAuth();
    const navigate = useNavigate();

    return async () => {
        await api.post('/logout');
        setUser(null);
        navigate('/');
    };
}

/** Menu items under their headings: the overview alone, everything else below it. */
function groups(role) {
    const items = menus[role];
    if (role !== 'admin') return [['My work', items]];
    return [['Home', items.slice(0, 1)], ['Marketplace', items.slice(1)]];
}

function AppSidebar() {
    const { user } = useAuth();
    const logout = useLogout();
    const { pathname } = useLocation();
    const { isMobile, setOpenMobile } = useSidebar();

    // A link click changes the page, which closes the phone drawer.
    useEffect(() => setOpenMobile(false), [pathname, setOpenMobile]);

    return (
        <Sidebar collapsible="icon">
            <SidebarHeader className="flex-row items-center justify-between border-b border-sidebar-border">
                <Link to="/" className="flex min-h-11 items-center gap-2 overflow-hidden whitespace-nowrap">
                    <span className="grid size-11 shrink-0 place-items-center rounded-md bg-marigold text-ink">
                        <Sprout size={20} aria-hidden="true" />
                    </span>
                    <span className="font-bold text-surface group-data-[collapsible=icon]:hidden">Agri Marketplace</span>
                </Link>
                {isMobile && (
                    <button type="button" onClick={() => setOpenMobile(false)} aria-label="Close menu" className="grid size-11 cursor-pointer place-items-center">
                        <X size={20} aria-hidden="true" />
                    </button>
                )}
            </SidebarHeader>

            <SidebarContent>
                <nav aria-label="Main">
                    {groups(user.role).map(([heading, items]) => (
                        <SidebarGroup key={heading}>
                            <SidebarGroupLabel className="text-sm">{heading}</SidebarGroupLabel>
                            <SidebarMenu>
                                {items.map(({ to, label, icon: Icon }) => (
                                    <SidebarMenuItem key={to}>
                                        <SidebarMenuButton asChild isActive={pathname === to} tooltip={isMobile ? undefined : label}>
                                            <NavLink to={to} end onClick={() => setOpenMobile(false)}>
                                                <Icon className="size-5!" aria-hidden="true" />
                                                <span>{label}</span>
                                            </NavLink>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                ))}
                            </SidebarMenu>
                        </SidebarGroup>
                    ))}
                </nav>
            </SidebarContent>

            <SidebarFooter className="border-t border-sidebar-border">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <SidebarMenuButton size="lg" className="cursor-pointer" aria-label={`Account menu for ${user.name}`}>
                                    <Avatar className="size-9 group-data-[collapsible=icon]:size-11">
                                        <AvatarFallback className="bg-forest-text font-bold text-forest">{user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <span className="min-w-0 flex-1 leading-tight group-data-[collapsible=icon]:hidden">
                                        <span className="block truncate font-bold">{user.name}</span>
                                        <span className="block truncate text-sm">{roleNames[user.role]}</span>
                                    </span>
                                    <ChevronsUpDown className="group-data-[collapsible=icon]:hidden" aria-hidden="true" />
                                </SidebarMenuButton>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent side="top" align="start" className="w-56">
                                <DropdownMenuItem asChild className="min-h-11">
                                    <Link to="/"><Store aria-hidden="true" /> Produce page</Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={logout} className="min-h-11">
                                    <LogOut aria-hidden="true" /> Log out
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    );
}

function TopBar() {
    const { user } = useAuth();
    const { pathname } = useLocation();
    const { toggleSidebar } = useSidebar();
    const page = menus[user.role].find((item) => item.to === pathname)?.label ?? 'Page';

    return (
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b bg-surface px-4 py-2 md:px-6">
            <Button variant="outline" size="icon" data-sidebar="trigger" aria-label="Show or hide menu" onClick={toggleSidebar}>
                <PanelLeft aria-hidden="true" />
            </Button>
            <Breadcrumb className="mr-auto min-w-0">
                <BreadcrumbList>
                    <BreadcrumbItem className="hidden sm:block">{roleNames[user.role]}</BreadcrumbItem>
                    <BreadcrumbSeparator className="hidden sm:block" />
                    <BreadcrumbItem><BreadcrumbPage className="font-bold">{page}</BreadcrumbPage></BreadcrumbItem>
                </BreadcrumbList>
            </Breadcrumb>
            <Button asChild variant="outline">
                <Link to="/"><Store aria-hidden="true" /> Produce page</Link>
            </Button>
        </header>
    );
}

/** Logged-in pages: collapsible sidebar, top bar and content up to 1200px. */
export function AppLayout({ children }) {
    return (
        <SidebarProvider defaultOpen={!document.cookie.includes('sidebar_state=false')}>
            <AppSidebar />
            <SidebarInset className="min-w-0">
                <TopBar />
                <div className="mx-auto w-full max-w-[1200px] px-4 py-6 md:px-6">{children}</div>
            </SidebarInset>
        </SidebarProvider>
    );
}
