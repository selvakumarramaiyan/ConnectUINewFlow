
import { SidebarMenuItem } from '../models/sidebar-menu.model';

export interface SoftSkillsSidebarRecord {
    vId: number;
    training: string;
    processTraining: number | null;
    moduleId: number | null;
    videoId: string | null;
    vFlag: number | null;
    orderId: number | null;
    parentId: number | null;
    active: number | null;
    navigationPath: string | null;
    children: SoftSkillsSidebarRecord[];
}

function mapMenu(
    record: SoftSkillsSidebarRecord
): SidebarMenuItem {

    // Map active children recursively
    const children = (record.children ?? [])
        .filter(child =>
            child.active === 1 &&
            !!child.training?.trim()
        )
        .map(mapMenu);

    const isVideo = record.vFlag === 1;

    const isModule =
        record.processTraining !== null &&
        record.vFlag === null;

    return {
        id: `soft-skills-dynamic-${record.vId}`,
        label: record.training.trim(),

        icon: children.length > 0
            ? 'pi pi-folder'
            : isVideo
                ? 'pi pi-video'
                : isModule
                    ? 'pi pi-folder'
                    : 'pi pi-file',

        // Nodes with children expand.
        // Nodes without children navigate by database VId.
        ...(children.length > 0
            ? {
                children
            }
            : {
                route: `/app/learn-hub/soft-skills/content/${record.vId}`
            })
    };
}

export function buildSoftSkillsResourceMenu(
    records: SoftSkillsSidebarRecord[]
): SidebarMenuItem[] {

    return records
        .filter(record =>
            record.active === 1 &&
            record.processTraining === null &&
            record.parentId === null &&
            !!record.training?.trim()
        )
        .map(mapMenu);
}
