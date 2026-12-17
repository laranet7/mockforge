import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { sessionInterceptor } from './app/auth.service';
import { AppComponent } from './app/app.component';
import { ProjectsComponent } from './app/projects.component';

bootstrapApplication(AppComponent, {
  providers: [provideHttpClient(withInterceptors([sessionInterceptor])), provideRouter([
    { path: '', pathMatch: 'full', redirectTo: 'projects' },
    { path: 'projects', component: ProjectsComponent },
    { path: 'guide', pathMatch: 'full', redirectTo: 'guide/getting-started' },
    { path: 'guide/:chapter', loadComponent: () => import('./app/guide.component').then(m => m.GuideComponent) },
    { path: 'workspace/:projectId/:environmentId/:section', loadComponent: () => import('./app/workspace.component').then(m => m.WorkspaceComponent) },
    { path: '**', redirectTo: 'projects' },
  ])],
}).catch(error => console.error('MockForge UI failed to start', error));
