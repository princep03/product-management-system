import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { ProductService } from '@core/services/product.service';
import { CategoryService } from '@core/services/category.service';
import { Product, Category } from '@core/models';
import { environment } from '@env/environment';
import { ConfirmDialog } from '@shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [FormsModule, CurrencyPipe, DatePipe, ConfirmDialog, CommonModule, LucideAngularModule],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.css',
})
export class ProductListComponent implements OnInit {
  products: Product[] = [];
  categories: Category[] = [];
  Math = Math;

  // Pagination
  currentPage = 1;
  pageSize = 10;
  totalItems = 0;
  totalPages = 0;
  pageNumbers: number[] = [];

  // Search & Sort
  searchTerm = '';
  categoryFilter = '';
  sortOrder = 'desc';
  searchTimeout: any;

  // Modal
  showModal = false;
  editingProduct: Product | null = null;
  formName = '';
  formPrice: number = 0;
  formCategoryId = '';
  formImage: File | null = null;
  saving = false;
  modalError = '';

  // Delete Confirm Modal
  showDeleteConfirm = false;
  productToDelete: Product | null = null;

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService
  ) { }

  ngOnInit(): void {
    this.loadProducts();
    this.loadCategories();
  }

  loadProducts(): void {
    this.productService
      .getAll({
        page: this.currentPage,
        limit: this.pageSize,
        sortBy: 'price',
        sortOrder: this.sortOrder,
        search: this.searchTerm,
        category: this.categoryFilter,
      })
      .subscribe({
        next: (res) => {
          this.products = res.data;
          this.totalItems = res.total;
          this.totalPages = res.totalPages;
          this.updatePageNumbers();
        },
      });
  }

  loadCategories(): void {
    this.categoryService.getAll().subscribe({
      next: (res) => (this.categories = res.data),
    });
  }

  onSearch(): void {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => {
      this.currentPage = 1;
      this.loadProducts();
    }, 300);
  }

  toggleSort(): void {
    this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
    this.loadProducts();
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadProducts();
    }
  }

  updatePageNumbers(): void {
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(1, this.currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(this.totalPages, start + maxVisible - 1);
    start = Math.max(1, end - maxVisible + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    this.pageNumbers = pages;
  }

  getImageUrl(image: string): string {
    if (image.startsWith('http://') || image.startsWith('https://')) {
      return image;
    }
    return `${environment.apiUrl.replace('/api', '')}/api/images/${image}`;
  }

  openModal(): void {
    this.showModal = true;
    this.editingProduct = null;
    this.formName = '';
    this.formPrice = 0;
    this.formCategoryId = '';
    this.formImage = null;
    this.modalError = '';
  }

  editProduct(product: Product): void {
    this.showModal = true;
    this.editingProduct = product;
    this.formName = product.name;
    this.formPrice = product.price;
    this.formCategoryId = product.categoryId;
    this.formImage = null;
    this.modalError = '';
  }

  closeModal(): void {
    this.showModal = false;
    this.editingProduct = null;
    this.modalError = '';
  }

  onImageSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.formImage = input.files[0];
    }
  }

  saveProduct(): void {
    if (!this.formName.trim() || !this.formCategoryId) {
      this.modalError = 'Please fill in all required fields';
      return;
    }

    this.saving = true;
    this.modalError = '';

    const formData = new FormData();
    formData.append('name', this.formName.trim());
    formData.append('price', this.formPrice.toString());
    formData.append('categoryId', this.formCategoryId);
    if (this.formImage) {
      formData.append('image', this.formImage);
    }

    const request = this.editingProduct
      ? this.productService.update(this.editingProduct.id, formData)
      : this.productService.create(formData);

    request.subscribe({
      next: () => {
        this.saving = false;
        this.closeModal();
        this.loadProducts();
      },
      error: (err) => {
        this.saving = false;
        this.modalError = err.error?.message || 'Operation failed';
      },
    });
  }

  confirmDeleteProduct(product: Product): void {
    this.productToDelete = product;
    this.showDeleteConfirm = true;
  }

  cancelDelete(): void {
    this.showDeleteConfirm = false;
    this.productToDelete = null;
  }

  deleteProduct(): void {
    if (this.productToDelete) {
      this.productService.delete(this.productToDelete.id).subscribe({
        next: () => {
          this.loadProducts();
          this.cancelDelete();
        },
      });
    }
  }

  downloadCsv(): void {
    this.productService.downloadCsvReport();
  }

  downloadXlsx(): void {
    this.productService.downloadXlsxReport();
  }
}
