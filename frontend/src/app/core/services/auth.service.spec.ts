import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';
import { environment } from '@env/environment';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  const API_URL = `${environment.apiUrl}/auth`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    
    // Clear localStorage before each test
    localStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should store token on successful login', () => {
    const mockResponse = {
      message: 'Login successful',
      data: {
        token: 'fake-jwt-token',
        user: { 
          id: '1', 
          email: 'test@example.com',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      }
    };

    service.login('test@example.com', 'password').subscribe(response => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(`${API_URL}/login`);
    expect(req.request.method).toBe('POST');
    req.flush(mockResponse);

    expect(localStorage.getItem('pms_token')).toBe('fake-jwt-token');
    
    // Check BehaviorSubjects
    service.isAuthenticated$.subscribe(isAuth => {
      expect(isAuth).toBeTrue();
    });
  });

  it('should clear localStorage on logout', () => {
    localStorage.setItem('pms_token', 'fake-jwt-token');

    service.logout();

    expect(localStorage.getItem('pms_token')).toBeNull();
    service.isAuthenticated$.subscribe(isAuth => {
      expect(isAuth).toBeFalse();
    });
  });
});
