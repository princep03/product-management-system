import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule, DatePipe } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { UserService } from '@core/services/user.service';
import { User } from '@core/models';
import { ConfirmDialog } from '@shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [FormsModule, DatePipe, ConfirmDialog, CommonModule, LucideAngularModule],
  templateUrl: './user-list.component.html',
  styleUrl: './user-list.component.css',
})
export class UserListComponent implements OnInit {
  users: User[] = [];
  showModal = false;
  editingUser: User | null = null;
  editEmail = '';
  saving = false;
  modalError = '';

  // Delete Confirm Modal
  showDeleteConfirm = false;
  userToDelete: User | null = null;

  constructor(private userService: UserService) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.userService.getAll().subscribe({
      next: (res) => (this.users = res.data),
    });
  }

  editUser(user: User): void {
    this.showModal = true;
    this.editingUser = user;
    this.editEmail = user.email;
    this.modalError = '';
  }

  closeModal(): void {
    this.showModal = false;
    this.editingUser = null;
    this.modalError = '';
  }

  saveUser(): void {
    if (!this.editingUser || !this.editEmail.trim()) {
      this.modalError = 'Email is required';
      return;
    }

    this.saving = true;
    this.modalError = '';

    this.userService.update(this.editingUser.id, { email: this.editEmail.trim() }).subscribe({
      next: () => {
        this.saving = false;
        this.closeModal();
        this.loadUsers();
      },
      error: (err) => {
        this.saving = false;
        this.modalError = err.error?.message || 'Update failed';
      },
    });
  }

  confirmDeleteUser(user: User): void {
    this.userToDelete = user;
    this.showDeleteConfirm = true;
  }

  cancelDelete(): void {
    this.showDeleteConfirm = false;
    this.userToDelete = null;
  }

  deleteUser(): void {
    if (this.userToDelete) {
      this.userService.delete(this.userToDelete.id).subscribe({
        next: () => {
          this.loadUsers();
          this.cancelDelete();
        },
      });
    }
  }
}
