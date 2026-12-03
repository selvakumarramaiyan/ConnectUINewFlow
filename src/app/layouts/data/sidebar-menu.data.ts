
import { UserRole } from '../../core/enums/user-role.enum';
import {
    SidebarMenuItem,
    SidebarProject
} from '../models/sidebar-menu.model';

// ==========================================
// MENU DEFINITION
// ==========================================

interface MenuDefinition {
    label: string;
    icon?: string;
    children?: MenuDefinition[];

    // Restrict this menu to particular roles.
    // Undefined means no additional restriction.
    allowedRoles?: readonly UserRole[];
}

// ==========================================
// PERMISSION CONSTANTS
// ==========================================

const SUPER_ADMIN_ONLY: readonly UserRole[] = [
    UserRole.SuperAdmin
];

// ==========================================
// MENU HELPERS
// ==========================================

// Leaf menu
function page(
    label: string,
    icon = 'pi pi-circle',
    allowedRoles?: readonly UserRole[]
): MenuDefinition {
    return {
        label,
        icon,
        allowedRoles
    };
}

// Parent menu
function group(
    label: string,
    children: MenuDefinition[],
    icon = 'pi pi-folder',
    allowedRoles?: readonly UserRole[]
): MenuDefinition {
    return {
        label,
        icon,
        children,
        allowedRoles
    };
}

function slug(value: string): string {
    return value
        .toLowerCase()
        .replace(/&/g, ' and ')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
}

// ==========================================
// RECURSIVE ROLE FILTER
// ==========================================


function filterMenusByRole(
    items: MenuDefinition[],
    role: UserRole
): MenuDefinition[] {

    return items.flatMap(item => {

        // Check role-based permission.
        if (
            item.allowedRoles?.length &&
            !item.allowedRoles.includes(role)
        ) {
            return [];
        }

        // Leaf menu.
        if (!item.children) {
            return [item];
        }

        // Recursively filter child menus.
        const children = filterMenusByRole(
            item.children,
            role
        );

        // Preserve the Soft Skills parent,
        // because dynamic training menus are
        // inserted later from the API.
        const isDynamicSoftSkillsGroup =
            item.label === 'Soft Skills';

        // Remove other empty parent groups.
        if (
            children.length === 0 &&
            !isDynamicSoftSkillsGroup
        ) {
            return [];
        }

        return [{
            ...item,
            children
        }];
    });
}


// ==========================================
// BUILD SIDEBAR MENU ITEMS
// ==========================================


function buildItems(
    items: MenuDefinition[],
    path: string[]
): SidebarMenuItem[] {

    return items.map(item => {

        const currentPath = [
            ...path,
            slug(item.label)
        ];

        // A group must remain a group even when
        // its static children are empty.
        const hasChildren =
            Array.isArray(item.children);

        return {
            id: currentPath.join('-'),
            label: item.label,
            icon: item.icon,

            ...(hasChildren
                ? {
                    children: buildItems(
                        item.children ?? [],
                        currentPath
                    )
                }
                : {
                    route:
                        '/app/' + currentPath.join('/')
                })
        };
    });
}


// ==========================================
// CREATE SIDEBAR PROJECT
// ==========================================

function project(
    id: string,
    label: string,
    icon: string,
    items: MenuDefinition[]
): SidebarProject {

    return {
        id,
        label,
        icon,
        items: buildItems(items, [id])
    };
}

// ==========================================
// PROJECT DEFINITIONS
// ==========================================

interface ProjectDefinition {
    id: string;
    label: string;
    icon: string;
    items: MenuDefinition[];
}

