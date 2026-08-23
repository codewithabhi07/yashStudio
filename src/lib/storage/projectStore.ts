import { CADProject } from '@/types/cad';
import { sampleProjects } from './sampleProjects';

const STORAGE_KEY_PREFIX = 'cad_studio_prj_';
const RECENT_PROJECTS_KEY = 'cad_studio_recent_ids';
const ACTIVE_PROJECT_KEY = 'cad_studio_active_id';

export function getAllProjects(): CADProject[] {
  if (typeof window === 'undefined') return sampleProjects;

  try {
    const idsJson = localStorage.getItem(RECENT_PROJECTS_KEY);
    const ids: string[] = idsJson ? JSON.parse(idsJson) : [];

    const loaded: CADProject[] = [];
    for (const id of ids) {
      const data = localStorage.getItem(STORAGE_KEY_PREFIX + id);
      if (data) {
        try {
          loaded.push(JSON.parse(data));
        } catch {
          // Ignore parse errors
        }
      }
    }

    if (loaded.length === 0) {
      // Seed initial sample projects
      for (const p of sampleProjects) {
        saveProject(p);
      }
      return sampleProjects;
    }

    return loaded;
  } catch {
    return sampleProjects;
  }
}

export function getProjectById(id: string): CADProject | null {
  if (typeof window === 'undefined') {
    return sampleProjects.find((p) => p.id === id) || null;
  }

  try {
    const data = localStorage.getItem(STORAGE_KEY_PREFIX + id);
    if (data) return JSON.parse(data);
  } catch {
    // Fallback
  }

  return sampleProjects.find((p) => p.id === id) || null;
}

export function saveProject(project: CADProject): void {
  if (typeof window === 'undefined') return;

  try {
    const updated = {
      ...project,
      updatedAt: Date.now(),
    };

    localStorage.setItem(STORAGE_KEY_PREFIX + project.id, JSON.stringify(updated));

    // Update recent ids list
    const idsJson = localStorage.getItem(RECENT_PROJECTS_KEY);
    let ids: string[] = idsJson ? JSON.parse(idsJson) : [];
    ids = ids.filter((id) => id !== project.id);
    ids.unshift(project.id);
    localStorage.setItem(RECENT_PROJECTS_KEY, JSON.stringify(ids));
  } catch (err) {
    console.error('Failed to save CAD project to local storage', err);
  }
}

export function deleteProject(id: string): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem(STORAGE_KEY_PREFIX + id);
    const idsJson = localStorage.getItem(RECENT_PROJECTS_KEY);
    if (idsJson) {
      const ids: string[] = JSON.parse(idsJson);
      const filtered = ids.filter((item) => item !== id);
      localStorage.setItem(RECENT_PROJECTS_KEY, JSON.stringify(filtered));
    }
  } catch (err) {
    console.error('Failed to delete CAD project', err);
  }
}

export function getActiveProjectId(): string {
  if (typeof window === 'undefined') return sampleProjects[0].id;
  return localStorage.getItem(ACTIVE_PROJECT_KEY) || sampleProjects[0].id;
}

export function setActiveProjectId(id: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ACTIVE_PROJECT_KEY, id);
}
