import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProductListComponent } from './product-list.component';
import { ProductService } from '@core/services/product.service';
import { CategoryService } from '@core/services/category.service';
import { of } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { FormsModule } from '@angular/forms';

describe('ProductListComponent', () => {
  let component: ProductListComponent;
  let fixture: ComponentFixture<ProductListComponent>;
  let productServiceSpy: jasmine.SpyObj<ProductService>;
  let categoryServiceSpy: jasmine.SpyObj<CategoryService>;

  beforeEach(async () => {
    const prodSpy = jasmine.createSpyObj('ProductService', ['getAll', 'delete', 'create', 'update']);
    const catSpy = jasmine.createSpyObj('CategoryService', ['getAll']);

    await TestBed.configureTestingModule({
      imports: [ProductListComponent, FormsModule],
      providers: [
        { provide: ProductService, useValue: prodSpy },
        { provide: CategoryService, useValue: catSpy },
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    productServiceSpy = TestBed.inject(ProductService) as jasmine.SpyObj<ProductService>;
    categoryServiceSpy = TestBed.inject(CategoryService) as jasmine.SpyObj<CategoryService>;

    // Setup mocks
    categoryServiceSpy.getAll.and.returnValue(of({ data: [{ id: '1', name: 'Food' }] } as any));
    productServiceSpy.getAll.and.returnValue(of({
      data: [{ id: '1', name: 'Apple', price: 10, category: { id: '1', name: 'Food' } }],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1
    } as any));

    fixture = TestBed.createComponent(ProductListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load products and categories on init', () => {
    expect(productServiceSpy.getAll).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      sortBy: 'price',
      sortOrder: 'desc',
      search: '',
      category: ''
    });
    expect(categoryServiceSpy.getAll).toHaveBeenCalled();

    expect(component.products.length).toBe(1);
    expect(component.categories.length).toBe(1);
    expect(component.totalItems).toBe(1);
  });

  it('should delete product when confirmed', () => {
    productServiceSpy.delete.and.returnValue(of({} as any));

    component.confirmDeleteProduct({ id: '1', name: 'Apple' } as any);
    component.deleteProduct();

    expect(productServiceSpy.delete).toHaveBeenCalledWith('1');
    // Should reload products
    expect(productServiceSpy.getAll).toHaveBeenCalledTimes(2);
    expect(component.showDeleteConfirm).toBe(false);
  });

  it('should not delete product when cancelled', () => {
    component.confirmDeleteProduct({ id: '1', name: 'Apple' } as any);
    component.cancelDelete();

    expect(productServiceSpy.delete).not.toHaveBeenCalled();
    expect(component.showDeleteConfirm).toBe(false);
  });
});
