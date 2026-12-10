export type Priority = 'basic' | 'required' | 'recommended' | 'optional';
export type ItemType = 'module' | 'project' | 'docs';

export interface Subtask {
  /** "<topicId>.<paso>", p. ej. "23.4" */
  id: string;
  step: number;
  block: string;
  title: string;
  links: string[];
}

export interface Topic {
  /** Id del Excel: clave estable del progreso */
  id: number;
  title: string;
  description: string;
  priority: Priority;
  type: ItemType;
  links: string[];
  /** Nombre de la hoja de la que salen las subtareas (p. ej. "Laboratorio Postman") */
  subtasksSource?: string;
  subtasks?: Subtask[];
}

export interface Phase {
  id: string;
  title: string;
  topics: Topic[];
}

export interface Roadmap {
  source: string;
  phases: Phase[];
}
