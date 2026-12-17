import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app/app.component';
import { ProjectsComponent } from './app/projects.component';

bootstrapApplication(AppComponent, {
  providers: [provideHttpClient(), provideRouter([
    { path: '', pathMatch: 'full', redirectTo: 'projects' },
    { path: 'projects', component: ProjectsComponent },
    { path: 'workspace/:projectId/:environmentId/:section', loadComponent: () => import('./app/workspace.component').then(m => m.WorkspaceComponent) },
    { path: '**', redirectTo: 'projects' },
  ])],
}).catch(error => console.error('MockForge UI failed to start', error));
