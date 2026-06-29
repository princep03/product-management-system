import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DashboardComponent } from './dashboard.component';
import { CategoryService } from '@core/services/category.service';
import { ProductService } from '@core/services/product.service';
import { UserService } from '@core/services/user.service';
import { of } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let categoryServiceSpy: jasmine.SpyObj<CategoryService>;
  let productServiceSpy: jasmine.SpyObj<ProductService>;
  let userServiceSpy: jasmine.SpyObj<UserService>;

  beforeEach(async () => {
    const catSpy = jasmine.createSpyObj('CategoryService', ['getAll']);
    const prodSpy = jasmine.createSpyObj('ProductService', ['getAll', 'downloadCsvReport', 'downloadXlsxReport']);
    const userSpy = jasmine.createSpyObj('UserService', ['getAll']);

    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        { provide: CategoryService, useValue: catSpy },
        { provide: ProductService, useValue: prodSpy },
        { provide: UserService, useValue: userSpy },
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    categoryServiceSpy = TestBed.inject(CategoryService) as jasmine.SpyObj<CategoryService>;
    productServiceSpy = TestBed.inject(ProductService) as jasmine.SpyObj<ProductService>;
    userServiceSpy = TestBed.inject(UserService) as jasmine.SpyObj<UserService>;

    // Setup default mock returns
    userServiceSpy.getAll.and.returnValue(of({ data: [{ id: 1 }, { id: 2 }] } as any));
    categoryServiceSpy.getAll.and.returnValue(of({ data: [{ id: 1 }] } as any));
    productServiceSpy.getAll.and.returnValue(of({ total: 15, data: [] } as any));

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load stats on init', () => {
    expect(userServiceSpy.getAll).toHaveBeenCalled();
    expect(categoryServiceSpy.getAll).toHaveBeenCalled();
    expect(productServiceSpy.getAll).toHaveBeenCalledWith({ page: 1, limit: 1 });

    expect(component.userCount).toBe(2);
    expect(component.categoryCount).toBe(1);
    expect(component.productCount).toBe(15);
  });

  it('should call downloadCsvReport when downloadCsv is called', () => {
    component.downloadCsv();
    expect(productServiceSpy.downloadCsvReport).toHaveBeenCalled();
  });

  it('should call downloadXlsxReport when downloadXlsx is called', () => {
    component.downloadXlsx();
    expect(productServiceSpy.downloadXlsxReport).toHaveBeenCalled();
  });
});
