import { Routes } from '@angular/router';
import { HAS_NOTES } from '@content/notes';

/** Rule 6: /notes and its posts exist only with a published note (FR-47). */
const notes: Routes = HAS_NOTES
  ? [
      {
        path: 'notes',
        loadComponent: () =>
          import('./pages/notes-list/notes-list.component').then((m) => m.NotesListComponent),
      },
      {
        path: 'notes/:slug',
        loadComponent: () => import('./pages/note/note.component').then((m) => m.NoteComponent),
      },
    ]
  : [];

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'work',
    loadComponent: () =>
      import('./pages/work-list/work-list.component').then((m) => m.WorkListComponent),
  },
  {
    path: 'work/:slug',
    loadComponent: () =>
      import('./pages/project/project.component').then((m) => m.ProjectComponent),
  },
  ...notes,
  {
    path: 'privacy',
    loadComponent: () =>
      import('./pages/privacy/privacy.component').then((m) => m.PrivacyComponent),
  },
  {
    path: '404',
    loadComponent: () =>
      import('./pages/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
  {
    path: '**',
    loadComponent: () =>
      import('./pages/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
