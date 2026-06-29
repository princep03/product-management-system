import { Component, OnInit } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { CategoryService } from '@core/services/category.service';
import { ProductService } from '@core/services/product.service';
import { UserService } from '@core/services/user.service';
import { User, Category, Product, ApiResponse, PaginatedResponse } from '@core/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  userCount = 0;
  categoryCount = 0;
  productCount = 0;
  constructor(
    private categoryService: CategoryService,
    private productService: ProductService,
    private userService: UserService
  ) {}

  ngOnInit(): void {
    this.loadStats();
  }

  loadStats(): void {
    this.userService.getAll().subscribe({
      next: (res: ApiResponse<User[]>) => (this.userCount = res.data.length),
    });
    this.categoryService.getAll().subscribe({
      next: (res: ApiResponse<Category[]>) => (this.categoryCount = res.data.length),
    });
    this.productService.getAll({ page: 1, limit: 1 }).subscribe({
      next: (res: PaginatedResponse<Product>) => {
        this.productCount = res.total;
      },
    });
  }

  downloadCsv(): void {
    this.productService.downloadCsvReport();
  }

  downloadXlsx(): void {
    this.productService.downloadXlsxReport();
  }
}
