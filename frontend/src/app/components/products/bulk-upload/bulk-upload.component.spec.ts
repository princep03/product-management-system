import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BulkUploadComponent } from './bulk-upload.component';
import { ProductService } from '@core/services/product.service';
import { of, throwError } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('BulkUploadComponent', () => {
  let component: BulkUploadComponent;
  let fixture: ComponentFixture<BulkUploadComponent>;
  let productServiceSpy: jasmine.SpyObj<ProductService>;

  beforeEach(async () => {
    const prodSpy = jasmine.createSpyObj('ProductService', ['bulkUpload']);

    await TestBed.configureTestingModule({
      imports: [BulkUploadComponent],
      providers: [
        { provide: ProductService, useValue: prodSpy },
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    productServiceSpy = TestBed.inject(ProductService) as jasmine.SpyObj<ProductService>;

    fixture = TestBed.createComponent(BulkUploadComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should handle file selection', () => {
    const file = new File([''], 'test.csv');
    const event = { target: { files: [file] } } as unknown as Event;

    component.onFileSelect(event);

    expect(component.selectedFile).toBe(file);
    expect(component.result).toBeNull();
    expect(component.error).toBe('');
  });

  it('should upload file and show results', () => {
    const file = new File([''], 'test.csv');
    component.selectedFile = file;

    const mockResult = { inserted: 10, errors: [] };
    productServiceSpy.bulkUpload.and.returnValue(of({ data: mockResult } as any));

    component.upload();

    expect(productServiceSpy.bulkUpload).toHaveBeenCalledWith(file);
    expect(component.uploading).toBeFalse();
    expect(component.result).toEqual(mockResult as any);
  });

  it('should handle upload error', () => {
    const file = new File([''], 'test.csv');
    component.selectedFile = file;

    const errorResponse = { error: { message: 'Upload failed' } };
    productServiceSpy.bulkUpload.and.returnValue(throwError(() => errorResponse));

    component.upload();

    expect(productServiceSpy.bulkUpload).toHaveBeenCalled();
    expect(component.uploading).toBeFalse();
    expect(component.error).toBe('Upload failed');
  });

  it('should clear selected file', () => {
    component.selectedFile = new File([''], 'test.csv');
    component.result = { inserted: 10, errors: [] } as any;
    component.error = 'error';

    component.clearFile();

    expect(component.selectedFile).toBeNull();
    expect(component.result).toBeNull();
    expect(component.error).toBe('');
  });
});
