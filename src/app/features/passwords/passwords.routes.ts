import { Routes } from '@angular/router';
import { UnlockComponent } from './components/unlock/unlock.component';
import { VaultListComponent } from './components/vault-list/vault-list.component';
import { EntryEditorComponent } from './components/entry-editor/entry-editor.component';

export const PASSWORDS_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'unlock',
    pathMatch: 'full'
  },
  {
    path: 'unlock',
    component: UnlockComponent
  },
  {
    path: 'vault',
    component: VaultListComponent
  },
  {
    path: 'vault/new',
    component: EntryEditorComponent
  },
  {
    path: 'vault/edit/:id',
    component: EntryEditorComponent
  }
];
