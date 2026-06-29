import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CategoryListComponent } from './category-list.component';
import { CategoryService } from '@core/services/category.service';
import { of, throwError } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { FormsModule } from '@angular/forms';

describe('CategoryListComponent', () => {
  let component: CategoryListComponent;
  let fixture: ComponentFixture<CategoryListComponent>;
  let categoryServiceSpy: jasmine.SpyObj<CategoryService>;

  beforeEach(async () => {
    const catSpy = jasmine.createSpyObj('CategoryService', ['getAll', 'create', 'update', 'delete']);

    await TestBed.configureTestingModule({
      imports: [CategoryListComponent, FormsModule],
      providers: [
        { provide: CategoryService, useValue: catSpy },
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    categoryServiceSpy = TestBed.inject(CategoryService) as jasmine.SpyObj<CategoryService>;

    // Default mock response
    categoryServiceSpy.getAll.and.returnValue(of({ data: [{ id: '1', name: 'Food' }] } as any));

    fixture = TestBed.createComponent(CategoryListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load categories', () => {
    expect(component).toBeTruthy();
    expect(categoryServiceSpy.getAll).toHaveBeenCalled();
    expect(component.categories.length).toBe(1);
    expect(component.categories[0].name).toBe('Food');
  });

  it('should open modal for creation', () => {
    component.openModal();

    expect(component.showModal).toBeTrue();
    expect(component.editingCategory).toBeNull();
    expect(component.categoryName).toBe('');
  });

  it('should open modal for editing', () => {
    const cat = { id: '1', name: 'Food' } as any;
    component.editCategory(cat);

    expect(component.showModal).toBeTrue();
    expect(component.editingCategory).toBe(cat);
    expect(component.categoryName).toBe('Food');
  });

  it('should close modal', () => {
    component.showModal = true;
    component.closeModal();

    expect(component.showModal).toBeFalse();
    expect(component.editingCategory).toBeNull();
    expect(component.categoryName).toBe('');
  });

  it('should not save if name is empty', () => {
    component.categoryName = '   ';
    component.saveCategory();

    expect(categoryServiceSpy.create).not.toHaveBeenCalled();
    expect(categoryServiceSpy.update).not.toHaveBeenCalled();
    expect(component.modalError).toBe('Category name is required');
  });

  it('should create new category', () => {
    component.categoryName = 'New Category';
    categoryServiceSpy.create.and.returnValue(of({} as any));

    component.saveCategory();

    expect(categoryServiceSpy.create).toHaveBeenCalledWith('New Category');
    expect(component.saving).toBeFalse();
    expect(component.showModal).toBeFalse();
    expect(categoryServiceSpy.getAll).toHaveBeenCalledTimes(2); // init + reload
  });

  it('should update existing category', () => {
    component.editingCategory = { id: '1', name: 'Old' } as any;
    component.categoryName = 'Updated';
    categoryServiceSpy.update.and.returnValue(of({} as any));

    component.saveCategory();

    expect(categoryServiceSpy.update).toHaveBeenCalledWith('1', 'Updated');
    expect(component.saving).toBeFalse();
    expect(component.showModal).toBeFalse();
    expect(categoryServiceSpy.getAll).toHaveBeenCalledTimes(2); // init + reload
  });

  it('should handle save error', () => {
    component.categoryName = 'Fail';
    const errorResponse = { error: { message: 'Save failed' } };
    categoryServiceSpy.create.and.returnValue(throwError(() => errorResponse));

    component.saveCategory();

    expect(component.saving).toBeFalse();
    expect(component.modalError).toBe('Save failed');
  });

  it('should delete category when confirmed', () => {
    categoryServiceSpy.delete.and.returnValue(of({} as any));

    component.confirmDeleteCategory({ id: '1', name: 'Food' } as any);
    component.deleteCategory();

    expect(categoryServiceSpy.delete).toHaveBeenCalledWith('1');
    expect(categoryServiceSpy.getAll).toHaveBeenCalledTimes(2); // init + reload
    expect(component.showDeleteConfirm).toBe(false);
  });

  it('should not delete category when cancelled', () => {
    component.confirmDeleteCategory({ id: '1', name: 'Food' } as any);
    component.cancelDelete();
    
    expect(categoryServiceSpy.delete).not.toHaveBeenCalled();
    expect(component.showDeleteConfirm).toBe(false);
  });
});
