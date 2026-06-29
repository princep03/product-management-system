import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RegisterComponent } from './register.component';
import { AuthService } from '@core/services/auth.service';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { FormsModule } from '@angular/forms';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    const authSpy = jasmine.createSpyObj('AuthService', ['register']);
    await TestBed.configureTestingModule({
      imports: [RegisterComponent, FormsModule, RouterTestingModule],
      providers: [
        { provide: AuthService, useValue: authSpy },
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    authServiceSpy = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    const router = TestBed.inject(Router);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);
    router.navigate = routerSpy.navigate;

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not call register if fields are empty', () => {
    component.email = '';
    component.password = '';
    component.confirmPassword = '';
    component.onSubmit();

    expect(authServiceSpy.register).not.toHaveBeenCalled();
    expect(component.error).toBe('Please fill in all fields');
  });

  it('should validate password length', () => {
    component.email = 'test@example.com';
    component.password = 'short';
    component.confirmPassword = 'short';
    component.onSubmit();

    expect(authServiceSpy.register).not.toHaveBeenCalled();
    expect(component.error).toBe('Password must be at least 8 characters');
  });

  it('should validate password match', () => {
    component.email = 'test@example.com';
    component.password = 'password123';
    component.confirmPassword = 'password124';
    component.onSubmit();

    expect(authServiceSpy.register).not.toHaveBeenCalled();
    expect(component.error).toBe('Passwords do not match');
  });

  it('should call authService.register and navigate on success', () => {
    authServiceSpy.register.and.returnValue(of({} as any));

    component.email = 'test@example.com';
    component.password = 'password123';
    component.confirmPassword = 'password123';
    component.onSubmit();

    expect(component.loading).toBeTrue();
    expect(authServiceSpy.register).toHaveBeenCalledWith('test@example.com', 'password123');
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/dashboard']);
  });

  it('should handle registration error correctly', () => {
    const errorResponse = { error: { message: 'Email already exists' } };
    authServiceSpy.register.and.returnValue(throwError(() => errorResponse));

    component.email = 'test@example.com';
    component.password = 'password123';
    component.confirmPassword = 'password123';
    component.onSubmit();

    expect(authServiceSpy.register).toHaveBeenCalled();
    expect(component.loading).toBeFalse();
    expect(component.error).toBe('Email already exists');
  });
});
