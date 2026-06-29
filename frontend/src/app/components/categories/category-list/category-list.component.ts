import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule, DatePipe } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { CategoryService } from '@core/services/category.service';
import { Category } from '@core/models';
import { ConfirmDialog } from '@shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [FormsModule, DatePipe, ConfirmDialog, CommonModule, LucideAngularModule],
  templateUrl: './category-list.component.html',
  styleUrl: './category-list.component.css',
})
export class CategoryListComponent implements OnInit {
  categories: Category[] = [];
  showModal = false;
  categoryName = '';
  editingCategory: Category | null = null;
  saving = false;
  modalError = '';

  // Delete Confirm Modal
  showDeleteConfirm = false;
  categoryToDelete: Category | null = null;

  constructor(private categoryService: CategoryService) {}

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.categoryService.getAll().subscribe({
      next: (res) => (this.categories = res.data),
    });
  }

  openModal(): void {
    this.showModal = true;
    this.categoryName = '';
    this.editingCategory = null;
    this.modalError = '';
  }

  editCategory(cat: Category): void {
    this.showModal = true;
    this.categoryName = cat.name;
    this.editingCategory = cat;
    this.modalError = '';
  }

  closeModal(): void {
    this.showModal = false;
    this.categoryName = '';
    this.editingCategory = null;
    this.modalError = '';
  }

  saveCategory(): void {
    if (!this.categoryName.trim()) {
      this.modalError = 'Category name is required';
      return;
    }

    this.saving = true;
    this.modalError = '';

    const request = this.editingCategory
      ? this.categoryService.update(this.editingCategory.id, this.categoryName.trim())
      : this.categoryService.create(this.categoryName.trim());

    request.subscribe({
      next: () => {
        this.saving = false;
        this.closeModal();
        this.loadCategories();
      },
      error: (err) => {
        this.saving = false;
        this.modalError = err.error?.message || 'Operation failed';
      },
    });
  }

  confirmDeleteCategory(cat: Category): void {
    this.categoryToDelete = cat;
    this.showDeleteConfirm = true;
  }

  cancelDelete(): void {
    this.showDeleteConfirm = false;
    this.categoryToDelete = null;
  }

  deleteCategory(): void {
    if (this.categoryToDelete) {
      this.categoryService.delete(this.categoryToDelete.id).subscribe({
        next: () => {
          this.loadCategories();
          this.cancelDelete();
        },
      });
    }
  }
}