const PROJECT_DEFINITIONS: ProjectDefinition[] = [

    // ======================================
    // 1. CONNECT
    // ======================================

    {
        id: 'connect',
        label: 'Connect',
        icon: 'pi pi-desktop',

        items: [

            page('Dashboard', 'pi pi-home'),

            page('Production', 'pi pi-chart-bar'),

            page('View SOP', 'pi pi-book'),

            page('CAPA Tracker', 'pi pi-check-square'),

            group('Analytics', [
                page('By Client'),
                page('By Processor'),
                page('Employee Monitor')
            ], 'pi pi-chart-bar'),

            page('Reports', 'pi pi-file'),

            // SUPER ADMIN ONLY
            group('Setting', [

                page('User Management'),

                page('Client Management'),

                group('SPLI', [
                    page('BDM'),
                    page('Agency')
                ], 'pi pi-sitemap')

            ], 'pi pi-cog', SUPER_ADMIN_ONLY),

            group('User profile', [
                page('My profile'),
                page('change password'),
                page('login history')
            ], 'pi pi-user')
        ]
    },

    // ======================================
    // 2. CONNECT PORTAL
    // ======================================

    {
        id: 'connect-portal',
        label: 'Connect Portal',
        icon: 'pi pi-sitemap',

        items: [

            page('Dashboard', 'pi pi-home'),

            page('Home', 'pi pi-home'),

            group('Analytics', [
                page('By Client'),
                page('By Processor'),
                page('Employee Monitor')
            ], 'pi pi-chart-bar'),

            page('Processes', 'pi pi-sitemap'),

            page(
                'Transitions',
                'pi pi-arrow-right-arrow-left'
            ),

            page('Tickets', 'pi pi-ticket'),

            page('File Manager', 'pi pi-folder'),

            page('Billing', 'pi pi-wallet'),

            page('Teams', 'pi pi-users'),

            page(
                'Performer Score By Practice',
                'pi pi-chart-line'
            )
        ]
    },

    // ======================================
    // 3. LEARN HUB
    // ======================================

    {
        id: 'learn-hub',
        label: 'Learn Hub',
        icon: 'pi pi-book',

        items: [

            // ==================================
            // SOFT SKILLS
            // ==================================

            group('Soft Skills', [

                // Dynamic Process / Module /
                // SubProcess items are loaded
                // from GET /api/SoftSkills/sidebar.

                // SUPER ADMIN ONLY
                group('Soft Skills Training Setting', [

                    page('Add and Update Process'),

                    page('Add and Update Module'),

                    page('Add and Update SubProcess')

                    // page('Add and Update Questions'),
                    // page('View Question and Answer')

                ], 'pi pi-cog', SUPER_ADMIN_ONLY)

            ], 'pi pi-users'),

            // ==================================
            // TECHNICAL SKILLS
            // ==================================

            group('Technical Skills', [

                group('Home', [
                    page('Dashboard'),
                    page('Pre-Domain')
                ], 'pi pi-home'),

                group('Resource Center (Main Menu)', [

                    group('Tax administration (Sub Menu)', [

                        group('Basics (Modules)', [
                            page('Tax Pre Domain (Course)')
                        ])

                    ])

                ], 'pi pi-book'),

                // SUPER ADMIN ONLY
                group('Menu Setting', [

                    page('Add and Update Main Menu'),

                    page('Add and Update Sub Menu'),

                    page('Add and Update Modules'),

                    page('Add and Update Course Menu')

                ], 'pi pi-cog', SUPER_ADMIN_ONLY),

                group('Add & View QA', [
                    page('Add Question and Answer'),
                    page('View & Update QA')
                ]),

                group('Assign Module / Course', [
                    page('Module Allocation'),
                    page('Re-assign Course'),
                    page('Assign Next Module')
                ]),

                group('Report', [
                    page('User Performance Scorecard'),
                    page('Time Monitor'),
                    page('PreDomain Scorecard'),
                    page('Users Reports')
                ], 'pi pi-chart-bar'),

                group('Notification', [
                    page('Update Notification')
                ], 'pi pi-bell'),

                group('Add Updates', [
                    page('Process Updates')
                ])

            ], 'pi pi-desktop'),

            // ==================================
            // SECURITY PROTOCOLS
            // ==================================

            group('Security Protocols', [

                group('Home', [
                    page('Dashboard'),
                    page('Archives')
                ], 'pi pi-home'),

                group('Resource Center (Main Menu)', [

                    group('Information Technology (Departments)', [
                        page('Cybersecurity (Courses)')
                    ])

                ], 'pi pi-book'),

                // SUPER ADMIN ONLY
                group('Menu Setting', [

                    page('Add and Update Main Menu'),

                    page('Add and Update Departments'),

                    page('Add and Update Courses')

                ], 'pi pi-cog', SUPER_ADMIN_ONLY),

                group('Add & View QA', [
                    page('Add Question and Answer')
                ]),

                group('Report', [
                    page('Phishing Awareness Results'),
                    page('POSH Awareness Results')
                ], 'pi pi-chart-bar'),

                group('Unlock', [
                    page('Unlock Access')
                ], 'pi pi-lock-open'),

                group('Notification', [
                    page('Update Notification')
                ], 'pi pi-bell')

            ], 'pi pi-shield'),

            // ==================================
            // SKILL CHECK
            // ==================================

            group('Skill Check', [

                group('Home', [
                    page('Dashboard')
                ], 'pi pi-home'),

                group('Resource Center (Main Menu)', [
                    page('Skill Check Assessment (Sub Menu)')
                ], 'pi pi-book'),

                page('QA Upload'),

                page('Reports'),

                page('Approve 3rd Attempt')

            ], 'pi pi-check-circle')
        ]
    }
];

// ==========================================
// PROJECT ACCESS BY ROLE
// ==========================================

function getAllowedProjectIds(
    role: UserRole
): readonly string[] {

    switch (role) {

        case UserRole.SuperAdmin:
            return [
                'connect',
                'connect-portal',
                'learn-hub'
            ];

        case UserRole.Client:
            return [
                'connect-portal'
            ];

        case UserRole.User:
        case UserRole.Manager:
            return [
                'connect',
                'learn-hub'
            ];

        // Other roles:
        // Permissions not yet defined.
        default:
            return [];
    }
}

// ==========================================
// PUBLIC SIDEBAR FUNCTION
// ==========================================

export function getSidebarProjectsByRole(
    role: UserRole | null
): SidebarProject[] {

    if (role === null) {
        return [];
    }

    const allowedProjectIds =
        getAllowedProjectIds(role);

    return PROJECT_DEFINITIONS
        .filter(definition =>
            allowedProjectIds.includes(definition.id)
        )
        .map(definition => {

            let items = filterMenusByRole(
                definition.items,
                role
            );

            // Preserve previous User role restriction:
            // Connect Analytics is hidden for User.
            if (
                role === UserRole.User &&
                definition.id === 'connect'
            ) {
                items = items.filter(
                    item => item.label !== 'Analytics'
                );
            }

            return project(
                definition.id,
                definition.label,
                definition.icon,
                items
            );
        })
        .filter(item => item.items.length > 0);
}

// ==========================================
// COMPLETE SIDEBAR FOR SUPER ADMIN
// ==========================================

export const SIDEBAR_PROJECTS: SidebarProject[] =
    getSidebarProjectsByRole(UserRole.SuperAdmin);
