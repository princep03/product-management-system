import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UserListComponent } from './user-list.component';
import { UserService } from '@core/services/user.service';
import { of, throwError } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { FormsModule } from '@angular/forms';

describe('UserListComponent', () => {
  let component: UserListComponent;
  let fixture: ComponentFixture<UserListComponent>;
  let userServiceSpy: jasmine.SpyObj<UserService>;

  beforeEach(async () => {
    const userSpy = jasmine.createSpyObj('UserService', ['getAll', 'update', 'delete']);

    await TestBed.configureTestingModule({
      imports: [UserListComponent, FormsModule],
      providers: [
        { provide: UserService, useValue: userSpy },
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    userServiceSpy = TestBed.inject(UserService) as jasmine.SpyObj<UserService>;

    // Default mock response
    userServiceSpy.getAll.and.returnValue(of({ data: [{ id: '1', email: 'test@example.com', role: 'user' }] } as any));

    fixture = TestBed.createComponent(UserListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load users', () => {
    expect(component).toBeTruthy();
    expect(userServiceSpy.getAll).toHaveBeenCalled();
    expect(component.users.length).toBe(1);
    expect(component.users[0].email).toBe('test@example.com');
  });

  it('should open edit modal', () => {
    const user = { id: '1', email: 'test@example.com', role: 'user' } as any;
    component.editUser(user);

    expect(component.showModal).toBeTrue();
    expect(component.editingUser).toBe(user);
    expect(component.editEmail).toBe('test@example.com');
  });

  it('should close edit modal', () => {
    component.showModal = true;
    component.closeModal();

    expect(component.showModal).toBeFalse();
    expect(component.editingUser).toBeNull();
  });

  it('should save user updates', () => {
    const user = { id: '1', email: 'old@example.com', role: 'user' } as any;
    component.editingUser = user;
    component.editEmail = 'new@example.com';

    userServiceSpy.update.and.returnValue(of({} as any));

    component.saveUser();

    expect(userServiceSpy.update).toHaveBeenCalledWith('1', { email: 'new@example.com' });
    expect(component.saving).toBeFalse();
    expect(component.showModal).toBeFalse();
    expect(userServiceSpy.getAll).toHaveBeenCalledTimes(2); // init + reload
  });

  it('should not save user if email is empty', () => {
    const user = { id: '1', email: 'old@example.com', role: 'user' } as any;
    component.editingUser = user;
    component.editEmail = '   ';

    component.saveUser();

    expect(userServiceSpy.update).not.toHaveBeenCalled();
    expect(component.modalError).toBe('Email is required');
  });

  it('should handle update error', () => {
    const user = { id: '1', email: 'old@example.com', role: 'user' } as any;
    component.editingUser = user;
    component.editEmail = 'new@example.com';

    const errorResponse = { error: { message: 'Update failed' } };
    userServiceSpy.update.and.returnValue(throwError(() => errorResponse));

    component.saveUser();

    expect(component.saving).toBeFalse();
    expect(component.modalError).toBe('Update failed');
  });

  it('should delete user when confirmed', () => {
    userServiceSpy.delete.and.returnValue(of({} as any));

    component.confirmDeleteUser({ id: '1', email: 'test' } as any);
    component.deleteUser();

    expect(userServiceSpy.delete).toHaveBeenCalledWith('1');
    expect(userServiceSpy.getAll).toHaveBeenCalledTimes(2); // init + reload
    expect(component.showDeleteConfirm).toBe(false);
  });

  it('should not delete user when cancelled', () => {
    component.confirmDeleteUser({ id: '1', email: 'test' } as any);
    component.cancelDelete();
    
    expect(userServiceSpy.delete).not.toHaveBeenCalled();
    expect(component.showDeleteConfirm).toBe(false);
  });
});
