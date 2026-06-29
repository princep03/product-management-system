import { ApplicationConfig, provideZoneChangeDetection, importProvidersFrom } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { 
  LucideAngularModule, 
  AlertTriangle, CheckCircle, UploadCloud, BarChart2, 
  Users, Package, Edit2, Trash2, Camera, Search, 
  Tag, LogOut, LayoutDashboard, Database, FileText 
} from 'lucide-angular';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    importProvidersFrom(
      LucideAngularModule.pick({
        AlertTriangle, CheckCircle, UploadCloud, BarChart2,
        Users, Package, Edit2, Trash2, Camera, Search,
        Tag, LogOut, LayoutDashboard, Database, FileText
      })
    )
  ],
};
