import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./features/passwords/passwords.routes').then(m => m.PASSWORDS_ROUTES)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
